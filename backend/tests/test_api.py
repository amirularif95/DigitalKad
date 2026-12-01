import csv
from datetime import datetime, timezone
from io import StringIO
from types import SimpleNamespace
from unittest.mock import Mock
from uuid import uuid4

import httpx
import pytest
from fastapi.testclient import TestClient
from postgrest.exceptions import APIError
from supabase_auth.errors import AuthApiError

from app import database as database_module
from app.config import get_settings
from app.database import get_database
from app.main import app
from app.routes import rsvp as rsvp_routes

AUTH = {'Authorization': 'Bearer test-admin-token'}


@pytest.fixture()
def api():
    database = Mock()
    tables = {name: Mock() for name in ('rsvp', 'guestbook', 'admin_users', 'rsvp_capacity')}
    database.table.side_effect = tables.__getitem__
    for table in tables.values():
        for operation in ('insert', 'select', 'eq', 'order', 'limit', 'range', 'ilike', 'update', 'delete', 'gt', 'single'):
            getattr(table, operation).return_value = table
        table.execute.return_value = SimpleNamespace(data=[], count=0)
    database.auth.get_user.return_value = SimpleNamespace(user=SimpleNamespace(id=uuid4()))
    settings = SimpleNamespace(rsvp_deadline=None, supabase_url='', supabase_key='')
    app.dependency_overrides.update({get_database: lambda: database, get_settings: lambda: settings})
    with TestClient(app, client=(str(uuid4()), 51000)) as client:
        yield client, database, tables, settings
    app.dependency_overrides.clear()


def test_health_and_missing_configuration(api):
    client, _, _, _ = api
    assert client.get('/api/health').json() == {'status': 'ok'}
    app.dependency_overrides.pop(get_database)
    response = client.get('/api/guestbook')
    assert response.status_code == 503
    assert 'belum dikonfigurasi' in response.json()['detail']['message']


@pytest.mark.parametrize('count', [1, 10])
def test_valid_rsvp_and_boundaries(api, count):
    client, _, tables, _ = api
    record_id = str(uuid4())
    tables['rsvp'].execute.return_value.data = [{'id': record_id}]
    response = client.post('/api/rsvp', json={'guest_name': ' Keluarga Ahmad ', 'attendance': True,
                                             'guest_count': count, 'message': 'Tahniah!'})
    assert response.status_code == 201
    assert response.json() == {'id': record_id}
    tables['rsvp'].insert.assert_called_once_with({'guest_name': 'Keluarga Ahmad', 'attendance': True,
                                                  'guest_count': count, 'message': 'Tahniah!'})


@pytest.mark.parametrize('patch', [{'guest_name': '  '}, {'guest_count': 0}, {'guest_count': 11},
                                  {'guest_count': -1}, {'guest_count': '1'}, {'attendance': 'yes'},
                                  {'message': 'x' * 501}])
def test_reject_invalid_rsvp(api, patch):
    client, _, tables, _ = api
    response = client.post('/api/rsvp', json={'guest_name': 'Aziz', 'attendance': True, 'guest_count': 1, **patch})
    assert response.status_code == 422
    assert 'message' in response.json()['detail']
    tables['rsvp'].insert.assert_not_called()


def test_declined_rsvp_forces_zero(api):
    client, _, tables, _ = api
    tables['rsvp'].execute.return_value.data = [{'id': str(uuid4())}]
    assert client.post('/api/rsvp', json={'guest_name': 'Aziz', 'attendance': False, 'guest_count': 8}).status_code == 201
    assert tables['rsvp'].insert.call_args.args[0]['guest_count'] == 0


@pytest.mark.parametrize(('now', 'expected'), [
    ('2027-04-11T23:59:59+08:00', 201),
    ('2027-04-12T00:00:00+08:00', 410),
])
def test_rsvp_closing_date_is_enforced(api, monkeypatch, now, expected):
    class FixedTime(datetime):
        @classmethod
        def now(cls, tz=None):
            return datetime.fromisoformat(now).astimezone(tz)

    client, _, tables, settings = api
    monkeypatch.setattr(rsvp_routes, 'datetime', FixedTime)
    settings.rsvp_deadline = datetime(2027, 4, 11, 16, tzinfo=timezone.utc)
    tables['rsvp'].execute.return_value.data = [{'id': str(uuid4())}]
    response = client.post('/api/rsvp', json={'guest_name': 'Aziz', 'attendance': True, 'guest_count': 1})
    assert response.status_code == expected
    if expected == 410:
        tables['rsvp'].insert.assert_not_called()


