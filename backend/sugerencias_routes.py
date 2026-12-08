from collections import deque
from typing import Dict, Optional
from fastapi import APIRouter, Query
from database import supabase
from hp_moea_recommender import ejecutar_hp_moea_sugerencias

router = APIRouter(prefix="/api/sugerencias", tags=["Sugerencias"])

# Estado ligero en memoria para efecto scroll secuencial tipo TikTok por usuario
_contador_scroll: Dict[str, int] = {}
_ultimos_vistos: Dict[str, deque] = {}


@router.get("/{user_id}")
def obtener_sugerencias(
    user_id: str,
    lat: Optional[float] = Query(default=None),
    lng: Optional[float] = Query(default=None),
):
    cal_resp = supabase.table("calificaciones").select("*").eq("user_id", user_id).execute()
    votos_usuario = cal_resp.data or []
    total_likes_usuario = len(votos_usuario)

    pois_resp = supabase.table("pois").select("*").execute()
    pois = pois_resp.data or []

    voted_poi_ids = {
        str(v.get("poi_id")) for v in votos_usuario if v.get("poi_id") is not None
    }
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

    paso = _contador_scroll.get(user_id, 0)
    _contador_scroll[user_id] = paso + 1

    historial = _ultimos_vistos.setdefault(user_id, deque(maxlen=4))

    resultado = ejecutar_hp_moea_sugerencias(
        pois=pois,
        total_likes_usuario=total_likes_usuario,
        user_lat=lat,
        user_lng=lng,
        preferred_types=preferred_types,
        preferred_tags=preferred_tags,
        voted_poi_ids=voted_poi_ids,
        excluir_ids=set(historial),
        paso_scroll=paso,
    )

    if resultado["sugerencias"]:
        primer_id = str(resultado["sugerencias"][0].get("id"))
        historial.append(primer_id)

    return resultado