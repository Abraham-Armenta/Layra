const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Garantiza que SIEMPRE devuelva un string legible y nunca [object Object]
function extraerMensajeError(data, fallback) {
  if (!data) return fallback;

  if (typeof data.detail === 'string') {
    return data.detail;
  }

  if (Array.isArray(data.detail) && data.detail.length > 0) {
    const err = data.detail[0];
    const campo = Array.isArray(err.loc) ? err.loc[err.loc.length - 1] : '';

    if (campo === 'username') {
      return 'El usuario debe tener al menos 3 caracteres válidos (letras, números, . _ -).';
    }
    if (campo === 'password') {
      return 'La contraseña debe tener al menos 6 caracteres.';
    }
    if (campo === 'full_name') {
      return 'Ingresa un nombre válido (mínimo 2 caracteres).';
    }
    return typeof err.msg === 'string' ? err.msg : fallback;
  }

  if (typeof data.message === 'string') return data.message;
  return fallback;
}

export async function registrarUsuario({ fullName, username, password, rol = 'ciudadano' }) {
  let response;
  try {
    response = await fetch(`${API_URL}/api/auth/registro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: fullName,
        username,
        password,
        rol,
      }),
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor backend (verifica que uvicorn esté corriendo).');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(extraerMensajeError(data, 'Error al crear la cuenta.'));
  }

  return data.user;
}

export async function iniciarSesion({ username, password }) {
  let response;
  try {
    response = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username,
        password,
      }),
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor backend (verifica que uvicorn esté corriendo).');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(extraerMensajeError(data, 'Usuario o contraseña incorrectos.'));
  }

  return data.user;
}

export async function cerrarSesion() {
  localStorage.removeItem('layra_user');
}

export async function obtenerUsuarioActual() {
  try {
    const raw = localStorage.getItem('layra_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}