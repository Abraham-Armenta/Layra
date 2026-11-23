from fastapi import APIRouter, File, Form, Query, UploadFile
from schemas import CrearPoiRequest, CalificarPoiRequest
from poi_services import listar_pois_service, crear_poi_service, eliminar_poi_service
from rating_services import calificar_poi_service
from cloudinary_service import subir_imagen_poi_service

router = APIRouter(prefix="/api/pois", tags=["Puntos de Interés (POIs)"])


@router.get("")
def obtener_pois():
    return listar_pois_service()


@router.post("")
def crear_poi(payload: CrearPoiRequest):
    return crear_poi_service(payload)


@router.post("/upload-imagen")
async def subir_imagen_poi(
    file: UploadFile = File(...),
    user_id: str = Form(...),
):
    return await subir_imagen_poi_service(file, user_id)


@router.delete("/{poi_id}")
def eliminar_poi(poi_id: str, user_id: str = Query(..., description="ID del usuario que solicita borrar")):
    return eliminar_poi_service(poi_id, user_id)


@router.post("/{poi_id}/calificar")
def calificar_poi(poi_id: str, payload: CalificarPoiRequest):
    return calificar_poi_service(poi_id, payload)