from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from postgrest.exceptions import APIError
from supabase import Client

from ..config import Settings, get_settings
from ..database import get_database
from ..models import Created, RSVPAvailability, RSVPInput
from ..security import RateLimiter

router = APIRouter()


@router.get('/rsvp/status', response_model=RSVPAvailability, dependencies=[Depends(RateLimiter(90, 60))])
def availability(settings: Settings = Depends(get_settings), database: Client = Depends(get_database)):
    capacity = (database.table('rsvp_capacity').select('guest_limit,confirmed_guests')
                .eq('singleton', True).single().execute().data)
    return RSVPAvailability(remaining_seats=max(0, capacity['guest_limit'] - capacity['confirmed_guests']),
                            closes_at=settings.rsvp_deadline)


@router.post('/rsvp', response_model=Created, status_code=201, dependencies=[Depends(RateLimiter(12, 600))])
def submit_rsvp(payload: RSVPInput, settings: Settings = Depends(get_settings),
                database: Client = Depends(get_database)):
    if settings.rsvp_deadline and datetime.now(timezone.utc) >= settings.rsvp_deadline:
        raise HTTPException(410, 'Pengesahan kehadiran telah ditutup.')
    try:
        result = database.table('rsvp').insert(payload.model_dump()).execute()
    except APIError as error:
        if error.code == 'PT409' and error.message == 'RSVP_CAPACITY_REACHED':
            raise HTTPException(409, 'Baki tempat tidak mencukupi untuk bilangan tetamu ini.') from error
        raise
    return result.data[0]
