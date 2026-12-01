from typing import Optional
from fastapi import APIRouter, Query
from abc_recommender import ejecutar_abc_sugerencias
from database import supabase  # usa tu cliente/conexión existente en backend

router = APIRouter(prefix="/api/sugerencias", tags=["Sugerencias ABC"])

META_LIKES = 10


@router.get("/{user_id}")
def obtener_sugerencias(
    user_id: str,
    lat: Optional[float] = Query(default=None),
    lng: Optional[float] = Query(default=None),
):
    # 1. Obtener calificaciones/votos del usuario sin crear columnas nuevas
    # Ajusta "calificaciones" si tu tabla se llama distinto (ej. "valoraciones" o "ratings")
    cal_resp = supabase.table("calificaciones").select("*").eq("user_id", user_id).execute()
    votos_usuario = cal_resp.data or []
    total_likes_usuario = len(votos_usuario)

    # 2. Obtener todos los POIs
    pois_resp = supabase.table("pois").select("*").execute()
    pois = pois_resp.data or []

    # Extraer preferencias del usuario desde los POIs que ya calificó
    voted_poi_ids = {str(v.get("poi_id")) for v in votos_usuario if v.get("poi_id") is not None}
    pois_by_id = {str(p.get("id")): p for p in pois}

    preferred_types = set()
    preferred_tags = set()
    for pid in voted_poi_ids:
        p = pois_by_id.get(pid)
        if p:
            if p.get("tipo"):
                preferred_types.add(p["tipo"])
            for tag in (p.get("etiquetas") or []):
                preferred_tags.add(tag)

    return ejecutar_abc_sugerencias(
        pois=pois,
        total_likes_usuario=total_likes_usuario,
        meta_likes=META_LIKES,
        user_lat=lat,
        user_lng=lng,
        preferred_types=preferred_types,
        preferred_tags=preferred_tags,
        voted_poi_ids=voted_poi_ids,
    )