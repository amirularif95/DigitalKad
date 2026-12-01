from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator, model_validator

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]
Message = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
Status = Literal['pending', 'approved', 'rejected']


class Input(BaseModel):
    model_config = ConfigDict(extra='forbid')

    @field_validator('guest_name', 'message', check_fields=False)
    @classmethod
    def reject_invalid_characters(cls, value):
        if value and ('\x00' in value or any(0xD800 <= ord(char) <= 0xDFFF for char in value)):
            raise ValueError('Teks mengandungi aksara yang tidak sah.')
        return value


class RSVPInput(Input):
    guest_name: Name
    attendance: Annotated[bool, Field(strict=True)]
    guest_count: Annotated[int, Field(strict=True, ge=0, le=10)]
    message: Message | None = None

    @model_validator(mode='after')
    def check_attendance(self):
        if self.attendance and self.guest_count == 0:
            raise ValueError('Pilih sekurang-kurangnya seorang tetamu.')
        if not self.attendance:
            self.guest_count = 0
        return self


class GuestbookInput(Input):
    guest_name: Name
    message: Message


class RSVPAvailability(BaseModel):
    remaining_seats: int
    closes_at: datetime | None


class ModerationInput(Input):
    status: Literal['approved', 'rejected']


class Created(BaseModel):
    id: UUID


class Health(BaseModel):
    status: Literal['ok'] = 'ok'


class GuestbookEntry(Created):
    guest_name: str
    message: str
    created_at: datetime


class AdminGuestbookEntry(GuestbookEntry):
    status: Status


class RSVPEntry(Created):
    guest_name: str
    attendance: bool
    guest_count: int
    message: str | None
    created_at: datetime


class Page[T](BaseModel):
    items: list[T]
    page: int
    page_size: int
    total: int


class Summary(BaseModel):
    total_submissions: int
    attending_submissions: int
    declined_submissions: int
    total_guests: int
