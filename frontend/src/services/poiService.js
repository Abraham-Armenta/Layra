const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Respaldo local únicamente si el servidor FastAPI está apagado
export const POIS_RESPALDO = [
  {
    id: 'local-1',
    user_id: null,
    autor_nombre: 'Comunidad Layra',
    nombre: 'Mirador El Vigía',
    tipo: 'Mirador Natural',
    descripcion: 'Vista panorámica de la bahía sin aglomeraciones.',
    lat: 31.8725,
    lng: -116.643,
    aforo: 'Bajo',
    etiquetas: ['Poco concurrido', '3 km', 'Zona segura', 'Fotos sin filtro'],
    foto_url: null,
  },
  {
    id: 'local-2',
    user_id: null,
    autor_nombre: 'Comunidad Layra',
    nombre: 'Parque Cañón de Doña Petra',
    tipo: 'Senderismo / Parque',
    descripcion: 'Senderos tranquilos ideales para caminar por la tarde.',
    lat: 31.895,
    lng: -116.605,
    aforo: 'Bajo',
    etiquetas: ['Poco concurrido', 'Periferia', 'Con estacionamiento', 'Reseñas locales'],
    foto_url: null,
  },
  {
    id: 'local-3',
    user_id: null,
    autor_nombre: 'Comunidad Layra',
    nombre: 'Ventana al Mar',
    tipo: 'Malecón / Plaza',
    descripcion: 'Punto céntrico frente al puerto.',
    lat: 31.8606,
    lng: -116.6258,
    aforo: 'Alto',
    etiquetas: ['< 1 km', 'Zona segura', 'Con estacionamiento'],
    foto_url: null,
  },
];

/**
 * Trae todos los pines desde el backend FastAPI
 */
export async function obtenerTodosLosPines(currentUserId = null) {
  try {
    const res = await fetch(`${API_URL}/api/pois`);
    if (!res.ok) throw new Error('Error consultando API de pines');

    const json = await res.json();
    const listaBase = json.pois && json.pois.length > 0 ? json.pois : POIS_RESPALDO;

    const formateados = listaBase.map((pin) => ({
      ...pin,
      esMio: Boolean(currentUserId && pin.user_id === currentUserId),
    }));

    return { data: formateados, offline: false };
  } catch (err) {
    console.warn('Backend no disponible, usando respaldo local:', err.message);
    return {
      data: POIS_RESPALDO.map((p) => ({ ...p, esMio: false })),
      offline: true,
    };
  }
}

/**
 * Envía un pin nuevo al backend FastAPI (valida rol ciudadano y coordenadas de Ensenada)
 */
export async function crearNuevoPin(nuevoPin, user) {
  if (!user?.id) {
    throw new Error('Debes iniciar sesión para guardar un pin.');
  }

  const payload = {
    user_id: user.id,
    autor_nombre: user.username || user.fullName || 'Usuario',
    nombre: nuevoPin.nombre.trim(),
    tipo: nuevoPin.tipo,
    descripcion: nuevoPin.descripcion?.trim() || '',
    lat: Number(nuevoPin.lat),
    lng: Number(nuevoPin.lng),
    aforo: nuevoPin.aforo || 'Bajo',
    etiquetas: nuevoPin.etiquetas || [],
    foto_url: nuevoPin.foto_url || null,
  };

  const res = await fetch(`${API_URL}/api/pois`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = Array.isArray(data?.detail) ? data.detail[0].msg : data?.detail;
    throw new Error(msg || 'No se pudo guardar el pin.');
  }

  return { ...data.poi, esMio: true };
}

/**
 * Elimina un pin a través del backend FastAPI verificando autoría
 */
export async function eliminarPin(pinId, userId = null) {
  const uid =
    userId || JSON.parse(localStorage.getItem('layra_user') || '{}')?.id;

  if (!uid) {
    throw new Error('Debes iniciar sesión para eliminar un pin.');
  }

  const res = await fetch(
    `${API_URL}/api/pois/${encodeURIComponent(pinId)}?user_id=${encodeURIComponent(uid)}`,
    { method: 'DELETE' }
  );

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.detail || 'No se pudo eliminar el pin.');
  }

  return true;
}

/**
 * Califica un pin de 1 a 5 estrellas en el backend FastAPI (solo rol ciudadano)
 */
export async function calificarPin(pinId, estrellas, userId) {
  if (!userId) {
    throw new Error('Debes iniciar sesión para calificar un lugar.');
  }

  const res = await fetch(`${API_URL}/api/pois/${encodeURIComponent(pinId)}/calificar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_id: userId,
      estrellas: Number(estrellas),
    }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = Array.isArray(data?.detail) ? data.detail[0].msg : data?.detail;
    throw new Error(msg || 'No se pudo registrar la calificación.');
  }

  return data;
}

/**
 * Sube una imagen al backend FastAPI -> Cloudinary y devuelve la URL segura
 */
export async function subirImagenPin(archivo, userId) {
  if (!userId) {
    throw new Error('Debes iniciar sesión para subir imágenes.');
  }

  const formData = new FormData();
  formData.append('file', archivo);
  formData.append('user_id', userId);

  const res = await fetch(`${API_URL}/api/pois/upload-imagen`, {
    method: 'POST',
    body: formData,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.detail || 'No se pudo subir la imagen.');
  }

  return data.url;
}

export async function reclamarNegocioPin(pinId, userId) {
  const res = await fetch(`${API_URL}/api/negocio/reclamar/${encodeURIComponent(pinId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_id: userId }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.detail || 'No se pudo vincular el lugar.');
  }
  return data;
}

/**
 * Desvincula un pin previamente reclamado por la cuenta de negocio
 */
export async function desvincularNegocioPin(pinId, userId) {
  const res = await fetch(
    `${API_URL}/api/negocio/reclamar/${encodeURIComponent(pinId)}?user_id=${encodeURIComponent(userId)}`,
    { method: 'DELETE' }
  );

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.detail || 'No se pudo desvincular el lugar.');
  }
  return data;
}

/**
 * Obtiene los locales vinculados y métricas agregadas de Ensenada para el rol negocio
 */
export async function obtenerDashboardNegocio(userId) {
  const res = await fetch(`${API_URL}/api/negocio/dashboard/${encodeURIComponent(userId)}`);
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.detail || 'No se pudieron cargar las métricas de negocio.');
  }
  return data;
}

/**
 * Consulta el estado de desbloqueo (10 likes/votos) y sugerencias ABC
 */
export async function obtenerSugerenciasAbc(userId, coords = null) {
  if (!userId) {
    return {
      desbloqueado: false,
      likes_actuales: 0,
      likes_requeridos: 10,
      restantes: 10,
      sugerencias: [],
    };
  }

  const params = new URLSearchParams();
  if (coords?.lat != null && coords?.lng != null) {
    params.set('lat', String(coords.lat));
    params.set('lng', String(coords.lng));
  }

  const query = params.toString() ? `?${params.toString()}` : '';
  const res = await fetch(
    `${API_URL}/api/sugerencias/${encodeURIComponent(userId)}${query}`
  );

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.detail || 'No se pudieron obtener las sugerencias.');
  }

  return data;
}