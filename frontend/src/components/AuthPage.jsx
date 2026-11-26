import React, { useState, useEffect } from 'react';
import logoLayra from '../img/logo.png';
import bannerLayra from '../img/banner1.png';
import bannerRegistro from '../img/banner2.png';
import { iniciarSesion, registrarUsuario } from '../services/authService';

export default function AuthPage({ onLoginSuccess }) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rol, setRol] = useState('ciudadano');

  // Precarga de banners en el nivel raíz del componente
  useEffect(() => {
    const img1 = new Image();
    img1.src = bannerLayra;
    const img2 = new Image();
    img2.src = bannerRegistro;
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');

    const cleanUser = usuario.trim();
    const cleanNombre = nombre.trim();

    if (!cleanUser || !password.trim()) {
      setError('Por favor ingresa usuario y contraseña.');
      return;
    }

    if (isRegistering && !cleanNombre) {
      setError('Por favor ingresa tu nombre.');
      return;
    }

    setIsSubmitting(true);
    try {
      const apiUser = isRegistering
        ? await registrarUsuario({
            fullName: cleanNombre,
            username: cleanUser,
            password,
            rol,
          })
        : await iniciarSesion({
            username: cleanUser,
            password,
          });

      const rolReal = (apiUser.rol || (isRegistering ? rol : 'ciudadano'))
        .toLowerCase()
        .trim();

      // Conservamos el rol real del backend ('ciudadano' o 'negocio')
      const userData = {
        id: apiUser.id,
        username: apiUser.username || cleanUser,
        fullName:
          apiUser.fullName ||
          apiUser.nombre ||
          (isRegistering ? cleanNombre : cleanUser),
        nombre:
          apiUser.nombre ||
          apiUser.fullName ||
          (isRegistering ? cleanNombre : cleanUser),
        correo: apiUser.correo || `${cleanUser}@layra.app`,
        rol: rolReal,
      };

      localStorage.setItem('layra_user', JSON.stringify(userData));
      onLoginSuccess(userData);
    } catch (err) {
      setError(err.message || 'Ocurrió un error al conectar con el servidor.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh lg:h-dvh w-full bg-[#24b47e] flex flex-col justify-between font-sans text-white select-none overflow-x-hidden lg:overflow-hidden">
      {/* BARRA SUPERIOR */}
      <header className="w-full px-4 sm:px-8 lg:px-10 pt-3 sm:pt-4 pb-1 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 sm:gap-4">
          <img
            src={logoLayra}
            alt="Layra Logo"
            className="w-9 h-9 sm:w-11 sm:h-11 object-contain"
          />
          <div className="h-7 sm:h-8 w-[3px] bg-white rounded-full" />
          <span className="text-2xl sm:text-3xl font-bold tracking-wide text-white">
            Layra
          </span>
        </div>

        {/* Ícono de engranaje superior derecho con paleta oscura */}
        <button
          type="button"
          title="Configuración y Seguridad"
          onClick={() =>
            alert(
              'Aviso de Seguridad: Por protocolos del proyecto, utiliza credenciales ficticias de prueba.'
            )
          }
          className="w-10 h-10 rounded-xl bg-[#0E161E]/90 hover:bg-[#0E161E] border border-slate-700/80 text-slate-200 hover:text-[#24b47e] flex items-center justify-center shadow-md transition-all duration-300 group cursor-pointer"
        >
          <svg
            className="w-5 h-5 sm:w-6 sm:h-6 group-hover:rotate-45 transition-transform duration-300"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
        </button>
      </header>

      {/* CONTENEDOR PRINCIPAL AJUSTADO AL VIEWPORT */}
      <main className="flex-1 min-h-0 flex items-center justify-center px-4 sm:px-8 lg:px-12 py-2 sm:py-3">
        <div className="w-full max-w-[1360px] h-full max-h-[680px] grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-stretch">
          {/* TARJETA IZQUIERDA: FORMULARIO (5 columnas) */}
          <div className="lg:col-span-5 min-h-0 border-[2px] sm:border-[3px] border-white/90 rounded-3xl lg:rounded-[36px] px-5 sm:px-8 py-4 sm:py-5 flex flex-col items-center justify-center bg-white/10 backdrop-blur-xs shadow-xl overflow-y-auto">
            {/* Ícono lineal de perfil + caja de contraseña */}
            <div className="mb-2 sm:mb-3 flex flex-col items-center shrink-0">
              <svg
                className="w-14 h-14 sm:w-16 sm:h-16 lg:w-[72px] lg:h-[72px] text-white"
                viewBox="0 0 100 100"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="50" cy="26" r="12" />
                <path d="M28 56 C28 43, 72 43, 72 56 Z" />
                <rect x="18" y="64" width="64" height="24" rx="2" />
                <circle cx="33" cy="76" r="1.8" fill="currentColor" />
                <circle cx="41" cy="76" r="1.8" fill="currentColor" />
                <circle cx="50" cy="76" r="1.8" fill="currentColor" />
                <circle cx="59" cy="76" r="1.8" fill="currentColor" />
                <circle cx="67" cy="76" r="1.8" fill="currentColor" />
              </svg>
            </div>

            {error && (
              <div className="w-full max-w-sm mb-2.5 py-1.5 px-3.5 rounded-xl bg-[#0E161E] border border-red-500/70 text-red-300 text-xs text-center font-medium shadow-md shrink-0">
                {error}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="w-full max-w-sm space-y-2.5 sm:space-y-3"
            >
              {isRegistering && (
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-white mb-1 pl-2">
                    Nombre completo
                  </label>
                  <div className="p-[2px] rounded-full border-2 border-white">
                    <input
                      type="text"
                      maxLength={80}
                      placeholder="Ej. Walter Hartwell White"
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      className="w-full px-4 py-1.5 sm:py-2 rounded-full bg-white/15 text-white placeholder-white/70 text-sm focus:outline-none focus:bg-white/25 transition-colors"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs sm:text-sm font-bold text-white mb-1 pl-2">
                  Usuario
                </label>
                <div className="p-[2px] rounded-full border-2 border-white">
                  <input
                    type="text"
                    maxLength={40}
                    placeholder="••••••••••••••••••••••••"
                    value={usuario}
                    onChange={(e) => setUsuario(e.target.value)}
                    className="w-full px-4 py-1.5 sm:py-2 rounded-full bg-white/15 text-white placeholder-white/80 text-sm focus:outline-none focus:bg-white/25 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-bold text-white mb-1 pl-2">
                  Contraseña
                </label>
                <div className="p-[2px] rounded-full border-2 border-white">
                  <input
                    type="password"
                    maxLength={60}
                    placeholder="••••••••••••••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-1.5 sm:py-2 rounded-full bg-white/15 text-white placeholder-white/80 text-sm focus:outline-none focus:bg-white/25 transition-colors"
                  />
                </div>
              </div>

              {isRegistering && (
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-white mb-1 pl-2">
                    Tipo de cuenta
                  </label>
                  <div className="p-1 rounded-full border-2 border-slate-700/80 grid grid-cols-2 gap-1 bg-[#0E161E]/95 shadow-inner">
                    <button
                      type="button"
                      onClick={() => setRol('ciudadano')}
                      className={`py-1.5 px-3 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        rol === 'ciudadano'
                          ? 'bg-[#24b47e] text-slate-950 shadow-md'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      Ciudadano
                    </button>
                    <button
                      type="button"
                      onClick={() => setRol('negocio')}
                      className={`py-1.5 px-3 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        rol === 'negocio'
                          ? 'bg-[#24b47e] text-slate-950 shadow-md'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      Dueño de Negocio
                    </button>
                  </div>
                </div>
              )}

              {/* Botón principal con paleta oscura */}
              <div className="pt-2 flex justify-center">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-64 py-2.5 px-6 rounded-full border border-slate-700/80 bg-[#0E161E] hover:bg-slate-900 disabled:opacity-60 text-white hover:text-[#24b47e] font-bold text-sm sm:text-base tracking-wide shadow-xl transition-all transform active:scale-95 cursor-pointer"
                >
                  {isSubmitting
                    ? 'Conectando...'
                    : isRegistering
                    ? 'Crear Cuenta'
                    : 'Iniciar Sesion'}
                </button>
              </div>
            </form>

            <p className="mt-3 sm:mt-4 text-xs sm:text-sm font-semibold text-white flex items-center justify-center gap-1.5 shrink-0">
              <span>{isRegistering ? '¿Ya tienes cuenta?' : '¿Eres nuevo?'}</span>
              <button
                type="button"
                onClick={() => {
                  setIsRegistering(!isRegistering);
                  setError('');
                }}
                className="px-3 py-1 rounded-full bg-[#0E161E]/85 hover:bg-[#0E161E] border border-slate-700/70 text-[#24b47e] text-xs font-bold transition-colors cursor-pointer"
              >
                {isRegistering ? 'Inicia Sesion' : 'Registrate'}
              </button>
            </p>
          </div>

          {/* TARJETA DERECHA: BANNER DINÁMICO (7 columnas) */}
          <div className="lg:col-span-7 min-h-[210px] sm:min-h-[260px] lg:min-h-0 border-[2px] sm:border-[3px] border-white/90 rounded-3xl lg:rounded-[36px] p-3 sm:p-4 lg:p-5 flex items-center justify-center bg-white/10 shadow-xl overflow-hidden">
            <div className="w-full h-full rounded-2xl lg:rounded-3xl overflow-hidden shadow-2xl bg-[#0E161E] flex items-center justify-center">
              <img
                src={isRegistering ? bannerRegistro : bannerLayra}
                alt={
                  isRegistering
                    ? 'Únete a la comunidad de Layra'
                    : 'Llevándote a nuevos lugares cerca de ti con Layra'
                }
                className="w-full h-full object-cover transition-all duration-300"
              />
            </div>
          </div>
        </div>
      </main>

      {/* PIE DE PÁGINA */}
      <footer className="w-full border-t-[2px] border-white/90 py-2 px-4 text-center bg-[#1f9e6e]/40 shrink-0">
        <p className="text-[11px] sm:text-xs text-white font-bold">
          © 2026 Layra System. Todos los derechos reservados. · Developed by Los
          Cesarines 2 Team
        </p>
      </footer>
    </div>
  );
}