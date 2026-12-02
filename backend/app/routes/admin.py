import csv
import io
from typing import Literal
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from supabase import Client

from ..database import get_database, read_page
from ..events import event_prefix
from ..models import AdminGuestbookEntry, ModerationInput, Page, RSVPEntry, Status, Summary
from ..security import RateLimiter, require_admin

router = APIRouter(prefix='/admin', dependencies=[Depends(RateLimiter(180, 60)), Depends(require_admin)])
RSVP_FIELDS = 'id,guest_name,attendance,guest_count,message,created_at'
GUESTBOOK_FIELDS = 'id,guest_name,message,status,created_at'
Attendance = Literal['hadir', 'tidak_hadir']
Sort = Literal['newest', 'oldest']


def filter_rsvps(query, search: str, attendance: Attendance | None):
    if search.strip():
        pattern = search.strip().replace('\\', '\\\\').replace('%', '\\%').replace('_', '\\_').replace('*', '\\*')
        query = query.ilike('guest_name', f'%{pattern}%')
    if attendance is not None:
        query = query.eq('attendance', attendance == 'hadir')
    return query


@router.get('/rsvp', response_model=Page[RSVPEntry])
def list_rsvps(page: int = Query(1, ge=1, le=10000), page_size: int = Query(20, ge=1, le=100),
               search: str = Query('', max_length=150), attendance: Attendance | None = None,
               sort: Sort = 'newest', prefix: str = Depends(event_prefix), database: Client = Depends(get_database)):
    query = database.table(prefix + 'rsvp').select(RSVP_FIELDS, count='exact')
    return read_page(filter_rsvps(query, search, attendance), page, page_size, newest=sort == 'newest')


@router.get('/summary', response_model=Summary)
def summary(prefix: str = Depends(event_prefix), database: Client = Depends(get_database)):
    return database.rpc(prefix + 'rsvp_summary', {}).execute().data[0]


def csv_text(value: str | None):
    value = value or ''
    if value.lstrip('\ufeff \t\r\n').startswith(('=', '+', '-', '@', '＝', '＋', '－', '＠')) or value.startswith(('\t', '\r', '\n')):
        return "'" + value
    return value


def export_batch(database, prefix, search, attendance, cursor=None):
    query = filter_rsvps(database.table(prefix + 'rsvp').select(RSVP_FIELDS), search, attendance)
    if cursor is not None:
        query = query.gt('id', cursor)
    return query.order('id').limit(200).execute().data


@router.get('/rsvp/export')
def export_rsvps(search: str = Query('', max_length=150), attendance: Attendance | None = None,
                 prefix: str = Depends(event_prefix), database: Client = Depends(get_database)):
    malaysia = ZoneInfo('Asia/Kuala_Lumpur')
    output = io.StringIO(newline='')
    output.write('\ufeff')
    writer = csv.writer(output, quoting=csv.QUOTE_ALL)
    writer.writerow(['Nama', 'Kehadiran', 'Bilangan Tetamu', 'Ucapan Peribadi', 'Masa (Malaysia)'])
    rows = export_batch(database, prefix, search, attendance)
    while rows:
        for row in rows:
            record = RSVPEntry.model_validate(row)
            writer.writerow([csv_text(record.guest_name), 'Hadir' if record.attendance else 'Tidak hadir',
                             record.guest_count, csv_text(record.message), record.created_at.astimezone(malaysia).isoformat()])
        rows = export_batch(database, prefix, search, attendance, rows[-1]['id'])
    return Response(output.getvalue(), media_type='text/csv',
                    headers={'Content-Disposition': 'attachment; filename="digitalkad-rsvp.csv"'})


def delete_record(database, table: str, record_id: UUID):
    result = database.table(table).delete().eq('id', str(record_id)).execute()
    if not result.data:
        raise HTTPException(404, 'Rekod tidak ditemui.')
    return Response(status_code=204)


@router.delete('/rsvp/{record_id}', status_code=204)
def delete_rsvp(record_id: UUID, prefix: str = Depends(event_prefix), database: Client = Depends(get_database)):
    return delete_record(database, prefix + 'rsvp', record_id)


@router.get('/guestbook', response_model=Page[AdminGuestbookEntry])
def list_guestbook(page: int = Query(1, ge=1, le=10000), page_size: int = Query(20, ge=1, le=100),
                   status: Status | None = None, sort: Sort = 'newest', prefix: str = Depends(event_prefix),
                   database: Client = Depends(get_database)):
    query = database.table(prefix + 'guestbook').select(GUESTBOOK_FIELDS, count='exact')
    if status is not None:
        query = query.eq('status', status)
    return read_page(query, page, page_size, newest=sort == 'newest')


@router.patch('/guestbook/{record_id}/status', response_model=AdminGuestbookEntry)
def moderate_guestbook(record_id: UUID, payload: ModerationInput, prefix: str = Depends(event_prefix),
                       database: Client = Depends(get_database)):
    result = database.table(prefix + 'guestbook').update(payload.model_dump()).eq('id', str(record_id)).execute()
    if not result.data:
        raise HTTPException(404, 'Rekod tidak ditemui.')
    return result.data[0]


@router.delete('/guestbook/{record_id}', status_code=204)
def delete_guestbook(record_id: UUID, prefix: str = Depends(event_prefix), database: Client = Depends(get_database)):
    return delete_record(database, prefix + 'guestbook', record_id)
