import math
import random
from typing import Any, Dict, List, Optional


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _fitness_poi(
    poi: Dict[str, Any],
    user_lat: Optional[float],
    user_lng: Optional[float],
    preferred_types: set,
    preferred_tags: set,
    voted_poi_ids: set,
) -> float:
    # Evitar recomendar exactamente lo que el usuario ya votó si hay alternativas
    novedad = 0.25 if str(poi.get("id")) not in voted_poi_ids else -0.35

    # Serendipia: favorecer aforo Bajo/Medio sobre Alto y lugares con pocos votos
    aforo = str(poi.get("aforo") or "").lower()
    if aforo == "bajo":
        serendipia_aforo = 1.0
    elif aforo == "medio":
        serendipia_aforo = 0.65
    elif aforo == "alto":
        serendipia_aforo = 0.15
    else:
        serendipia_aforo = 0.5

    total_votos = int(poi.get("total_votos") or 0)
    baja_saturacion_votos = 1.0 / (1.0 + math.log1p(max(0, total_votos)))

    # Afinidad suave con tipo y etiquetas de lugares que el usuario ha interactuado
    tipo_match = 0.6 if poi.get("tipo") in preferred_types else 0.2
    tags = set(poi.get("etiquetas") or [])
    tag_overlap = len(tags & preferred_tags) * 0.25

    # Calidad base
    promedio = float(poi.get("promedio_estrellas") or 0.0)
    calidad = promedio / 5.0

    # Cercanía si se envían coordenadas
    cercania = 0.5
    if user_lat is not None and user_lng is not None and poi.get("lat") is not None and poi.get("lng") is not None:
        dist_km = _haversine_km(
            float(user_lat), float(user_lng), float(poi["lat"]), float(poi["lng"])
        )
        cercania = 1.0 / (1.0 + (dist_km / 8.0))

    return (
        0.28 * serendipia_aforo
        + 0.22 * baja_saturacion_votos
        + 0.18 * (tipo_match + min(tag_overlap, 0.6))
        + 0.15 * calidad
        + 0.17 * cercania
        + novedad
    )


def ejecutar_abc_sugerencias(
    pois: List[Dict[str, Any]],
    total_likes_usuario: int,
    meta_likes: int = 10,
    user_lat: Optional[float] = None,
    user_lng: Optional[float] = None,
    preferred_types: Optional[set] = None,
    preferred_tags: Optional[set] = None,
    voted_poi_ids: Optional[set] = None,
    top_n: int = 4,
    iteraciones: int = 25,
) -> Dict[str, Any]:
    desbloqueado = total_likes_usuario >= meta_likes
    if not desbloqueado:
        return {
            "desbloqueado": False,
            "likes_actuales": total_likes_usuario,
            "likes_requeridos": meta_likes,
            "restantes": max(0, meta_likes - total_likes_usuario),
            "sugerencias": [],
        }

    if not pois:
        return {
            "desbloqueado": True,
            "likes_actuales": total_likes_usuario,
            "likes_requeridos": meta_likes,
            "restantes": 0,
            "sugerencias": [],
        }

    pref_types = preferred_types or set()
    pref_tags = preferred_tags or set()
    voted_ids = voted_poi_ids or set()

    n_sources = min(len(pois), max(3, top_n + 2))
    rng = random.Random(42)

    # Fuentes de alimento iniciales (índices en `pois`)
    sources = rng.sample(range(len(pois)), n_sources)
    trial_counters = [0] * n_sources

    def eval_idx(idx: int) -> float:
        return _fitness_poi(
            pois[idx], user_lat, user_lng, pref_types, pref_tags, voted_ids
        )

    fitnesses = [eval_idx(i) for i in sources]

    for _ in range(iteraciones):
        # 1. Abejas empleadas: explorar vecindario de cada fuente
        for i in range(n_sources):
            candidato = rng.randrange(len(pois))
            fit_cand = eval_idx(candidato)
            if fit_cand > fitnesses[i]:
                sources[i] = candidato
                fitnesses[i] = fit_cand
                trial_counters[i] = 0
            else:
                trial_counters[i] += 1

        # 2. Abejas observadoras: reforzar fuentes con mayor fitness
        total_fit = sum(max(0.01, f) for f in fitnesses)
        probs = [max(0.01, f) / total_fit for f in fitnesses]
        for _ in range(n_sources):
            elegida = rng.choices(range(n_sources), weights=probs, k=1)[0]
            vecino = rng.randrange(len(pois))
            fit_vec = eval_idx(vecino)
            if fit_vec > fitnesses[elegida]:
                sources[elegida] = vecino
                fitnesses[elegida] = fit_vec
                trial_counters[elegida] = 0
            else:
                trial_counters[elegida] += 1

        # 3. Abejas exploradoras: reemplazar fuentes agotadas por serendipia/diversidad
        limite_abandono = 5
        for i in range(n_sources):
            if trial_counters[i] >= limite_abandono:
                # Priorizar POIs con menor número de votos o aforo bajo
                orden_exploracion = sorted(
                    range(len(pois)),
                    key=lambda idx: (
                        int(pois[idx].get("total_votos") or 0),
                        0 if str(pois[idx].get("aforo")).lower() == "bajo" else 1,
                    ),
                )
                sources[i] = orden_exploracion[i % len(orden_exploracion)]
                fitnesses[i] = eval_idx(sources[i])
                trial_counters[i] = 0

    # Ordenar resultados únicos por fitness descendente
    ranking = sorted(
        zip(sources, fitnesses),
        key=lambda item: item[1],
        reverse=True,
    )

    vistos = set()
    sugerencias = []
    for idx, score in ranking:
        poi = pois[idx]
        pid = poi.get("id")
        if pid in vistos:
            continue
        vistos.add(pid)
        aforo = poi.get("aforo") or "Sin dato"
        motivo = (
            f"Serendipia ABC · Aforo {aforo}"
            + (f" · {poi.get('tipo')}" if poi.get("tipo") else "")
        )
        sugerencias.append({
            **poi,
            "abc_score": round(score, 3),
            "motivo_sugerencia": motivo,
        })
        if len(sugerencias) >= top_n:
            break

    return {
        "desbloqueado": True,
        "likes_actuales": total_likes_usuario,
        "likes_requeridos": meta_likes,
        "restantes": 0,
        "sugerencias": sugerencias,
    }