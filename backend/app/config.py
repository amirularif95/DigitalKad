import os
from datetime import datetime
from functools import lru_cache


class Settings:
    def __init__(self):
        self.supabase_url = os.getenv('SUPABASE_URL', '').strip()
        self.supabase_key = (os.getenv('SUPABASE_SECRET_KEY', '').strip()
                             or os.getenv('SUPABASE_SERVICE_ROLE_KEY', '').strip())
        self.origins = [origin.strip().rstrip('/') for origin in
                        os.getenv('ALLOWED_ORIGINS', '').split(',') if origin.strip()]
        if any(not origin.startswith(('http://', 'https://')) or '*' in origin for origin in self.origins):
            raise ValueError('ALLOWED_ORIGINS must contain explicit HTTP origins.')
        deadline = os.getenv('RSVP_CLOSE_AT', '').strip()
        self.rsvp_deadline = datetime.fromisoformat(deadline) if deadline else None
        if self.rsvp_deadline and self.rsvp_deadline.utcoffset() is None:
            raise ValueError('RSVP_CLOSE_AT must include a timezone offset.')


@lru_cache
def get_settings():
    return Settings()
