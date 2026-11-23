from fastapi import HTTPException
from database import supabase
from schemas import CalificarPoiRequest
from poi_services import verificar_rol_ciudadano


def obtener_mapa_promedios() -> dict:
    try:
        res = supabase.table("calificaciones").select("poi_id, estrellas").execute()
        acumulado = {}
        for fila in res.data or []:
            pid = str(fila["poi_id"])
            if pid not in acumulado:
                acumulado[pid] = {"suma": 0, "total": 0}
            acumulado[pid]["suma"] += int(fila["estrellas"])
            acumulado[pid]["total"] += 1

        promedios = {}
        for pid, vals in acumulado.items():
            promedios[pid] = {
                "promedio_estrellas": round(vals["suma"] / vals["total"], 1),
                "total_votos": vals["total"],
            }
        return promedios
    except Exception:
        return {}


def calificar_poi_service(poi_id: str, payload: CalificarPoiRequest) -> dict:
    if str(poi_id).startswith("local-"):
        raise HTTPException(
            status_code=400,
            detail="Los lugares de respaldo local no se pueden calificar.",
        )

    # Bloquea cuentas de tipo 'negocio' desde el servidor
    verificar_rol_ciudadano(payload.user_id)

    # Verificar que el pin exista
    poi_res = supabase.table("pois").select("id").eq("id", poi_id).limit(1).execute()
    if not poi_res.data:
        raise HTTPException(status_code=404, detail="El lugar no existe.")

    try:
        supabase.table("calificaciones").upsert(
            {
                "poi_id": poi_id,
                "user_id": payload.user_id,
                "estrellas": payload.estrellas,
            },
            on_conflict="poi_id,user_id",
        ).execute()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error al registrar calificación: {str(e)}")

    # Recalcular promedio del lugar
    votos_res = (
        supabase.table("calificaciones")
        .select("estrellas")
        .eq("poi_id", poi_id)
        .execute()
    )
    lista = [int(v["estrellas"]) for v in (votos_res.data or [])]
    total = len(lista)
    promedio = round(sum(lista) / total, 1) if total > 0 else 0.0

    return {
        "mensaje": "Calificación guardada",
        "poi_id": poi_id,
        "promedio_estrellas": promedio,
        "total_votos": total,
        "mi_voto": payload.estrellas,
    }