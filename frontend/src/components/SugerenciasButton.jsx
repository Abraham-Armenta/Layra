import React, { useEffect, useState, useCallback } from 'react';
import { obtenerSugerenciasAbc } from '../services/poiService';

export default function SugerenciasButton({ user, coords, onSelectSugerencias }) {
  const [estado, setEstado] = useState({
    desbloqueado: false,
    likes_actuales: 0,
    likes_requeridos: 10,
    restantes: 10,
    sugerencias: [],
  });
  const [cargando, setCargando] = useState(false);

  const cargarEstado = useCallback(async () => {
    if (!user?.id) return null;
    setCargando(true);
    try {
      const data = await obtenerSugerenciasAbc(user.id, coords);
      setEstado(data);
      return data;
    } catch (err) {
      console.warn('Error consultando sugerencias ABC:', err.message);
      return null;
    } finally {
      setCargando(false);
    }
  }, [user?.id, coords?.lat, coords?.lng]);

  useEffect(() => {
    cargarEstado();
  }, [cargarEstado]);

  const { desbloqueado, likes_actuales, likes_requeridos, restantes } = estado;
  const pct = Math.min(
    100,
    Math.round((likes_actuales / Math.max(1, likes_requeridos)) * 100)
  );

  const handleClick = async () => {
    if (!desbloqueado || !user?.id || cargando) return;
    const data = await cargarEstado();
    if (data?.desbloqueado && onSelectSugerencias) {
      onSelectSugerencias(data.sugerencias || []);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!desbloqueado || cargando}
      title={
        desbloqueado
          ? 'Ver recomendaciones generadas por Colonia de Abejas'
          : `Califica o da like a ${restantes} lugar(es) más para desbloquear (${likes_actuales}/${likes_requeridos})`
      }
      className={`px-4 py-2 rounded-xl border text-xs font-bold flex flex-col gap-1 transition-all ${
        desbloqueado
          ? 'bg-[#0E161E] hover:bg-slate-900 border-[#24b47e] text-[#24b47e] shadow-md cursor-pointer active:scale-95'
          : 'bg-[#0E161E]/80 border-slate-700/80 text-slate-400 cursor-not-allowed'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span>
          {cargando
            ? 'Calculando...'
            : desbloqueado
            ? 'Boton Sugerencia'
            : `Sugerencias (${likes_actuales}/${likes_requeridos})`}
        </span>
        <span>{desbloqueado ? '(si)' : '(no)'}</span>
      </div>
      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-[#24b47e] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </button>
  );
}