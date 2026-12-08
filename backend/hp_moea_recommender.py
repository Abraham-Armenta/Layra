import math
import random
from typing import Any, Dict, List, Optional, Tuple


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _factor_madurez_perfil(num_interacciones: int, meta_madurez: int = 30) -> float:
    """Escala gradualmente [0.15 .. 1.0] a lo largo de 30 calificaciones."""
    progreso = min(1.0, max(0, num_interacciones) / float(max(1, meta_madurez)))
    return round(0.15 + 0.85 * progreso, 3)


def _afinidad_tematica(
    poi: Dict[str, Any],
    preferred_types: set,
    preferred_tags: set,
    madurez: float,
) -> float:
    if not preferred_types and not preferred_tags:
        return 0.35

    tipo_base = 0.65 if poi.get("tipo") in preferred_types else 0.15
    tags = set(poi.get("etiquetas") or [])
    tag_base = min(len(tags & preferred_tags) * 0.25, 0.75)
    afinidad_cruda = min(1.0, 0.55 * tipo_base + 0.45 * tag_base)

    afinidad_base = 0.35
    return (1.0 - madurez) * afinidad_base + madurez * afinidad_cruda


def _objetivos_poi(
    poi: Dict[str, Any],
    user_lat: Optional[float],
    user_lng: Optional[float],
    preferred_types: set,
    preferred_tags: set,
    voted_poi_ids: set,
    madurez: float,
) -> Tuple[float, float]:
    ya_votado = str(poi.get("id")) in voted_poi_ids
    penalizacion_voto = -0.35 if ya_votado else 0.10

    afinidad = _afinidad_tematica(poi, preferred_types, preferred_tags, madurez)
    promedio = float(poi.get("promedio_estrellas") or 0.0)
    calidad = promedio / 5.0

    cercania = 0.5
    if (
        user_lat is not None
        and user_lng is not None
        and poi.get("lat") is not None
        and poi.get("lng") is not None
    ):
        dist_km = _haversine_km(
            float(user_lat), float(user_lng), float(poi["lat"]), float(poi["lng"])
        )
        cercania = 1.0 / (1.0 + (dist_km / 8.0))

    ganancia = 0.45 * afinidad + 0.30 * calidad + 0.25 * cercania + penalizacion_voto

    total_votos = int(poi.get("total_votos") or 0)
    baja_saturacion = 1.0 / (1.0 + math.log1p(max(0, total_votos)))

    aforo = str(poi.get("aforo") or "").lower()
    if aforo == "bajo":
        factor_aforo = 1.0
    elif aforo in ("medio", "moderado"):
        factor_aforo = 0.65
    elif aforo == "alto":
        factor_aforo = 0.15
    else:
        factor_aforo = 0.5

    novedad_bruta = 0.55 * baja_saturacion + 0.45 * factor_aforo
    novedad_afin = novedad_bruta * (0.40 + 0.60 * afinidad)
    if ya_votado:
        novedad_afin *= 0.2

    return ganancia, novedad_afin


def _evaluar_lista(
    lista_idx: List[int],
    scores_por_poi: List[Tuple[float, float]],
) -> Tuple[float, float]:
    if not lista_idx:
        return 0.0, 0.0
    k = len(lista_idx)
    g_sum = sum(scores_por_poi[i][0] for i in lista_idx)
    n_sum = sum(scores_por_poi[i][1] for i in lista_idx)
    return g_sum / k, n_sum / k


def _domina(a: Tuple[float, float], b: Tuple[float, float]) -> bool:
    return (a[0] >= b[0] and a[1] >= b[1]) and (a[0] > b[0] or a[1] > b[1])


def _frentes_no_dominados(valores: List[Tuple[float, float]]) -> List[List[int]]:
    n = len(valores)
    domina_a = [[] for _ in range(n)]
    contador_dominado = [0] * n
    frentes: List[List[int]] = [[]]

    for p in range(n):
        for q in range(n):
            if p == q:
                continue
            if _domina(valores[p], valores[q]):
                domina_a[p].append(q)
            elif _domina(valores[q], valores[p]):
                contador_dominado[p] += 1
        if contador_dominado[p] == 0:
            frentes[0].append(p)

    idx_frente = 0
    while frentes[idx_frente]:
        siguiente: List[int] = []
        for p in frentes[idx_frente]:
            for q in domina_a[p]:
                contador_dominado[q] -= 1
                if contador_dominado[q] == 0:
                    siguiente.append(q)
        idx_frente += 1
        frentes.append(siguiente)

    if not frentes[-1]:
        frentes.pop()
    return frentes


