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
    <div className="min-h-screen w-full bg-[#24b47e] flex flex-col justify-between font-sans text-white select-none overflow-x-hidden">
      {/* BARRA SUPERIOR */}
      <header className="w-full px-10 pt-6 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <img
            src={logoLayra}
            alt="Layra Logo"
            className="w-12 h-12 object-contain"
          />
          <div className="h-9 w-[3px] bg-white rounded-full" />
          <span className="text-3xl font-bold tracking-wide text-white">
            Layra
          </span>
        </div>

        {/* Ícono de engranaje superior derecho */}
        <button
          type="button"
          title="Configuración y Seguridad"
          onClick={() =>
            alert(
              'Aviso de Seguridad: Por protocolos del proyecto, utiliza credenciales ficticias de prueba.'
            )
          }
          className="text-white/90 hover:text-white hover:rotate-45 transition-transform duration-300 cursor-pointer"
        >
          <svg
            className="w-9 h-9"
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

      {/* CONTENEDOR PRINCIPAL EXPANDIDO */}
      <main className="flex-grow flex items-center justify-center px-8 lg:px-14 py-6">
        <div className="w-full max-w-[1400px] min-h-[620px] grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* TARJETA IZQUIERDA: FORMULARIO (5 columnas) */}
          <div className="lg:col-span-5 border-[3px] border-white/90 rounded-[40px] px-10 py-8 flex flex-col items-center justify-center bg-white/5 backdrop-blur-xs shadow-xl">
            {/* Ícono lineal de perfil + caja de contraseña */}
            <div className="mb-6 flex flex-col items-center">
              <svg
                className="w-24 h-24 text-white"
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
              <div className="w-full mb-4 py-2 px-4 rounded-full bg-red-500/90 text-white text-xs text-center font-medium shadow-md">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
              {isRegistering && (
                <div>
                  <label className="block text-sm font-bold text-white mb-1.5 pl-2">
                    Nombre completo
                  </label>
                  <div className="p-[3px] rounded-full border-2 border-white">
                    <input
                      type="text"
                      maxLength={80}
                      placeholder="Ej. Walter Hartwell White"
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      className="w-full px-5 py-2.5 rounded-full bg-white/15 text-white placeholder-white/70 text-sm focus:outline-none focus:bg-white/25 transition-colors"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-white mb-1.5 pl-2">
                  Usuario
                </label>
                <div className="p-[3px] rounded-full border-2 border-white">
                  <input
                    type="text"
                    maxLength={40}
                    placeholder="••••••••••••••••••••••••"
                    value={usuario}
                    onChange={(e) => setUsuario(e.target.value)}
                    className="w-full px-5 py-2.5 rounded-full bg-white/15 text-white placeholder-white/80 text-sm focus:outline-none focus:bg-white/25 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-white mb-1.5 pl-2">
                  Contraseña
                </label>
                <div className="p-[3px] rounded-full border-2 border-white">
                  <input
                    type="password"
                    maxLength={60}
                    placeholder="••••••••••••••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-5 py-2.5 rounded-full bg-white/15 text-white placeholder-white/80 text-sm focus:outline-none focus:bg-white/25 transition-colors"
                  />
                </div>
              </div>

              {isRegistering && (
                <div>
                  <label className="block text-sm font-bold text-white mb-1.5 pl-2">
                    Tipo de cuenta
                  </label>
                  <div className="p-[3px] rounded-full border-2 border-white grid grid-cols-2 gap-1 bg-white/10">
                    <button
                      type="button"
                      onClick={() => setRol('ciudadano')}
                      className={`py-2 px-3 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        rol === 'ciudadano'
                          ? 'bg-white text-[#177a55] shadow-md'
                          : 'text-white hover:bg-white/15'
                      }`}
                    >
                      Ciudadano
                    </button>
                    <button
                      type="button"
                      onClick={() => setRol('negocio')}
                      className={`py-2 px-3 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        rol === 'negocio'
                          ? 'bg-white text-[#177a55] shadow-md'
                          : 'text-white hover:bg-white/15'
                      }`}
                    >
                      Dueño de Negocio
                    </button>
                  </div>
                </div>
              )}

              {/* Botón escalado y estilizado */}
              <div className="pt-3 flex justify-center">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-64 py-3 px-8 rounded-full border-2 border-white bg-gradient-to-b from-white/30 to-white/75 hover:from-white/45 hover:to-white disabled:opacity-60 text-white hover:text-[#177a55] font-bold text-base tracking-wide shadow-lg transition-all transform active:scale-95 cursor-pointer"
                >
                  {isSubmitting
                    ? 'Conectando...'
                    : isRegistering
                    ? 'Crear Cuenta'
                    : 'Iniciar Sesion'}
                </button>
              </div>
            </form>

            <p className="mt-5 text-sm font-semibold text-white">
              {isRegistering ? '¿Ya tienes cuenta?' : '¿Eres nuevo?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setIsRegistering(!isRegistering);
                  setError('');
                }}
                className="underline hover:text-white/80 ml-1 cursor-pointer"
              >
                {isRegistering ? 'Inicia Sesion' : 'Registrate'}
              </button>
            </p>
          </div>

          {/* TARJETA DERECHA: BANNER DINÁMICO (banner1 para Login, banner2 para Registro) */}
          <div className="lg:col-span-7 border-[3px] border-white/90 rounded-[40px] p-6 flex items-center justify-center bg-white/5 shadow-xl">
            <div className="w-full h-full rounded-3xl overflow-hidden shadow-2xl bg-white flex items-center justify-center">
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
      <footer className="w-full border-t-[2px] border-white/90 py-3 px-4 text-center bg-[#1f9e6e]/40">
        <p className="text-xs text-white font-bold mt-0.5">
          © 2026 Layra System. Todos los derechos reservados. · Developed by Los
          Cesarines 2 Team
        </p>
      </footer>
    </div>
  );
}