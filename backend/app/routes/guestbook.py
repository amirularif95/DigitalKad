from fastapi import APIRouter, Depends, Query
from supabase import Client

from ..database import get_database, read_page
from ..events import event_prefix
from ..models import Created, GuestbookEntry, GuestbookInput, Page
from ..security import RateLimiter

router = APIRouter()


@router.get('/guestbook', response_model=Page[GuestbookEntry], dependencies=[Depends(RateLimiter(90, 60))])
def list_guestbook(page: int = Query(1, ge=1, le=10000), page_size: int = Query(6, ge=1, le=30),
                   prefix: str = Depends(event_prefix), database: Client = Depends(get_database)):
    query = database.table(prefix + 'guestbook').select('id,guest_name,message,created_at', count='exact').eq('status', 'approved')
    return read_page(query, page, page_size)


@router.post('/guestbook', response_model=Created, status_code=201, dependencies=[Depends(RateLimiter(5, 600))])
def submit_guestbook(payload: GuestbookInput, prefix: str = Depends(event_prefix), database: Client = Depends(get_database)):
    result = database.table(prefix + 'guestbook').insert({**payload.model_dump(), 'status': 'pending'}).execute()
    return result.data[0]