@pytest.mark.parametrize(('guests', 'remaining'), [(498, 2), (500, 0), (504, 0)])
def test_public_rsvp_status_only_exposes_available_seats_and_deadline(api, guests, remaining):
    client, _, tables, settings = api
    settings.rsvp_deadline = datetime.fromisoformat('2027-04-12T00:00:00+08:00')
    capacity = tables['rsvp_capacity']
    capacity.execute.return_value.data = {'guest_limit': 500, 'confirmed_guests': guests}
    response = client.get('/api/rsvp/status')
    assert response.status_code == 200
    assert response.json() == {'remaining_seats': remaining, 'closes_at': '2027-04-12T00:00:00+08:00'}
    capacity.select.assert_called_once_with('guest_limit,confirmed_guests')


def test_rsvp_capacity_conflict_is_reported_to_guests(api):
    client, _, tables, _ = api
    tables['rsvp'].execute.side_effect = APIError({
        'code': 'PT409', 'message': 'RSVP_CAPACITY_REACHED', 'details': None, 'hint': None,
    })
    response = client.post('/api/rsvp', json={'guest_name': 'Aziz', 'attendance': True, 'guest_count': 5})
    assert response.status_code == 409
    assert response.json()['detail']['message'] == 'Baki tempat tidak mencukupi untuk bilangan tetamu ini.'


def test_guestbook_validation_pending_and_public_visibility(api):
    client, _, tables, _ = api
    record_id = str(uuid4())
    guestbook = tables['guestbook']
    guestbook.execute.return_value.data = [{'id': record_id}]
    assert client.post('/api/guestbook', json={'guest_name': 'Ali', 'message': 'x' * 501}).status_code == 422
    assert client.post('/api/guestbook', json={'guest_name': 'Ali', 'message': 'x', 'status': 'approved'}).status_code == 422
    assert client.post('/api/guestbook', json={'guest_name': 'Ali', 'message': 'x' * 500}).status_code == 201
    guestbook.insert.assert_called_once_with({'guest_name': 'Ali', 'message': 'x' * 500, 'status': 'pending'})
    guestbook.execute.return_value.data = [{'id': record_id, 'guest_name': 'Ali', 'message': '<b>Sah</b>',
                                           'status': 'approved', 'created_at': '2027-01-01T10:00:00Z'}]
    guestbook.execute.return_value.count = 1
    response = client.get('/api/guestbook')
    assert response.status_code == 200
    assert response.json()['items'][0]['message'] == '<b>Sah</b>'
    assert 'status' not in response.json()['items'][0]
    guestbook.eq.assert_called_once_with('status', 'approved')
    guestbook.order.assert_any_call('created_at', desc=True)


def test_admin_requires_valid_token_and_allowlist(api):
    client, database, tables, _ = api
    assert client.get('/api/admin/summary').status_code == 401
    database.auth.get_user.assert_not_called()
    assert client.get('/api/rsvp').status_code == 405
    assert client.get('/api/admin/summary', headers=AUTH).status_code == 403
    database.auth.get_user.assert_called_once_with('test-admin-token')
    database.auth.get_user.return_value = None
    assert client.get('/api/admin/summary', headers=AUTH).status_code == 401
    database.auth.get_user.return_value = SimpleNamespace(user=SimpleNamespace(id=uuid4()))
    tables['admin_users'].execute.return_value.data = [{'user_id': str(uuid4())}]
    summary = dict(total_submissions=3, attending_submissions=2, declined_submissions=1, total_guests=7)
    database.rpc.return_value.execute.return_value.data = [summary]
    assert client.get('/api/admin/summary', headers=AUTH).json() == summary


