from functools import lru_cache

import httpx
from fastapi import Depends, HTTPException
from postgrest.exceptions import APIError
from supabase import Client, ClientOptions, create_client

from .config import Settings, get_settings


@lru_cache
def connect(url: str, key: str):
    def set_api_key_header(request: httpx.Request):
        # Modern server keys go in apikey. Auth lookups supply a separate user JWT.
        if key.startswith('sb_secret_') and request.headers.get('Authorization') == 'Bearer ' + key:
            request.headers.pop('Authorization')

    transport = httpx.Client(timeout=8, event_hooks={'request': [set_api_key_header]})
    try:
        return create_client(url, key, options=ClientOptions(
            auto_refresh_token=False, persist_session=False, httpx_client=transport,
        ))
    except Exception:
        transport.close()
        raise


def get_database(settings: Settings = Depends(get_settings)) -> Client:
    if not settings.supabase_url or not settings.supabase_key:
        raise HTTPException(503, 'Pangkalan data belum dikonfigurasi.')
    try:
        return connect(settings.supabase_url, settings.supabase_key)
    except Exception as error:
        raise HTTPException(503, 'Konfigurasi pangkalan data tidak sah.') from error


def read_page(query, page: int, page_size: int, *, newest: bool = True):
    offset = (page - 1) * page_size
    query = query.order('created_at', desc=newest).order('id', desc=newest)
    try:
        result = query.range(offset, offset + page_size - 1).execute()
        items = result.data
    except APIError as error:
        if not offset or error.code != 'PGRST103':
            raise
        # Rows may have been removed between requests. Re-read the count so the UI can recover.
        result = query.range(0, 0).execute()
        items = []
    return dict(items=items, page=page, page_size=page_size, total=result.count)
