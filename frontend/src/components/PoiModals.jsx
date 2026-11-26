import React, { useState, useEffect } from 'react';
import {
  crearNuevoPin,
  eliminarPin,
  calificarPin,
  subirImagenPin,
  reclamarNegocioPin,
  desvincularNegocioPin,
} from '../services/poiService';

const ETIQUETAS_DISPONIBLES = [
  'Poco concurrido',
  'Zona segura',
  'Con estacionamiento',
  'Fotos sin filtro',
  'Reseñas locales',
  '< 1 km',
  '3 km',
  'Periferia',
];

export function CreatePoiDrawer({ coords, user, onClose, onCreated }) {
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState('Mirador Natural');
  const [descripcion, setDescripcion] = useState('');
  const [aforo, setAforo] = useState('Bajo');
  const [etiquetas, setEtiquetas] = useState(['Poco concurrido']);
  const [imagenFile, setImagenFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!imagenFile) {
      setPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(imagenFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imagenFile]);

  if (!coords) return null;

  const toggleEtiqueta = (tag) => {
    setEtiquetas((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) {
      setError('Escribe el nombre del lugar.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      let fotoUrl = null;
      if (imagenFile) {
        fotoUrl = await subirImagenPin(imagenFile, user.id);
      }

      const creado = await crearNuevoPin(
        {
          nombre,
          tipo,
          descripcion,
          lat: coords.lat,
          lng: coords.lng,
          aforo,
          etiquetas,
          foto_url: fotoUrl,
        },
        user
      );

      onCreated({ ...creado, promedio_estrellas: 0, total_votos: 0 });
    } catch (err) {
      setError(err.message || 'No se pudo crear el pin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside className="fixed top-24 right-6 bottom-6 z-[1150] w-[calc(100%-3rem)] max-w-[390px] rounded-2xl bg-[#0E161E]/95 backdrop-blur-md border border-slate-700/70 p-5 text-white shadow-2xl overflow-y-auto flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-[#24b47e] font-semibold">
              Contribución Ciudadana
            </span>
            <h2 className="text-lg font-bold">Nuevo Punto de Interés</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-300 text-sm cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="mb-3 px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-[#94A3B8] flex items-center justify-between">
          <span>Ubicación seleccionada</span>
          <span className="font-mono text-slate-200">
            {coords.lat}, {coords.lng}
          </span>
        </div>

        {error && (
          <div className="mb-3 p-2.5 rounded-xl bg-red-500/20 border border-red-500/50 text-xs text-red-300">
            {error}
          </div>
        )}

        <form id="create-poi-form" onSubmit={handleSubmit} className="space-y-3.5">
          {/* Subida de fotografía */}
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">
              Fotografía del lugar (opcional, máx. 5 MB)
            </label>
            <label className="block w-full rounded-xl border border-dashed border-slate-600 hover:border-[#24b47e] bg-slate-900/60 p-3 text-center cursor-pointer transition-colors">
              {previewUrl ? (
                <div className="relative">
                  <img
                    src={previewUrl}
                    alt="Vista previa"
                    className="w-full h-36 object-cover rounded-lg"
                  />
                  <span className="mt-2 inline-block text-[11px] text-[#24b47e] font-medium">
                    Cambiar imagen
                  </span>
                </div>
              ) : (
                <div className="py-3 text-xs text-slate-400">
                  <span className="block text-[#24b47e] font-semibold mb-0.5">
                    + Seleccionar imagen
                  </span>
                  JPG, PNG o WEBP
                </div>
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setImagenFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Nombre del lugar</label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Mirador Punta Banda"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-sm focus:outline-none focus:border-[#24b47e]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Categoría</label>
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs focus:outline-none focus:border-[#24b47e]"
              >
                <option>Mirador Natural</option>
                <option>Senderismo / Parque</option>
                <option>Playa / Costa</option>
                <option>Café / Local</option>
                <option>Cultural / Plaza</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Aforo percibido</label>
              <select
                value={aforo}
                onChange={(e) => setAforo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs focus:outline-none focus:border-[#24b47e]"
              >
                <option value="Bajo">Bajo</option>
                <option value="Moderado">Moderado</option>
                <option value="Alto">Alto</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Descripción breve</label>
            <textarea
              rows={2}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="¿Qué hace especial a este sitio?"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-sm focus:outline-none focus:border-[#24b47e]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">Etiquetas HCI</label>
            <div className="flex flex-wrap gap-1.5">
              {ETIQUETAS_DISPONIBLES.map((tag) => {
                const activo = etiquetas.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleEtiqueta(tag)}
                    className={`px-2.5 py-1 rounded-full text-xs transition-colors cursor-pointer ${
                      activo
                        ? 'bg-[#24b47e] text-slate-950 font-semibold'
                        : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        </form>
      </div>

      <div className="pt-4 mt-4 border-t border-slate-800 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300 hover:bg-slate-700 cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="submit"
          form="create-poi-form"
          disabled={loading}
          className="px-5 py-2 rounded-xl bg-[#24b47e] text-xs font-bold text-slate-950 hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          {loading ? 'Subiendo y guardando...' : 'Publicar Pin'}
        </button>
      </div>
    </aside>
  );
}

export function PoiDetailDrawer({
  poi,
  user,
  onClose,
  onDeleted,
  onRated,
  onClaimUpdated,
}) {
  const [hoverStar, setHoverStar] = useState(0);
  const [selectedStar, setSelectedStar] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Estados para vista expandida y visor de fotografía (800x600 px)
  const [isExpanded, setIsExpanded] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);

  // Estados para reporte ciudadano de incidencia
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportMotivo, setReportMotivo] = useState('Ubicación imprecisa');
  const [reportDescripcion, setReportDescripcion] = useState('');
  const [reportError, setReportError] = useState('');
  const [reportSuccess, setReportSuccess] = useState('');

  useEffect(() => {
    setSelectedStar(0);
    setHoverStar(0);
    setFeedback('');
    setError('');
    setIsExpanded(false);
    setShowPhotoModal(false);
    setShowReportForm(false);
    setReportMotivo('Ubicación imprecisa');
    setReportDescripcion('');
    setReportError('');
    setReportSuccess('');
  }, [poi?.id]);

  if (!poi) return null;

  const rolUsuario = (user?.rol || 'ciudadano').toLowerCase().trim();
  const esCiudadano = rolUsuario === 'ciudadano';
  const esNegocio = rolUsuario === 'negocio';
  const esMio = Boolean(user?.id && poi.user_id === user.id);
  const esMiNegocio = Boolean(user?.id && poi.negocio_id === user.id);
  const reclamadoPorOtro = Boolean(poi.negocio_id && poi.negocio_id !== user?.id);
  const esLocalDemo = String(poi.id).startsWith('local-');

  const handleExportCsv = () => {
    const escaparCsv = (valor) => {
      const texto = valor === null || valor === undefined ? '' : String(valor);
      return `"${texto.replace(/"/g, '""')}"`;
    };

    const encabezados = [
      'Nombre',
      'Categoria',
      'Latitud',
      'Longitud',
      'Calificacion',
      'Descripcion',
    ];
    const fila = [
      escaparCsv(poi.nombre),
      escaparCsv(poi.tipo),
      escaparCsv(poi.lat ?? ''),
      escaparCsv(poi.lng ?? ''),
      escaparCsv(poi.promedio_estrellas || 0),
      escaparCsv(poi.descripcion || 'Sin descripción'),
    ];

    const contenidoCsv = `\uFEFF${encabezados.join(',')}\n${fila.join(',')}`;
    const blob = new Blob([contenidoCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.setAttribute('download', `reporte_poi_${poi.id}.csv`);
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);
  };

  const handleEnviarReporte = (e) => {
    e.preventDefault();
    if (!reportDescripcion.trim()) {
      setReportError('Por favor describe el motivo del reporte');
      return;
    }
    setReportError('');
    setReportSuccess('Reporte enviado para revisión');
    setReportDescripcion('');
    setShowReportForm(false);
  };

  const handleCalificar = async (estrellas) => {
    if (!esCiudadano || busy) return;
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      const res = await calificarPin(poi.id, estrellas, user.id);
      setSelectedStar(estrellas);
      setFeedback(`¡Voto registrado! (${estrellas} ★)`);
      onRated(poi.id, res.promedio_estrellas, res.total_votos);
    } catch (err) {
      setError(err.message || 'No se pudo calificar.');
    } finally {
      setBusy(false);
    }
  };

  const handleReclamar = async () => {
    if (!esNegocio || busy) return;
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      const res = await reclamarNegocioPin(poi.id, user.id);
      setFeedback(res.mensaje);
      if (onClaimUpdated) onClaimUpdated(poi.id, user.id);
    } catch (err) {
      setError(err.message || 'No se pudo reclamar el negocio.');
    } finally {
      setBusy(false);
    }
  };

  const handleDesvincular = async () => {
    if (!esNegocio || busy) return;
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      await desvincularNegocioPin(poi.id, user.id);
      setFeedback('Lugar desvinculado de tu panel.');
      if (onClaimUpdated) onClaimUpdated(poi.id, null);
    } catch (err) {
      setError(err.message || 'No se pudo desvincular.');
    } finally {
      setBusy(false);
    }
  };

  const handleEliminar = async () => {
    if (!esMio || busy) return;
    setBusy(true);
    setError('');
    try {
      await eliminarPin(poi.id, user.id);
      onDeleted(poi.id);
    } catch (err) {
      setError(err.message || 'No se pudo eliminar el pin.');
      setBusy(false);
    }
  };

  return (
    <>
      <aside
        className={`fixed top-24 right-6 bottom-6 z-[1150] rounded-2xl bg-[#0E161E]/95 backdrop-blur-md border border-slate-700/70 p-5 text-white shadow-2xl overflow-y-auto flex flex-col justify-between transition-all duration-200 ${
          isExpanded
            ? 'left-6 w-auto max-w-4xl mx-auto'
            : 'w-[calc(100%-3rem)] max-w-[390px]'
        }`}
      >
        <div>
          {/* Encabezado */}
          <div className="flex items-start justify-between gap-3 pb-3 mb-4 border-b border-slate-800">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-[#24b47e] font-semibold">
                {poi.tipo}
              </span>
              <h2 className="text-xl font-bold leading-snug mt-0.5">{poi.nombre}</h2>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                title={isExpanded ? 'Contraer ficha' : 'Expandir ficha'}
                className="px-2.5 h-8 rounded-lg bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-200 text-xs font-medium cursor-pointer"
              >
                {isExpanded ? 'Contraer' : 'Expandir'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-lg bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-300 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Imagen del lugar */}
          {poi.foto_url && (
            <div
              onClick={() => setShowPhotoModal(true)}
              title="Haz clic para ampliar fotografía"
              className="group relative mb-4 rounded-xl overflow-hidden border border-slate-800 bg-slate-900 cursor-zoom-in"
            >
              <img
                src={poi.foto_url}
                alt={poi.nombre}
                className={`w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${
                  isExpanded ? 'h-72' : 'h-48'
                }`}
              />
              <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-700/70 text-[11px] text-slate-200">
                Ampliar foto
              </span>
            </div>
          )}

          {/* Métricas rápidas */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-center">
              <span className="block text-[10px] text-[#94A3B8]">Calificación</span>
              <span className="text-sm font-bold text-amber-400">
                ★ {poi.promedio_estrellas || 0}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-center">
              <span className="block text-[10px] text-[#94A3B8]">Votos</span>
              <span className="text-sm font-bold text-white">{poi.total_votos || 0}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-center">
              <span className="block text-[10px] text-[#94A3B8]">Aforo</span>
              <span className="text-sm font-bold text-[#24b47e]">{poi.aforo || 'Bajo'}</span>
            </div>
          </div>

          {/* Acciones rápidas de ficha: Exportar CSV y Reportar incidencia */}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700/80 text-xs font-medium text-slate-200 cursor-pointer transition-colors"
            >
              Exportar CSV
            </button>
            <button
              type="button"
              onClick={() => {
                setShowReportForm((prev) => !prev);
                setReportError('');
              }}
              className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs font-medium text-amber-300 cursor-pointer transition-colors"
            >
              Reportar incidencia
            </button>
          </div>

          {/* Confirmación de reporte enviado */}
          {reportSuccess && (
            <div className="mb-3 p-2.5 rounded-xl bg-[#24b47e]/20 border border-[#24b47e]/50 text-xs text-[#24b47e] font-medium">
              {reportSuccess}
            </div>
          )}

          {/* Formulario desplegable de reporte ciudadano */}
          {showReportForm && (
            <form
              onSubmit={handleEnviarReporte}
              className="mb-4 p-3.5 rounded-xl bg-slate-900/95 border border-slate-700/80 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">
                  Reportar incidencia en este punto
                </span>
                <button
                  type="button"
                  onClick={() => setShowReportForm(false)}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {reportError && (
                <div className="p-2 rounded-lg bg-red-500/20 border border-red-500/50 text-xs text-red-300">
                  {reportError}
                </div>
              )}

              <div>
                <label className="block text-[11px] text-[#94A3B8] mb-1">Motivo</label>
                <select
                  value={reportMotivo}
                  onChange={(e) => setReportMotivo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-[#24b47e]"
                >
                  <option value="Ubicación imprecisa">Ubicación imprecisa</option>
                  <option value="Lugar cerrado">Lugar cerrado</option>
                  <option value="Información incorrecta">Información incorrecta</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[#94A3B8] mb-1">
                  Descripción del problema
                </label>
                <textarea
                  rows={2}
                  value={reportDescripcion}
                  onChange={(e) => setReportDescripcion(e.target.value)}
                  placeholder="Describe brevemente el detalle detectado..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-[#24b47e]"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowReportForm(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-[11px] text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-[#24b47e] text-[11px] font-bold text-slate-950 hover:opacity-90 cursor-pointer"
                >
                  Enviar reporte
                </button>
              </div>
            </form>
          )}

          <p className="text-xs text-[#94A3B8] mb-3">
            Publicado por <strong className="text-slate-200">{poi.autor_nombre || 'Comunidad Layra'}</strong>
          </p>

          {poi.descripcion && (
            <p className="text-sm text-slate-300 mb-4 leading-relaxed bg-slate-900/50 p-3 rounded-xl border border-slate-800/80">
              {poi.descripcion}
            </p>
          )}

          {poi.etiquetas?.length > 0 && (
            <div className="mb-4">
              <span className="block text-xs text-[#94A3B8] mb-1.5">Características</span>
              <div className="flex flex-wrap gap-1.5">
                {poi.etiquetas.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-full bg-slate-800/90 border border-slate-700/60 text-xs text-slate-200"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* SECCIÓN SEGÚN ROL */}
          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 mb-3">
            {esCiudadano ? (
              <>
                <p className="text-xs font-semibold text-slate-200 mb-2">
                  Tu calificación (1 a 5 estrellas):
                </p>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((num) => {
                    const activa = (hoverStar || selectedStar) >= num;
                    return (
                      <button
                        key={num}
                        type="button"
                        disabled={busy}
                        onMouseEnter={() => setHoverStar(num)}
                        onMouseLeave={() => setHoverStar(0)}
                        onClick={() => handleCalificar(num)}
                        className={`text-2xl transition-transform hover:scale-115 cursor-pointer ${
                          activa ? 'text-amber-400' : 'text-slate-600'
                        }`}
                      >
                        ★
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Vista de <strong>Negocio</strong>: la votación y edición pertenecen a los ciudadanos, pero puedes vincular este punto a tu perfil para monitorearlo.
                </p>

                {esMiNegocio ? (
                  <div className="p-2.5 rounded-lg bg-[#24b47e]/15 border border-[#24b47e]/50 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#24b47e]">
                      ✓ Vinculado a tu negocio
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleDesvincular}
                      className="text-[11px] text-slate-300 underline hover:text-white cursor-pointer"
                    >
                      Desvincular
                    </button>
                  </div>
                ) : reclamadoPorOtro ? (
                  <div className="p-2.5 rounded-lg bg-slate-800 text-xs text-slate-400">
                    Este establecimiento ya está vinculado a otra cuenta de negocio.
                  </div>
                ) : esLocalDemo ? (
                  <div className="p-2.5 rounded-lg bg-slate-800 text-xs text-slate-400">
                    Pin de respaldo local (crea un pin ciudadano en el mapa para probar la vinculación).
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleReclamar}
                    className="w-full py-2.5 px-3 rounded-xl bg-[#24b47e] hover:opacity-90 disabled:opacity-50 text-slate-950 font-bold text-xs transition-all cursor-pointer"
                  >
                    {busy ? 'Verificando...' : 'Reclamar como mi negocio (Demo)'}
                  </button>
                )}
              </div>
            )}

            {feedback && <p className="text-xs text-[#24b47e] mt-2">{feedback}</p>}
          </div>

          {error && (
            <div className="mb-3 p-2.5 rounded-xl bg-red-500/20 border border-red-500/50 text-xs text-red-300">
              {error}
            </div>
          )}
        </div>

        <div className="pt-3 mt-3 border-t border-slate-800 flex items-center justify-between">
          {esMio ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleEliminar}
              className="px-3.5 py-2 rounded-xl bg-red-500/15 border border-red-500/40 text-xs font-semibold text-red-300 hover:bg-red-500/25 cursor-pointer"
            >
              Eliminar mi pin
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-white hover:bg-slate-700 cursor-pointer"
          >
            Cerrar ficha
          </button>
        </div>
      </aside>

      {/* Visor modal de fotografía (hasta 800x600 px) */}
      {showPhotoModal && poi.foto_url && (
        <div
          onClick={() => setShowPhotoModal(false)}
          className="fixed inset-0 z-[1300] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[800px] max-h-[600px] rounded-2xl bg-[#0E161E] border border-slate-700 p-3 shadow-2xl flex flex-col"
          >
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
              <span className="text-xs font-semibold text-slate-200 truncate pr-4">
                {poi.nombre} — Evidencia fotográfica
              </span>
              <button
                type="button"
                onClick={() => setShowPhotoModal(false)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                ✕ Cerrar
              </button>
            </div>
            <div className="flex-1 overflow-hidden flex items-center justify-center bg-slate-950 rounded-xl">
              <img
                src={poi.foto_url}
                alt={poi.nombre}
                className="max-w-full max-h-[520px] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}