def _distancia_hacinamiento(
    frente: List[int], valores: List[Tuple[float, float]]
) -> Dict[int, float]:
    dist = {i: 0.0 for i in frente}
    if len(frente) <= 2:
        for i in frente:
            dist[i] = float("inf")
        return dist

    for m in range(2):
        orden = sorted(frente, key=lambda idx: valores[idx][m])
        dist[orden[0]] = float("inf")
        dist[orden[-1]] = float("inf")
        min_v = valores[orden[0]][m]
        max_v = valores[orden[-1]][m]
        rango = max_v - min_v
        if rango == 0:
            continue
        for k in range(1, len(orden) - 1):
            dist[orden[k]] += (valores[orden[k + 1]][m] - valores[orden[k - 1]][m]) / rango

    return dist


def _hipervolumen_2d(
    puntos: List[Tuple[float, float]],
    ref: Tuple[float, float] = (-1.0, -1.0),
) -> float:
    validos = [p for p in puntos if p[0] > ref[0] and p[1] > ref[1]]
    if not validos:
        return 0.0
    orden = sorted(validos, key=lambda p: p[0], reverse=True)
    hv = 0.0
    max_y = ref[1]
    for x, y in orden:
        if y > max_y:
            hv += (x - ref[0]) * (y - max_y)
            max_y = y
    return hv


