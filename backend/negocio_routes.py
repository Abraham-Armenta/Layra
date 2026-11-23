from fastapi import APIRouter, Query
from schemas import ReclamarNegocioRequest
from negocio_services import (
    reclamar_poi_service,
    desvincular_poi_service,
    obtener_dashboard_negocio_service,
)

router = APIRouter(prefix="/api/negocio", tags=["Panel de Negocios"])


@router.get("/dashboard/{user_id}")
def obtener_dashboard_negocio(user_id: str):
    return obtener_dashboard_negocio_service(user_id)


@router.post("/reclamar/{poi_id}")
def reclamar_poi(poi_id: str, payload: ReclamarNegocioRequest):
    return reclamar_poi_service(poi_id, payload.user_id)


@router.delete("/reclamar/{poi_id}")
def desvincular_poi(
    poi_id: str,
    user_id: str = Query(..., description="ID de la cuenta de negocio"),
):
    return desvincular_poi_service(poi_id, user_id)