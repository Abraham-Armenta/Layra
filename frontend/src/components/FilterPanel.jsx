import React from 'react';

const GRUPOS_FILTROS = [
  {
    id: 'aforo',
    titulo: 'Aglomeración',
    opciones: ['Poco concurrido', 'Moderado', 'Sin límite'],
  },
  {
    id: 'distancia',
    titulo: 'Distancia',
    opciones: ['< 1 km', '3 km', 'Periferia'],
  },
  {
    id: 'seguridad',
    titulo: 'Seguridad y Confianza',
    opciones: ['Zona segura', 'Reseñas locales'],
  },
  {
    id: 'autenticidad',
    titulo: 'Autenticidad y Acceso',
    opciones: ['Fotos sin filtro', 'Con estacionamiento'],
  },
];

export default function FilterPanel({
  pois = [],
  searchQuery = '',
  filtrosActivos = [],
  setFiltrosActivos,
  onClearSearch,
  onSelectPoi,
  isOpen,
  setIsOpen,
}) {
  const isSearching = searchQuery.trim().length > 0;
  const hayFiltros = filtrosActivos.length > 0 || isSearching;

  const toggleFiltro = (opcion) => {
    setFiltrosActivos?.((prev) =>
      prev.includes(opcion)
        ? prev.filter((item) => item !== opcion)
        : [...prev, opcion]
    );
  };

  const limpiarTodo = () => {
    setFiltrosActivos?.([]);
    onClearSearch?.();
  };

  return (
    <>
      {/* Botón disparador: Filtrar Pines */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-4 bg-[#0E161E] hover:bg-[#15202B] border border-slate-700/60 rounded-2xl px-5 py-3.5 shadow-xl cursor-pointer group select-none"
      >
        <span className="text-base sm:text-lg font-medium tracking-wide text-[#CBD5E1] group-hover:text-[#F8FAFC]">
          Filtrar Pines
        </span>

        {filtrosActivos.length > 0 && (
          <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-[#24B47E] text-white">
            {filtrosActivos.length}
          </span>
        )}

        <span className="w-8 h-8 rounded-xl flex items-center justify-center bg-[#18232E] border border-slate-700/60 text-[#94A3B8] group-hover:text-[#24B47E] group-hover:border-[#24B47E]/50">
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 5l7 7-7 7"
            />
          </svg>
        </span>
      </button>

      {/* PANEL LATERAL ESTÁTICO */}
      {isOpen && (
        <div className="fixed inset-0 z-[1200] flex justify-end pointer-events-none">
          {/* Backdrop */}
          <div
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/45 pointer-events-auto"
          />

          {/* Panel lateral derecho */}
          <aside className="relative z-10 pointer-events-auto w-96 sm:w-[440px] h-full bg-[#0E161E] border-l border-slate-700/70 p-6 shadow-2xl flex flex-col justify-between overflow-y-auto">
            <div className="space-y-6">
              {/* Cabecera */}
              <div className="flex items-start justify-between border-b border-slate-800 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-[#24B47E]">
                    {isSearching ? 'Resultados de búsqueda' : 'Explorar Lugares'}
                  </h2>
                  <p className="text-sm text-[#94A3B8] mt-1 leading-relaxed">
                    {isSearching
                      ? `Mostrando coincidencias para "${searchQuery}"`
                      : 'Filtra espacios recreativos según aforo, cercanía y reseñas reales de la comunidad.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Cerrar panel de filtros"
                  className="w-9 h-9 rounded-xl bg-[#18232E] hover:bg-[#1F2D3B] border border-slate-700/60 text-[#94A3B8] hover:text-white flex items-center justify-center cursor-pointer shrink-0 ml-2"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              {/* Grupos de Filtros HCI (Chips) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                    Criterios de Búsqueda
                  </span>
                  {filtrosActivos.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFiltrosActivos?.([])}
                      className="text-xs font-medium text-[#24B47E] hover:underline cursor-pointer"
                    >
                      Limpiar filtros ({filtrosActivos.length})
                    </button>
                  )}
                </div>

                {GRUPOS_FILTROS.map((grupo) => (
                  <div key={grupo.id} className="space-y-2">
                    <p className="text-xs font-medium text-[#CBD5E1]">
                      {grupo.titulo}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {grupo.opciones.map((opcion) => {
                        const activo = filtrosActivos.includes(opcion);
                        return (
                          <button
                            key={opcion}
                            type="button"
                            onClick={() => toggleFiltro(opcion)}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${
                              activo
                                ? 'bg-[#24B47E] text-white border-[#24B47E]'
                                : 'bg-[#18232E] text-[#94A3B8] border-slate-700/60 hover:border-slate-500 hover:text-[#F8FAFC]'
                            }`}
                          >
                            {opcion}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Lista de POIs (ya filtrados desde App.jsx) */}
              <div className="pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                    Espacios Encontrados
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#24B47E]/15 text-[#24B47E] border border-[#24B47E]/30">
                    {pois.length} POIs
                  </span>
                </div>

                {pois.length === 0 ? (
                  <div className="bg-[#18232E]/60 border border-slate-800 rounded-xl p-6 text-center space-y-3">
                    <p className="text-sm text-[#94A3B8]">
                      No hay lugares que coincidan con los filtros seleccionados.
                    </p>
                    {hayFiltros && (
                      <button
                        type="button"
                        onClick={limpiarTodo}
                        className="px-4 py-2 rounded-xl bg-[#24B47E]/20 hover:bg-[#24B47E]/30 text-[#24B47E] text-xs font-semibold cursor-pointer"
                      >
                        Restablecer filtros
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pois.map((poi) => (
                      <div
                        key={poi.id}
                        onClick={() => onSelectPoi?.(poi)}
                        className="bg-[#18232E] hover:bg-[#1F2D3B] border border-slate-700/50 rounded-xl p-3.5 flex items-start justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="text-base font-semibold text-[#F8FAFC] truncate">
                              {poi.nombre}
                            </p>
                            {poi.esMio && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#24B47E]/20 text-[#24B47E] border border-[#24B47E]/40 shrink-0">
                                Tuyo
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#94A3B8] mt-0.5">
                            {poi.tipo}
                          </p>

                          {poi.etiquetas && poi.etiquetas.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {poi.etiquetas.slice(0, 3).map((tag) => (
                                <span
                                  key={tag}
                                  className="text-[10px] px-2 py-0.5 rounded-md bg-[#0E161E] text-[#CBD5E1] border border-slate-700/60"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <span
                          className={`w-3 h-3 rounded-full shrink-0 mt-1.5 ${
                            poi.aforo === 'Alto'
                              ? 'bg-[#F97316]'
                              : 'bg-[#24B47E]'
                          }`}
                          title={
                            poi.aforo === 'Alto'
                              ? 'Concurrido'
                              : 'Aforo tranquilo'
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Botón inferior */}
            <div className="pt-4 border-t border-slate-800 mt-6">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-full py-3 rounded-xl bg-[#18232E] hover:bg-[#1F2D3B] text-sm font-medium text-[#CBD5E1] cursor-pointer"
              >
                Cerrar panel
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}