def ejecutar_hp_moea_sugerencias(
    pois: List[Dict[str, Any]],
    total_likes_usuario: int = 0,
    meta_likes: int = 0,
    user_lat: Optional[float] = None,
    user_lng: Optional[float] = None,
    preferred_types: Optional[set] = None,
    preferred_tags: Optional[set] = None,
    voted_poi_ids: Optional[set] = None,
    excluir_ids: Optional[set] = None,
    paso_scroll: int = 0,
    top_n: int = 6,
    poblacion_size: int = 24,
    generaciones: int = 40,
    transicion_sms: int = 20,
) -> Dict[str, Any]:
    if not pois:
        return {
            "desbloqueado": True,
            "likes_actuales": total_likes_usuario,
            "likes_requeridos": 0,
            "restantes": 0,
            "sugerencias": [],
        }

    pref_types = preferred_types or set()
    pref_tags = preferred_tags or set()
    voted_ids = voted_poi_ids or set()
    excluidos = excluir_ids or set()

    # Filtrar los ya vistos en el scroll actual si quedan suficientes opciones
    candidatos = [p for p in pois if str(p.get("id")) not in excluidos]
    if len(candidatos) < min(top_n, len(pois)):
        candidatos = list(pois)

    num_interacciones = max(int(total_likes_usuario or 0), len(voted_ids))
    madurez = _factor_madurez_perfil(num_interacciones, meta_madurez=30)

    k_lista = min(top_n, len(candidatos))
    rng = random.Random()  # Sin semilla fija para permitir variedad real al scrollear

    scores_por_poi = [
        _objetivos_poi(
            poi, user_lat, user_lng, pref_types, pref_tags, voted_ids, madurez
        )
        for poi in candidatos
    ]
    todos_indices = list(range(len(candidatos)))

    def crear_individuo() -> List[int]:
        return rng.sample(todos_indices, k_lista)

    def cruzar(p1: List[int], p2: List[int]) -> List[int]:
        hijo: List[int] = []
        for gen in p1 + p2:
            if gen not in hijo:
                hijo.append(gen)
            if len(hijo) == k_lista:
                break
        while len(hijo) < k_lista:
            extra = rng.choice(todos_indices)
            if extra not in hijo:
                hijo.append(extra)
        return hijo

    def mutar(ind: List[int], prob: float = 0.25) -> List[int]:
        mutado = list(ind)
        if rng.random() < prob and len(todos_indices) > k_lista:
            pos = rng.randrange(k_lista)
            disponibles = [idx for idx in todos_indices if idx not in mutado]
            if disponibles:
                mutado[pos] = rng.choice(disponibles)
        return mutado

    poblacion = [crear_individuo() for _ in range(poblacion_size)]

    for gen in range(generaciones):
        hijos: List[List[int]] = []
        for _ in range(poblacion_size):
            a, b = rng.sample(poblacion, 2)
            hijos.append(mutar(cruzar(a, b)))

        combinada = poblacion + hijos
        valores = [_evaluar_lista(ind, scores_por_poi) for ind in combinada]

        if gen < transicion_sms:
            frentes = _frentes_no_dominados(valores)
            nueva_pob: List[List[int]] = []
            for frente in frentes:
                if len(nueva_pob) + len(frente) <= poblacion_size:
                    nueva_pob.extend(combinada[idx] for idx in frente)
                else:
                    dist = _distancia_hacinamiento(frente, valores)
                    restantes_cupo = poblacion_size - len(nueva_pob)
                    orden_frente = sorted(
                        frente, key=lambda idx: dist[idx], reverse=True
                    )
                    nueva_pob.extend(
                        combinada[idx] for idx in orden_frente[:restantes_cupo]
                    )
                    break
            poblacion = nueva_pob
        else:
            actual = list(combinada)
            while len(actual) > poblacion_size:
                pts_actual = [_evaluar_lista(ind, scores_por_poi) for ind in actual]
                hv_base = _hipervolumen_2d(pts_actual)
                peor_idx = 0
                menor_aporte = float("inf")
                for i in range(len(actual)):
                    sin_i = pts_actual[:i] + pts_actual[i + 1 :]
                    aporte = hv_base - _hipervolumen_2d(sin_i)
                    if aporte < menor_aporte:
                        menor_aporte = aporte
                        peor_idx = i
                actual.pop(peor_idx)
            poblacion = actual

    valores_final = [_evaluar_lista(ind, scores_por_poi) for ind in poblacion]
    frentes_final = _frentes_no_dominados(valores_final)
    primer_frente = frentes_final[0] if frentes_final else list(range(len(poblacion)))

    # Rotar entre las soluciones no dominadas del primer frente en cada clic (estilo TikTok)
    frente_ordenado = sorted(
        primer_frente,
        key=lambda idx: valores_final[idx][0] + valores_final[idx][1],
        reverse=True,
    )
    elegido_idx = frente_ordenado[paso_scroll % len(frente_ordenado)]
    lista_ganadora = poblacion[elegido_idx]

    pois_ordenados = sorted(
        lista_ganadora,
        key=lambda idx: scores_por_poi[idx][1] * 0.6 + scores_por_poi[idx][0] * 0.4,
        reverse=True,
    )

    # Rotar también el primer elemento de la lista según paso_scroll para que cada clic salte a un pin distinto
    if len(pois_ordenados) > 1 and paso_scroll > 0:
        desplazamiento = paso_scroll % len(pois_ordenados)
        pois_ordenados = pois_ordenados[desplazamiento:] + pois_ordenados[:desplazamiento]

    sugerencias = []
    for idx in pois_ordenados:
        poi = candidatos[idx]
        gan, nov = scores_por_poi[idx]
        aforo = poi.get("aforo") or "Sin dato"
        motivo = (
            f"Aforo {aforo}"
            + (f" · {poi.get('tipo')}" if poi.get("tipo") else "")
        )
        score_total = round(gan + nov, 3)
        sugerencias.append({
            **poi,
            "hp_moea_score": score_total,
            "abc_score": score_total,
            "ganancia": round(gan, 3),
            "novedad_afin": round(nov, 3),
            "motivo_sugerencia": motivo,
        })

    return {
        "desbloqueado": True,
        "likes_actuales": num_interacciones,
        "likes_requeridos": 0,
        "restantes": 0,
        "progreso_perfil": {
            "calificaciones": num_interacciones,
            "meta_madurez": 30,
            "madurez_porcentaje": round(madurez * 100, 1),
            "tipos_preferidos": sorted(list(pref_types)),
            "etiquetas_preferidas": sorted(list(pref_tags)),
        },
        "sugerencias": sugerencias,
    }


def ejecutar_abc_sugerencias(*args, **kwargs) -> Dict[str, Any]:
    return ejecutar_hp_moea_sugerencias(*args, **kwargs)