import { useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';

function Fit({ markers }) {
  const map = useMap();
  useEffect(() => {
    if (markers.length) map.fitBounds(markers.map((m) => [m.lat, m.lng]), { padding: [40, 40], maxZoom: 11 });
  }, [markers, map]);
  return null;
}

/** markers: [{ id, lat, lng, color, title, subtitle }]. Uses OpenStreetMap tiles. Locations are approximate by design. */
export default function MapView({ markers = [], height = 420 }) {
  const valid = markers.filter((m) => Number.isFinite(m.lat) && Number.isFinite(m.lng));
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-card" style={{ height }}>
      <MapContainer center={[20.59, 78.96]} zoom={5} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Fit markers={valid} />
        {valid.map((m) => (
          <CircleMarker key={m.id} center={[m.lat, m.lng]} radius={m.radius || 9} pathOptions={{ color: m.color || '#C91F32', fillColor: m.color || '#C91F32', fillOpacity: 0.6 }}>
            <Popup><strong>{m.title}</strong><br />{m.subtitle}</Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
