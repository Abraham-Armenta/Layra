import React, { useEffect, useState } from 'react';
import { obtenerDashboardNegocio } from '../services/poiService';

export default function BusinessDrawer({ isOpen, user, onClose, onSelectPoi }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !user?.id) return;

    let activo = true;
    setLoading(true);
    setError('');

    obtenerDashboardNegocio(user.id)
      .then((res) => {
        if (activo) setData(res);
      })
      .catch((err) => {
        if (activo) setError(err.message || 'Error al cargar el panel.');
      })
      .finally(() => {
        if (activo) setLoading(false);
      });

    return () => {
      activo = false;
    };
  }, [isOpen, user?.id]);

  if (!isOpen) return null;

  const misLugares = data?.mis_lugares || [];
  const zona = data?.resumen_zona || {
    total_lugares: 0,
    promedio_estrellas_zona: 0,
    distribucion_aforo: { Bajo: 0, Moderado: 0, Alto: 0 },
    top_etiquetas: [],
    top_lugares: [],
  };

  const totalAforo =
    (zona.distribucion_aforo.Bajo || 0) +
      (zona.distribucion_aforo.Moderado || 0) +
      (zona.distribucion_aforo.Alto || 0) || 1;

  return (
    <aside className="fixed top-24 right-6 bottom-6 z-[1150] w-[calc(100%-3rem)] max-w-[420px] rounded-2xl bg-[#0E161E]/95 backdrop-blur-md border border-slate-700/70 p-5 text-white shadow-2xl overflow-y-auto flex flex-col justify-between">
      <div>
        {/* Encabezado */}
        <div className="flex items-start justify-between gap-3 pb-3 mb-4 border-b border-slate-800">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-[#24b47e] font-semibold">
              Panel de Inteligencia Comercial
            </span>
            <h2 className="text-xl font-bold mt-0.5">Mi Negocio en Ensenada</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-300 text-sm shrink-0 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {loading && (
          <div className="py-10 text-center text-xs text-[#94A3B8]">
            Analizando actividad ciudadana en el mapa...
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/20 border border-red-500/50 text-xs text-red-300">
            {error}
          </div>
        )}

        {!loading && data && (
          <div className="space-y-5">
            {/* BLOQUE 1: MIS ESTABLECIMIENTOS VINCULADOS */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Mis Lugares Vinculados ({misLugares.length})
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#24b47e]/15 text-[#24b47e] font-semibold">
                  Verificación Demo
                </span>
              </div>

              {misLugares.length === 0 ? (
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-dashed border-slate-700 text-xs text-[#94A3B8] leading-relaxed">
                  Aún no has reclamado ningún establecimiento. Haz clic sobre cualquier pin en el mapa y selecciona{' '}
                  <strong className="text-white">“Reclamar como mi negocio”</strong> para monitorearlo aquí.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {misLugares.map((lugar) => (
                    <div
                      key={lugar.id}
                      onClick={() => onSelectPoi(lugar)}
                      className="p-3 rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 hover:border-[#24b47e]/60 transition-all cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] text-[#24b47e] font-semibold uppercase">
                            {lugar.tipo}
                          </span>
                          <h4 className="text-sm font-bold text-white">{lugar.nombre}</h4>
                        </div>
                        <span className="text-xs font-bold text-amber-400 shrink-0">
                          ★ {lugar.promedio_estrellas || 0} ({lugar.total_votos || 0})
                        </span>
                      </div>

                      <div className="mt-2 flex items-center justify-between text-[11px] text-[#94A3B8]">
                        <span>
                          Aforo percibido:{' '}
                          <strong className="text-slate-200">{lugar.aforo || 'Bajo'}</strong>
                        </span>
                        <span className="text-[#24b47e]">Ver en mapa →</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* BLOQUE 2: MÉTRICAS DE PERCEPCIÓN EN ENSENADA */}
            <div className="pt-4 border-t border-slate-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
                Panorama Ciudadano (Ensenada)
              </h3>

              <div className="grid grid-cols-2 gap-2.5 mb-4">
                <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                  <span className="block text-[11px] text-[#94A3B8]">Pines en mapa</span>
                  <span className="text-lg font-bold text-white">{zona.total_lugares}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                  <span className="block text-[11px] text-[#94A3B8]">Promedio ciudad</span>
                  <span className="text-lg font-bold text-amber-400">
                    ★ {zona.promedio_estrellas_zona}
                  </span>
                </div>
              </div>

              {/* Barras de aforo */}
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 mb-3">
                <span className="block text-xs font-semibold text-slate-200 mb-2.5">
                  Distribución de afluencia percibida
                </span>
                <div className="space-y-2 text-xs">
                  {[
                    { label: 'Aforo Bajo (Tranquilo)', key: 'Bajo', color: 'bg-[#24b47e]' },
                    { label: 'Aforo Moderado', key: 'Moderado', color: 'bg-amber-400' },
                    { label: 'Aforo Alto (Saturado)', key: 'Alto', color: 'bg-rose-500' },
                  ].map((item) => {
                    const count = zona.distribucion_aforo[item.key] || 0;
                    const pct = Math.round((count / totalAforo) * 100);
                    return (
                      <div key={item.key}>
                        <div className="flex justify-between text-[11px] text-[#94A3B8] mb-1">
                          <span>{item.label}</span>
                          <span className="text-slate-200 font-semibold">
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full ${item.color} rounded-full`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Etiquetas más valoradas por ciudadanos */}
              {zona.top_etiquetas.length > 0 && (
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <span className="block text-xs font-semibold text-slate-200 mb-2">
                    Lo que más destacan los ciudadanos
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {zona.top_etiquetas.map((t) => (
                      <span
                        key={t.etiqueta}
                        className="px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700/70 text-[11px] text-slate-200"
                      >
                        {t.etiqueta} <strong className="text-[#24b47e]">({t.cantidad})</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="pt-3 mt-4 border-t border-slate-800 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-white hover:bg-slate-700 cursor-pointer"
        >
          Cerrar panel
        </button>
      </div>
    </aside>
  );
}