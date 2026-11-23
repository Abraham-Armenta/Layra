import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import pinVerde from '../img/pin-verde.png';
import pinRojo from '../img/pin-rojo.png';

export default function MapView({
  pois,
  selectedPoi,
  onSelectPoi,
  onMapClick,
  draftCoords,
  isAddingMode,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const draftMarkerRef = useRef(null);
  const onMapClickRef = useRef(onMapClick);

  useEffect(() => {
    onMapClickRef.current = onMapClick;
  }, [onMapClick]);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = L.map(mapContainerRef.current, {
        zoomControl: false,
      }).setView([31.8667, -116.61], 13);

      L.control.zoom({ position: 'bottomleft' }).addTo(mapInstanceRef.current);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(mapInstanceRef.current);

      markersLayerRef.current = L.layerGroup().addTo(mapInstanceRef.current);

      mapInstanceRef.current.on('click', (e) => {
        if (onMapClickRef.current) {
          onMapClickRef.current({
            lat: Number(e.latlng.lat.toFixed(6)),
            lng: Number(e.latlng.lng.toFixed(6)),
          });
        }
      });
    }

    const resizeObserver = new ResizeObserver(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    });

    resizeObserver.observe(mapContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Cambiar cursor cuando está activo el modo de colocar pin
  useEffect(() => {
    if (!mapContainerRef.current) return;
    mapContainerRef.current.style.cursor = isAddingMode ? 'crosshair' : '';
  }, [isAddingMode]);

  // Dibujar pines con íconos locales de src/img/ + Tooltip de 500ms
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;

    markersLayerRef.current.clearLayers();
    const timers = [];

    pois.forEach((poi) => {
      const esAlto = poi.aforo === 'Alto' || poi.popularidad === 'Alta';
      const iconUrl = esAlto ? pinRojo : pinVerde;

      const customIcon = L.icon({
        iconUrl,
        iconSize: [36, 44],      // [ancho, alto] en px: ajústalo si tu PNG es cuadrado (ej. [40, 40])
        iconAnchor: [18, 44],    // punta inferior central del pin que toca la coordenada
        tooltipAnchor: [0, -40], // posición del recuadro flotante al pasar el mouse
      });

      const marker = L.marker([poi.lat, poi.lng], { icon: customIcon }).addTo(
        markersLayerRef.current
      );

      const imgHtml = poi.foto_url
        ? `<img src="${poi.foto_url}" alt="${poi.nombre}" style="width:100%;height:78px;object-fit:cover;border-radius:8px;margin-bottom:6px;border:1px solid rgba(148,163,184,0.2);" />`
        : '';

      const tooltipHtml = `
        <div style="width:205px;font-family:system-ui,-apple-system,sans-serif;color:#F8FAFC;">
          ${imgHtml}
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.06em;color:#24b47e;font-weight:700;">
            ${poi.tipo || 'Punto de interés'}
          </div>
          <div style="font-size:13px;font-weight:700;line-height:1.25;margin:2px 0 5px 0;white-space:normal;">
            ${poi.nombre}
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;color:#94A3B8;border-top:1px solid rgba(51,65,85,0.7);padding-top:5px;">
            <span style="color:#FBBF24;font-weight:600;">★ ${poi.promedio_estrellas || 0} (${poi.total_votos || 0})</span>
            <span>Aforo: <strong style="color:#E2E8F0;">${poi.aforo || 'Bajo'}</strong></span>
          </div>
          <div style="font-size:10px;color:#64748B;margin-top:4px;">Clic para abrir ficha lateral →</div>
        </div>
      `;

      marker.bindTooltip(tooltipHtml, {
        direction: 'top',
        offset: [0, 0],
        opacity: 1,
        className: 'layra-pin-tooltip',
      });

      let hoverTimeout = null;

      marker.on('mouseover', () => {
        hoverTimeout = setTimeout(() => {
          marker.openTooltip();
        }, 500);
        timers.push(hoverTimeout);
      });

      marker.on('mouseout', () => {
        if (hoverTimeout) {
          clearTimeout(hoverTimeout);
          hoverTimeout = null;
        }
        marker.closeTooltip();
      });

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        if (hoverTimeout) clearTimeout(hoverTimeout);
        marker.closeTooltip();
        if (onSelectPoi) onSelectPoi(poi);
      });
    });

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [pois, onSelectPoi]);

  // Centrar mapa al seleccionar un lugar
  useEffect(() => {
    if (mapInstanceRef.current && selectedPoi?.lat && selectedPoi?.lng) {
      mapInstanceRef.current.flyTo([selectedPoi.lat, selectedPoi.lng], 15, {
        duration: 0.6,
      });
    }
  }, [selectedPoi]);

  // Pin temporal al elegir ubicación nueva
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    if (draftMarkerRef.current) {
      draftMarkerRef.current.remove();
      draftMarkerRef.current = null;
    }

    if (draftCoords) {
      const draftIcon = L.icon({
        iconUrl: pinVerde,
        iconSize: [36, 44],
        iconAnchor: [18, 44],
      });
      draftMarkerRef.current = L.marker([draftCoords.lat, draftCoords.lng], {
        icon: draftIcon,
        opacity: 0.75,
      }).addTo(mapInstanceRef.current);
    }
  }, [draftCoords]);

  return (
    <>
      <style>{`
        .layra-pin-tooltip {
          background: rgba(14, 22, 30, 0.96) !important;
          border: 1px solid rgba(36, 180, 126, 0.55) !important;
          border-radius: 14px !important;
          padding: 10px 12px !important;
          box-shadow: 0 12px 28px rgba(0, 0, 0, 0.55) !important;
          backdrop-filter: blur(8px);
        }
        .layra-pin-tooltip::before {
          border-top-color: rgba(36, 180, 126, 0.55) !important;
        }
      `}</style>
      <div
        ref={mapContainerRef}
        className="w-full h-full"
        style={{ width: '100%', height: '100%' }}
      />
    </>
  );
}