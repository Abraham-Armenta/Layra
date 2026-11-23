from fastapi import HTTPException
from database import supabase
from schemas import RegistroRequest, LoginRequest


def registrar_usuario_service(payload: RegistroRequest) -> dict:
    correo = f"{payload.username}@layra.app"
    nombre_limpio = payload.full_name.strip()

    try:
        auth_res = supabase.auth.sign_up(
            {
                "email": correo,
                "password": payload.password,
                "options": {
                    "data": {
                        "username": payload.username,
                        "full_name": nombre_limpio,
                        "rol": payload.rol,
                    }
                },
            }
        )
    except Exception as e:
        if "already registered" in str(e).lower():
            raise HTTPException(status_code=400, detail="Ese nombre de usuario ya está en uso.")
        raise HTTPException(status_code=400, detail=str(e))

    if not auth_res.user:
        raise HTTPException(status_code=400, detail="No se pudo crear el usuario en Supabase.")

    supabase.table("profiles").upsert(
        {
            "id": auth_res.user.id,
            "username": payload.username,
            "full_name": nombre_limpio,
            "rol": payload.rol,
        }
    ).execute()

    return {
        "user": {
            "id": auth_res.user.id,
            "username": payload.username,
            "fullName": nombre_limpio,
            "nombre": nombre_limpio,
            "correo": correo,
            "rol": payload.rol,
        }
    }


def iniciar_sesion_service(payload: LoginRequest) -> dict:
    correo = f"{payload.username}@layra.app"

    try:
        auth_res = supabase.auth.sign_in_with_password(
            {"email": correo, "password": payload.password}
        )
    except Exception:
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos.")

    if not auth_res.user:
        raise HTTPException(status_code=401, detail="Credenciales inválidas.")

    perfil_res = (
        supabase.table("profiles")
        .select("username, full_name, rol")
        .eq("id", auth_res.user.id)
        .limit(1)
        .execute()
    )
    perfil = perfil_res.data[0] if perfil_res.data else {}
    nombre = perfil.get("full_name") or payload.username

    return {
        "user": {
            "id": auth_res.user.id,
            "username": perfil.get("username") or payload.username,
            "fullName": nombre,
            "nombre": nombre,
            "correo": correo,
            "rol": perfil.get("rol") or "ciudadano",
        }
    }