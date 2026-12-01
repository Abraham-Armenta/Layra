from fastapi import HTTPException
from database import supabase
from schemas import CrearPoiRequest


def verificar_rol_ciudadano(user_id: str) -> None:
    perfil_res = (
        supabase.table("profiles")
        .select("rol")
        .eq("id", user_id)
        .limit(1)
        .execute()
    )
    perfil = perfil_res.data[0] if perfil_res.data else {}
    if perfil.get("rol") != "ciudadano":
        raise HTTPException(
            status_code=403,
            detail="Acción denegada: solo las cuentas de tipo Ciudadano pueden modificar pines.",
        )


def listar_pois_service() -> dict:
    from rating_services import obtener_mapa_promedios

    try:
        res = (
            supabase.table("pois")
            .select("*")
            .order("created_at", desc=True)
            .limit(150)
            .execute()
        )
        promedios = obtener_mapa_promedios()
        datos = []
        for pin in res.data or []:
            stats = promedios.get(str(pin["id"]), {"promedio_estrellas": 0.0, "total_votos": 0})
            datos.append({**pin, **stats})

        return {
            "modo_local": False,
            "total": len(datos),
            "pois": datos,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al consultar POIs: {str(e)}")


def crear_poi_service(payload: CrearPoiRequest) -> dict:
    verificar_rol_ciudadano(payload.user_id)

    nuevo_pin = {
        "user_id": payload.user_id,
        "autor_nombre": (payload.autor_nombre or "Usuario").strip(),
        "nombre": payload.nombre.strip(),
        "tipo": payload.tipo.strip(),
        "descripcion": (payload.descripcion or "").strip(),
        "lat": float(payload.lat),
        "lng": float(payload.lng),
        "aforo": payload.aforo,
        "etiquetas": payload.etiquetas or [],
        "foto_url": payload.foto_url or None,
    }

    try:
        res = supabase.table("pois").insert(nuevo_pin).execute()
        return {
            "mensaje": "Pin registrado correctamente",
            "poi": res.data[0] if res.data else nuevo_pin,
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"No se pudo guardar el lugar: {str(e)}")


def eliminar_poi_service(poi_id: str, user_id: str) -> dict:
    verificar_rol_ciudadano(user_id)

    poi_res = supabase.table("pois").select("*").eq("id", poi_id).limit(1).execute()
    poi = poi_res.data[0] if poi_res.data else None

    if not poi:
        raise HTTPException(status_code=404, detail="El lugar no existe.")

    autor_id = poi.get("user_id")
    if autor_id and str(autor_id) != str(user_id):
        raise HTTPException(
            status_code=403,
            detail="Solo el ciudadano que creó este pin puede eliminarlo.",
        )

    supabase.table("pois").delete().eq("id", poi_id).execute()
    return {"mensaje": "Pin eliminado correctamente", "id": poi_id}