def test_admin_pagination_moderation_and_delete(api):
    client, _, tables, _ = api
    tables['admin_users'].execute.return_value.data = [{'user_id': str(uuid4())}]
    response = client.get('/api/admin/rsvp?page=2&page_size=5&attendance=hadir&sort=oldest', headers=AUTH)
    assert response.status_code == 200
    tables['rsvp'].range.assert_called_once_with(5, 9)
    tables['rsvp'].eq.assert_called_once_with('attendance', True)
    tables['rsvp'].order.assert_any_call('created_at', desc=False)
    record_id = str(uuid4())
    tables['guestbook'].execute.return_value.data = [
        {'id': record_id, 'guest_name': 'Ahmad', 'message': 'Tahniah', 'status': 'approved',
         'created_at': '2027-01-01T10:00:00Z'}
    ]
    response = client.patch(f'/api/admin/guestbook/{record_id}/status', headers=AUTH, json={'status': 'approved'})
    assert response.status_code == 200
    tables['guestbook'].update.assert_called_once_with({'status': 'approved'})
    assert client.delete(f'/api/admin/guestbook/{record_id}', headers=AUTH).status_code == 204
    assert client.delete(f'/api/admin/rsvp/{record_id}', headers=AUTH).status_code == 404


def test_csv_escapes_formula_cells_and_uses_malaysia_time(api):
    client, _, tables, _ = api
    tables['admin_users'].execute.return_value.data = [{'user_id': str(uuid4())}]
    tables['rsvp'].execute.side_effect = [
        SimpleNamespace(data=[{'id': str(uuid4()), 'guest_name': '=formula', 'message': '  @formula',
                              'attendance': True, 'guest_count': 2, 'created_at': '2027-01-01T10:00:00Z'}]),
        SimpleNamespace(data=[]),
    ]
    response = client.get('/api/admin/rsvp/export', headers=AUTH)
    assert response.status_code == 200
    row = list(csv.reader(StringIO(response.text.lstrip('\ufeff'))))[1]
    assert row == ["'=formula", 'Hadir', '2', "'  @formula", '2027-01-01T18:00:00+08:00']


def test_connection_errors_body_size_and_post_rate_limit(api):
    client, _, tables, _ = api
    tables['guestbook'].execute.side_effect = httpx.ConnectError('private connection details')
    response = client.get('/api/guestbook')
    assert response.status_code == 503
    assert 'private connection details' not in response.text
    too_large = client.post('/api/guestbook', content='a' * 17000,
                            headers={'Content-Type': 'application/json'})
    assert too_large.status_code == 413
    tables['guestbook'].execute.side_effect = None
    tables['guestbook'].execute.return_value.data = [{'id': str(uuid4())}]
    for _ in range(5):
        assert client.post('/api/guestbook', json={'guest_name': 'Ahmad', 'message': 'Tahniah'}).status_code == 201
    assert client.post('/api/guestbook', json={'guest_name': 'Ahmad', 'message': 'Tahniah'}).status_code == 429


def test_supabase_sdk_sends_modern_key_and_user_token_in_separate_headers(monkeypatch):
    http_client = httpx.Client
    requests = []

    def respond(request):
        requests.append(request)
        if request.url.path == '/auth/v1/user':
            return httpx.Response(401, json={'error_code': 'bad_jwt', 'msg': 'Invalid token'})
        return httpx.Response(200, json=[])

    def mock_client(**kwargs):
        return http_client(transport=httpx.MockTransport(respond), **kwargs)

    monkeypatch.setattr(database_module.httpx, 'Client', mock_client)
    client = database_module.connect('https://example.supabase.co', 'sb_secret_mock_key')
    try:
        client.table('rsvp').select('id').execute()
        with pytest.raises(AuthApiError):
            client.auth.get_user('mock-user-token')
    finally:
        database_module.connect.cache_clear()
    assert requests[0].headers['apikey'] == 'sb_secret_mock_key'
    assert 'Authorization' not in requests[0].headers
    assert requests[1].headers['apikey'] == 'sb_secret_mock_key'
    assert requests[1].headers['Authorization'] == 'Bearer mock-user-token'
