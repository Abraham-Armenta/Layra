from collections import Counter
from fastapi import HTTPException
from database import supabase
from rating_services import obtener_mapa_promedios


def verificar_rol_negocio(user_id: str) -> None:
    perfil_res = (
        supabase.table("profiles")
        .select("rol")
        .eq("id", user_id)
        .limit(1)
        .execute()
    )
    perfil = perfil_res.data[0] if perfil_res.data else {}
    if perfil.get("rol") != "negocio":
        raise HTTPException(
            status_code=403,
            detail="Acción denegada: esta vista es exclusiva para cuentas de tipo Negocio.",
        )


def reclamar_poi_service(poi_id: str, user_id: str) -> dict:
    if str(poi_id).startswith("local-"):
        raise HTTPException(
            status_code=400,
            detail="Los lugares de respaldo local no se pueden reclamar. Prueba con un pin creado en el mapa.",
        )

    verificar_rol_negocio(user_id)

    poi_res = supabase.table("pois").select("*").eq("id", poi_id).limit(1).execute()
    poi = poi_res.data[0] if poi_res.data else None

    if not poi:
        raise HTTPException(status_code=404, detail="El lugar no existe.")

    dueno_actual = poi.get("negocio_id")
    if dueno_actual and str(dueno_actual) != str(user_id):
        raise HTTPException(
            status_code=409,
            detail="Este lugar ya fue reclamado por otra cuenta de negocio.",
        )

    res = (
        supabase.table("pois")
        .update({"negocio_id": user_id})
        .eq("id", poi_id)
        .execute()
    )

    if not res.data:
        raise HTTPException(
            status_code=403,
            detail="Supabase bloqueó la actualización (revisa RLS en la tabla pois).",
        )

    return {
        "mensaje": "Negocio verificado y vinculado a tu cuenta (Simulación Demo).",
        "poi": res.data[0],
    }


def desvincular_poi_service(poi_id: str, user_id: str) -> dict:
    verificar_rol_negocio(user_id)

    poi_res = supabase.table("pois").select("*").eq("id", poi_id).limit(1).execute()
    poi = poi_res.data[0] if poi_res.data else None

    if not poi:
        raise HTTPException(status_code=404, detail="El lugar no existe.")

    if str(poi.get("negocio_id")) != str(user_id):
        raise HTTPException(
            status_code=403,
            detail="Este lugar no está vinculado a tu cuenta.",
        )

    res = supabase.table("pois").update({"negocio_id": None}).eq("id", poi_id).execute()
    if not res.data:
        raise HTTPException(
            status_code=403,
            detail="Supabase bloqueó la desvinculación (revisa RLS en la tabla pois).",
        )

    return {"mensaje": "Lugar desvinculado de tu cuenta.", "id": poi_id}

def obtener_dashboard_negocio_service(user_id: str) -> dict:
    verificar_rol_negocio(user_id)

    try:
        res = (
            supabase.table("pois")
            .select("*")
            .order("created_at", desc=True)
            .limit(200)
            .execute()
        )
        promedios = obtener_mapa_promedios()

        todos_enriquecidos = []
        mis_lugares = []
        conteo_aforo = {"Bajo": 0, "Moderado": 0, "Alto": 0}
        contador_etiquetas = Counter()

        for pin in res.data or []:
            stats = promedios.get(
                str(pin["id"]),
                {"promedio_estrellas": 0.0, "total_votos": 0},
            )
            pin_full = {**pin, **stats}
            todos_enriquecidos.append(pin_full)

            if str(pin.get("negocio_id")) == str(user_id):
                mis_lugares.append(pin_full)

            nivel_aforo = pin.get("aforo") or "Bajo"
            if nivel_aforo in conteo_aforo:
                conteo_aforo[nivel_aforo] += 1

            for tag in pin.get("etiquetas") or []:
                contador_etiquetas[tag] += 1

        con_votos = [p["promedio_estrellas"] for p in todos_enriquecidos if p["total_votos"] > 0]
        promedio_zona = round(sum(con_votos) / len(con_votos), 1) if con_votos else 0.0

        top_etiquetas = [
            {"etiqueta": tag, "cantidad": count}
            for tag, count in contador_etiquetas.most_common(5)
        ]

        top_lugares_zona = sorted(
            todos_enriquecidos,
            key=lambda x: (x["promedio_estrellas"], x["total_votos"]),
            reverse=True,
        )[:3]

        return {
            "mis_lugares": mis_lugares,
            "resumen_zona": {
                "total_lugares": len(todos_enriquecidos),
                "promedio_estrellas_zona": promedio_zona,
                "distribucion_aforo": conteo_aforo,
                "top_etiquetas": top_etiquetas,
                "top_lugares": top_lugares_zona,
            },
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error calculando métricas: {str(e)}")