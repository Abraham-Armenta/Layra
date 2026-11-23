from fastapi import APIRouter
from schemas import RegistroRequest, LoginRequest
from auth_services import registrar_usuario_service, iniciar_sesion_service

router = APIRouter(prefix="/api/auth", tags=["Autenticación y Roles"])


@router.post("/registro")
def registrar_usuario(payload: RegistroRequest):
    return registrar_usuario_service(payload)


@router.post("/login")
def iniciar_sesion(payload: LoginRequest):
    return iniciar_sesion_service(payload)