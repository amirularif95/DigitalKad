import logging
from http import HTTPStatus

import httpx
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from postgrest.exceptions import APIError
from starlette.datastructures import MutableHeaders
from starlette.exceptions import HTTPException
from starlette.responses import JSONResponse
from supabase_auth.errors import AuthError

from .config import get_settings
from .models import Health
from .routes import admin, guestbook, rsvp

logger = logging.getLogger(__name__)


def error_response(status: int, message: str, headers=None):
    return JSONResponse({'detail': {'code': HTTPStatus(status).name.lower(), 'message': message}},
                        status_code=status, headers=headers)


class APIProtection:
    max_body = 16_384

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope['type'] != 'http':
            await self.app(scope, receive, send)
            return

        async def secure_send(message):
            if message['type'] == 'http.response.start':
                headers = MutableHeaders(scope=message)
                headers['Cache-Control'] = 'no-store'
                headers['X-Content-Type-Options'] = 'nosniff'
            await send(message)

        if scope['method'] not in ('POST', 'PUT', 'PATCH', 'DELETE'):
            await self.app(scope, receive, secure_send)
            return
        body = bytearray()
        while True:
            message = await receive()
            if message['type'] == 'http.disconnect':
                return
            if len(body) + len(message.get('body', b'')) > self.max_body:
                response = error_response(413, 'Permintaan terlalu besar.')
                await response(scope, receive, secure_send)
                return
            body.extend(message.get('body', b''))
            if not message.get('more_body'):
                break
        delivered = False

        async def replay_body():
            nonlocal delivered
            if delivered:
                return await receive()
            delivered = True
            return {'type': 'http.request', 'body': bytes(body), 'more_body': False}

        await self.app(scope, replay_body, secure_send)


settings = get_settings()
development = settings.environment == 'development'
app = FastAPI(title='DigitalKad API', docs_url='/docs' if development else None,
              openapi_url='/openapi.json' if development else None, redoc_url=None)
app.add_middleware(APIProtection)
app.add_middleware(CORSMiddleware, allow_origins=settings.origins,
                   allow_methods=['GET', 'POST', 'PATCH', 'DELETE'],
                   allow_headers=['Authorization', 'Content-Type'])


@app.exception_handler(HTTPException)
async def http_error(request: Request, exception: HTTPException):
    defaults = {404: 'Halaman tidak ditemui.', 405: 'Kaedah permintaan tidak disokong.'}
    return error_response(exception.status_code, defaults.get(exception.status_code, exception.detail), exception.headers)


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exception: RequestValidationError):
    fields = {item['loc'][-1] for item in exception.errors() if item['loc']}
    if 'guest_name' in fields:
        message = 'Masukkan nama antara 1 hingga 150 aksara.'
    elif 'message' in fields:
        message = 'Masukkan ucapan antara 1 hingga 500 aksara.'
    elif 'guest_count' in fields or any(item['loc'] == ('body',) for item in exception.errors()):
        message = 'Semak pengesahan kehadiran dan bilangan tetamu.' if request.url.path.endswith('/rsvp') else 'Sila semak maklumat yang dihantar.'
    else:
        message = 'Sila semak maklumat yang dihantar.'
    return error_response(422, message)


@app.exception_handler(APIError)
@app.exception_handler(AuthError)
@app.exception_handler(httpx.HTTPError)
async def database_error(request: Request, exception: Exception):
    logger.warning('Supabase request failed (%s)', type(exception).__name__)
    return error_response(503, 'Perkhidmatan pangkalan data tidak dapat dicapai. Sila cuba lagi.')


@app.get('/api/health', response_model=Health)
def health():
    return Health()


app.include_router(rsvp.router, prefix='/api')
app.include_router(guestbook.router, prefix='/api')
app.include_router(admin.router, prefix='/api')
