import os
import cloudinary
import cloudinary.uploader
from fastapi import HTTPException, UploadFile
from poi_services import verificar_rol_ciudadano

cloudinary.config(
    cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME"),
    api_key=os.getenv("CLOUDINARY_API_KEY"),
    api_secret=os.getenv("CLOUDINARY_API_SECRET"),
    secure=True,
)

TIPOS_PERMITIDOS = {"image/jpeg", "image/png", "image/webp"}
MAX_BYTES = 5 * 1024 * 1024  # 5 MB


async def subir_imagen_poi_service(file: UploadFile, user_id: str) -> dict:
    verificar_rol_ciudadano(user_id)

    if not os.getenv("CLOUDINARY_CLOUD_NAME") or not os.getenv("CLOUDINARY_API_KEY"):
        raise HTTPException(
            status_code=500,
            detail="Faltan las credenciales de Cloudinary en backend/.env",
        )

    if file.content_type not in TIPOS_PERMITIDOS:
        raise HTTPException(
            status_code=400,
            detail="Formato no válido. Sube una imagen JPG, PNG o WEBP.",
        )

    contenido = await file.read()
    if len(contenido) > MAX_BYTES:
        raise HTTPException(
            status_code=400,
            detail="La imagen supera el límite de 5 MB.",
        )

    try:
        resultado = cloudinary.uploader.upload(
            contenido,
            folder="layra_ensenada",
            resource_type="image",
            transformation=[
                {"width": 1200, "crop": "limit"},
                {"quality": "auto", "fetch_format": "auto"},
            ],
        )
        return {
            "url": resultado["secure_url"],
            "public_id": resultado["public_id"],
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error al subir la imagen a Cloudinary: {str(e)}",
        )