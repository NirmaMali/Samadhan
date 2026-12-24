import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useTranslation } from 'react-i18next';
import { HeatLayer as LeafletHeatLayer } from 'leaflet.heat';

const HeatLayer = ({ points }) => {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return undefined;
    const layer = new LeafletHeatLayer(points.map(p => [p.lat, p.lng, p.weight]), { radius: 28, blur: 18, maxZoom: 18 });
    layer.addTo(map);
    return () => map.removeLayer(layer);
  }, [map, points]);
  return null;
};

const HeatMap = ({ points = [], loading = false, category, status, onCategoryChange, onStatusChange }) => {
  const { t } = useTranslation();
  const [markers, setMarkers] = useState(true);
  const safePoints = useMemo(() => points.filter(p => Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng))), [points]);

  const Bounds = () => {
    const innerMap = useMap();
    useEffect(() => {
      if (safePoints.length) {
        innerMap.fitBounds(safePoints.map(p => [p.lat, p.lng]), { padding: [24, 24], maxZoom: 13 });
      } else {
        innerMap.setView([15.3173, 75.7139], 7);
      }
    }, [innerMap]);
    return null;
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: 'wrap', fontFamily: "'DM Sans', sans-serif", fontSize: '13px' }}>
        <select value={category || ''} onChange={e => onCategoryChange(e.target.value)} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #E5E7EB' }}>
          <option value="">{t('stats.allCategories')}</option>{['water','roads','electricity','sanitation','parks','other'].map(v => <option key={v} value={v}>{t('category.' + v)}</option>)}
        </select>
        <select value={status || ''} onChange={e => onStatusChange(e.target.value)} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #E5E7EB' }}>
          <option value="">{t('stats.allStatuses')}</option>{['open','in-progress','resolved','closed'].map(v => <option key={v} value={v}>{t('status.' + v)}</option>)}
        </select>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><input type="checkbox" checked={markers} onChange={e => setMarkers(e.target.checked)} /> {t('stats.markers')}</label>
        <span style={{ marginLeft: 'auto', color: '#6B7280' }}>{t('stats.severity')} · <b style={{ color: '#059669' }}>{t('severity.low')}</b> → <b style={{ color: '#DC2626' }}>{t('severity.critical')}</b></span>
      </div>
      {loading ? <div style={{ height: '360px', display: 'grid', placeItems: 'center', background: '#F9FAFB', borderRadius: '12px' }}>{t('stats.mapLoading')}</div> : (
        <div style={{ height: '360px', borderRadius: '12px', overflow: 'hidden', border: '1px solid #E5E7EB' }}>
          <MapContainer center={[15.3173, 75.7139]} zoom={7} style={{ height: '100%', width: '100%' }}>
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <Bounds />
            <HeatLayer points={safePoints} />
            {markers && safePoints.map((p, i) => (
              <CircleMarker key={`${p.lat}-${p.lng}-${i}`} center={[p.lat, p.lng]} radius={6} pathOptions={{ color: '#FF6B1A', fillColor: '#FF6B1A', fillOpacity: 0.65 }}>
                <Popup>{t('category.' + p.category)} — {t('status.' + p.status)}<br />{t('stats.severity')} · {t('severity.' + (p.severity || 'medium'))}</Popup>
              </CircleMarker>
            ))}
          </MapContainer>
          {safePoints.length === 0 && <div style={{ position: 'relative', marginTop: '-58px', zIndex: 500, textAlign: 'center', pointerEvents: 'none' }}><span style={{ background: '#fff', borderRadius: '8px', padding: '8px 12px', boxShadow: '0 2px 8px rgba(0,0,0,.12)' }}>{t('stats.mapEmpty')}</span></div>}
        </div>
      )}
    </div>
  );
};

export default HeatMap;
