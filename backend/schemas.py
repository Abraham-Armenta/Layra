import re
from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator




class RegistroRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=80)
    username: str = Field(..., min_length=3, max_length=30)
    password: str = Field(..., min_length=6, max_length=60)
    rol: Literal["ciudadano", "negocio"] = "ciudadano"

    @field_validator("username")
    @classmethod
    def limpiar_username(cls, v: str) -> str:
        limpio = v.strip().lower().replace(" ", "")
        if not re.match(r"^[a-z0-9._-]+$", limpio):
            raise ValueError("Usuario inválido: solo letras, números, punto o guion.")
        return limpio


class LoginRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=30)
    password: str = Field(..., min_length=1, max_length=60)

    @field_validator("username")
    @classmethod
    def limpiar_username(cls, v: str) -> str:
        return v.strip().lower().replace(" ", "")


class CrearPoiRequest(BaseModel):
    user_id: str
    autor_nombre: Optional[str] = Field(default="Usuario", max_length=80)
    nombre: str = Field(..., min_length=2, max_length=100)
    tipo: str = Field(default="Recreación", max_length=50)
    descripcion: Optional[str] = Field(default="", max_length=400)
    lat: float
    lng: float
    aforo: Literal["Bajo", "Moderado", "Alto"] = "Bajo"
    etiquetas: List[str] = Field(default_factory=list)
    foto_url: Optional[str] = None

    @field_validator("lat")
    @classmethod
    def validar_lat_ensenada(cls, v: float) -> float:
        if not (31.50 <= v <= 32.25):
            raise ValueError("La latitud está fuera del polígono de Ensenada, B.C.")
        return v

    @field_validator("lng")
    @classmethod
    def validar_lng_ensenada(cls, v: float) -> float:
        if not (-117.00 <= v <= -116.20):
            raise ValueError("La longitud está fuera del polígono de Ensenada, B.C.")
        return v

class CalificarPoiRequest(BaseModel):
    user_id: str
    estrellas: int = Field(..., ge=1, le=5)

class ReclamarNegocioRequest(BaseModel):
    user_id: str