from fastapi import HTTPException, Request


def event_prefix(request: Request) -> str:
    side = request.path_params.get('side')
    if side is None:
        return ''
    if side == 'azreen':
        return 'azreen_'
    raise HTTPException(404, 'Majlis tidak ditemui.')
