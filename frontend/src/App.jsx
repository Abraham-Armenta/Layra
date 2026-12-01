import React, { useState, useEffect, useMemo } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MapView from './components/MapView';
import SearchBar from './components/SearchBar';
import FilterPanel from './components/FilterPanel';
import AuthPage from './components/AuthPage';
import SugerenciasButton from './components/SugerenciasButton';
import { CreatePoiDrawer, PoiDetailDrawer } from './components/PoiModals';
import BusinessDrawer from './components/BusinessDrawer';
import { obtenerTodosLosPines } from './services/poiService';
import { cerrarSesion, obtenerUsuarioActual } from './services/authService';

const CENTRO_ENSENADA = { lat: 31.8667, lng: -116.5964 };

function LayraMapView({ user, onLogout }) {
  const [pois, setPois] = useState([]);
  const [loadingPois, setLoadingPois] = useState(true);
  const [isOffline, setIsOffline] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [filtrosActivos, setFiltrosActivos] = useState([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedPoi, setSelectedPoi] = useState(null);

  const [isAddingMode, setIsAddingMode] = useState(false);
  const [draftCoords, setDraftCoords] = useState(null);
  const [isBusinessDrawerOpen, setIsBusinessDrawerOpen] = useState(false);
  const [refreshSugerenciasKey, setRefreshSugerenciasKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function fetchPines() {
      setLoadingPois(true);
      const { data, offline } = await obtenerTodosLosPines(user?.id || null);
      if (isMounted) {
        setPois(data);
        setIsOffline(offline);
        setLoadingPois(false);
      }
    }

    fetchPines();
    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    if (value.trim().length > 0) {
      setIsDrawerOpen(true);
    } else if (filtrosActivos.length === 0) {
      setIsDrawerOpen(false);
    }
  };

  const filteredPois = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const chipsEfectivos = filtrosActivos.filter((c) => c !== 'Sin límite');

    return pois.filter((poi) => {
      const coincideTexto =
        query.length === 0 ||
        poi.nombre?.toLowerCase().includes(query) ||
        poi.tipo?.toLowerCase().includes(query);

      const etiquetasPoi = poi.etiquetas || [];
      const coincideChips =
        chipsEfectivos.length === 0 ||
        chipsEfectivos.every((chip) => etiquetasPoi.includes(chip));

      return coincideTexto && coincideChips;
    });
  }, [pois, searchQuery, filtrosActivos]);

  const rolUsuario = (user?.rol || 'ciudadano').toLowerCase().trim();
  const esCiudadano = rolUsuario === 'ciudadano';
  const esNegocio = rolUsuario === 'negocio';

  const coordsActuales = useMemo(() => {
    if (selectedPoi?.lat != null && selectedPoi?.lng != null) {
      return { lat: selectedPoi.lat, lng: selectedPoi.lng };
    }
    return CENTRO_ENSENADA;
  }, [selectedPoi]);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#0E161E]">
      {/* MAPA FULLSCREEN */}
      <MapView
        pois={filteredPois}
        selectedPoi={selectedPoi}
        onSelectPoi={(poi) => {
          setDraftCoords(null);
          setIsAddingMode(false);
          setIsBusinessDrawerOpen(false);
          setSelectedPoi(poi);
        }}
        draftCoords={draftCoords}
        isAddingMode={isAddingMode}
        onMapClick={(coords) => {
          if (!esCiudadano) return;
          if (isAddingMode || draftCoords) {
            setSelectedPoi(null);
            setDraftCoords(coords);
            setIsAddingMode(false);
          }
        }}
      />

      {/* BARRA SUPERIOR FLOTANTE */}
      <div className="fixed top-6 inset-x-6 z-[1100] pointer-events-none flex items-start justify-between gap-4">
        <div className="pointer-events-auto flex flex-wrap items-center gap-3.5">
          <SearchBar
            searchQuery={searchQuery}
            setSearchQuery={handleSearchChange}
            renderMode="searchOnly"
          />

          <FilterPanel
            pois={filteredPois}
            searchQuery={searchQuery}
            filtrosActivos={filtrosActivos}
            setFiltrosActivos={setFiltrosActivos}
            onClearSearch={() => setSearchQuery('')}
            onSelectPoi={(poi) => {
              setDraftCoords(null);
              setIsBusinessDrawerOpen(false);
              setSelectedPoi(poi);
              setIsDrawerOpen(false);
            }}
            isOpen={isDrawerOpen}
            setIsOpen={setIsDrawerOpen}
          />

          {/* Botón Agregar Pin (Exclusivo para Ciudadano) */}
          {esCiudadano && (
            <button
              type="button"
              onClick={() => {
                setSelectedPoi(null);
                if (isAddingMode || draftCoords) {
                  setIsAddingMode(false);
                  setDraftCoords(null);
                } else {
                  setIsAddingMode(true);
                }
              }}
              className={`px-4 py-3 rounded-2xl border text-sm font-medium shadow-lg transition-all cursor-pointer flex items-center gap-2 ${
                isAddingMode || draftCoords
                  ? 'bg-[#24b47e] border-[#24b47e] text-slate-950 font-semibold'
                  : 'bg-[#0E161E] border-slate-700/60 text-white hover:border-[#24b47e]'
              }`}
            >
              <span>{isAddingMode || draftCoords ? '✕ Cancelar pin' : '+ Nuevo Pin'}</span>
            </button>
          )}

          {/* Botón Sugerencias ABC (se desbloquea a los 10 votos/likes) */}
          {esCiudadano && (
            <SugerenciasButton
              key={refreshSugerenciasKey}
              user={user}
              coords={coordsActuales}
              onSelectSugerencias={(listaSugerencias) => {
                if (listaSugerencias.length > 0) {
                  setDraftCoords(null);
                  setIsAddingMode(false);
                  setIsBusinessDrawerOpen(false);
                  setSelectedPoi(listaSugerencias[0]);
                }
              }}
            />
          )}

          {/* Botón Panel de Negocio (Exclusivo para Dueño de Negocio) */}
          {esNegocio && (
            <button
              type="button"
              onClick={() => {
                setSelectedPoi(null);
                setIsBusinessDrawerOpen((prev) => !prev);
              }}
              className={`px-4 py-3 rounded-2xl border text-sm font-medium shadow-lg transition-all cursor-pointer flex items-center gap-2 ${
                isBusinessDrawerOpen
                  ? 'bg-[#24b47e] border-[#24b47e] text-slate-950 font-semibold'
                  : 'bg-[#0E161E] border-slate-700/60 text-white hover:border-[#24b47e]'
              }`}
            >
              <span>{isBusinessDrawerOpen ? '✕ Cerrar panel' : 'Mi Negocio'}</span>
            </button>
          )}

          {isAddingMode && (
            <span className="px-3.5 py-2 rounded-xl bg-[#0E161E]/95 border border-[#24b47e]/60 text-xs text-[#24b47e] shadow-lg">
              Haz clic en el mapa de Ensenada para ubicar el lugar
            </span>
          )}

          {loadingPois && (
            <span className="px-3.5 py-2 rounded-xl bg-[#0E161E] border border-slate-700/60 text-xs text-[#94A3B8] shadow-lg">
              Sincronizando pines...
            </span>
          )}
          {!loadingPois && isOffline && (
            <span className="px-3.5 py-2 rounded-xl bg-[#0E161E] border border-amber-500/40 text-xs text-amber-400 shadow-lg">
              Modo local (sin conexión a nube)
            </span>
          )}
        </div>

        <div className="pointer-events-auto">
          <SearchBar
            user={user}
            onLogout={onLogout}
            renderMode="avatarOnly"
          />
        </div>
      </div>

      {/* PANEL LATERAL DERECHO: CREAR PIN */}
      <CreatePoiDrawer
        coords={draftCoords}
        user={user}
        onClose={() => {
          setDraftCoords(null);
          setIsAddingMode(false);
        }}
        onCreated={(nuevoPin) => {
          setPois((prev) => [nuevoPin, ...prev]);
          setDraftCoords(null);
          setIsAddingMode(false);
          setSelectedPoi(nuevoPin);
        }}
      />

      {/* PANEL LATERAL DERECHO: DETALLE Y CALIFICACIÓN */}
      <PoiDetailDrawer
        poi={selectedPoi}
        user={user}
        onClose={() => setSelectedPoi(null)}
        onDeleted={(deletedId) => {
          setPois((prev) => prev.filter((p) => p.id !== deletedId));
          setSelectedPoi(null);
        }}
        onRated={(poiId, promedio, total) => {
          setPois((prev) =>
            prev.map((p) =>
              p.id === poiId
                ? { ...p, promedio_estrellas: promedio, total_votos: total }
                : p
            )
          );
          setSelectedPoi((prev) =>
            prev && prev.id === poiId
              ? { ...prev, promedio_estrellas: promedio, total_votos: total }
              : prev
          );
          setRefreshSugerenciasKey((k) => k + 1);
        }}
        onClaimUpdated={(poiId, nuevoNegocioId) => {
          setPois((prev) =>
            prev.map((p) =>
              p.id === poiId ? { ...p, negocio_id: nuevoNegocioId } : p
            )
          );
          setSelectedPoi((prev) =>
            prev && prev.id === poiId
              ? { ...prev, negocio_id: nuevoNegocioId }
              : prev
          );
        }}
      />

      {/* PANEL LATERAL DERECHO: INTELIGENCIA COMERCIAL (NEGOCIO) */}
      <BusinessDrawer
        isOpen={isBusinessDrawerOpen}
        user={user}
        onClose={() => setIsBusinessDrawerOpen(false)}
        onSelectPoi={(poi) => {
          setIsBusinessDrawerOpen(false);
          setSelectedPoi(poi);
        }}
      />
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('layra_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  useEffect(() => {
    obtenerUsuarioActual().then((savedUser) => {
      if (savedUser?.id) {
        setUser(savedUser);
      }
    });
  }, []);

  const handleLoginSuccess = (userData) => {
    localStorage.setItem('layra_user', JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = async () => {
    await cerrarSesion();
    localStorage.removeItem('layra_user');
    setUser(null);
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            user ? (
              <Navigate to="/layra" replace />
            ) : (
              <AuthPage onLoginSuccess={handleLoginSuccess} />
            )
          }
        />
        <Route
          path="/layra"
          element={
            user ? (
              <LayraMapView user={user} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="*"
          element={<Navigate to={user ? '/layra' : '/login'} replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}