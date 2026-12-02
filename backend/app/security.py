from collections import OrderedDict, deque
from threading import Lock
from time import monotonic

from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from supabase import Client
from supabase_auth.errors import AuthApiError

from .database import get_database
from .events import event_prefix

bearer = HTTPBearer(auto_error=False)


def require_token(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)) -> str:
    if not credentials:
        raise HTTPException(401, 'Sila log masuk sebagai pentadbir.', headers={'WWW-Authenticate': 'Bearer'})
    return credentials.credentials


def require_admin(prefix: str = Depends(event_prefix), token: str = Depends(require_token),
                  database: Client = Depends(get_database)):
    try:
        identity = database.auth.get_user(token)
    except AuthApiError as error:
        if error.status in (400, 401, 403, 404, 422):
            raise HTTPException(401, 'Sesi log masuk tidak sah.', headers={'WWW-Authenticate': 'Bearer'}) from error
        raise
    if not identity or not identity.user:
        raise HTTPException(401, 'Sesi log masuk tidak sah.', headers={'WWW-Authenticate': 'Bearer'})
    allowed = database.table(prefix + 'admin_users').select('user_id').eq('user_id', str(identity.user.id)).limit(1).execute()
    if not allowed.data:
        raise HTTPException(403, 'Akaun ini tiada akses pentadbir.')


class RateLimiter:
    def __init__(self, limit: int, window: int):
        self.limit = limit
        self.window = window
        self.hits = OrderedDict()
        self.lock = Lock()

    async def __call__(self, request: Request):
        # Uvicorn only accepts forwarded client addresses from its configured trusted proxy.
        client = request.client.host if request.client else 'unknown'
        with self.lock:
            now = monotonic()
            cutoff = now - self.window
            while self.hits and next(iter(self.hits.values()))[-1] <= cutoff:
                self.hits.popitem(last=False)
            if client not in self.hits and len(self.hits) >= 10_000:
                raise HTTPException(429, 'Terlalu banyak permintaan. Sila cuba sebentar lagi.',
                                    headers={'Retry-After': str(self.window)})
            timestamps = self.hits.setdefault(client, deque())
            while timestamps and timestamps[0] <= cutoff:
                timestamps.popleft()
            if len(timestamps) >= self.limit:
                retry_after = max(1, int(timestamps[0] - cutoff) + 1)
                raise HTTPException(429, 'Terlalu banyak permintaan. Sila cuba sebentar lagi.',
                                    headers={'Retry-After': str(retry_after)})
            timestamps.append(now)
            self.hits.move_to_end(client)
