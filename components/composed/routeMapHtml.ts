import type { LatLng } from '@/core/route/types';

export interface RouteMapProps {
  route: LatLng[] | null;
  origin: LatLng | null;
  destination: LatLng | null;
  user: (LatLng & { accuracy: number }) | null;
  dark: boolean;
  /** route line colour (the app's primary accent) */
  color: string;
}

/**
 * Self-contained Leaflet page (OpenStreetMap tiles — no Google, no key). The live user dot is
 * updated by calling `window.updateUser(lat, lng, accuracy)` so the map never reloads.
 */
export function routeMapHtml({
  route,
  origin,
  destination,
  dark,
  color,
}: Omit<RouteMapProps, 'user'>): string {
  const data = JSON.stringify({ route, origin, destination, color });
  return `<!doctype html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css">
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
<style>
  html,body,#map{margin:0;height:100%;background:${dark ? '#0d0f12' : '#faf8f4'}}
  ${dark ? '.leaflet-tile-pane{filter:invert(1) hue-rotate(180deg) brightness(.85) contrast(.9) saturate(.6)}' : ''}
  .leaflet-control-attribution{font-size:9px;background:rgba(0,0,0,.35)!important;color:#ddd}
  .leaflet-control-attribution a{color:#eee}
</style></head><body><div id="map"></div><script>
  var d = ${data};
  var map = L.map('map', { zoomControl: false }).setView([19.07, 72.87], 13);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
  var bounds = L.latLngBounds([]);
  if (d.route && d.route.length) {
    var pts = d.route.map(function (p) { return [p.lat, p.lng]; });
    L.polyline(pts, { color: '#000', weight: 9, opacity: .25 }).addTo(map);
    L.polyline(pts, { color: d.color, weight: 6, opacity: .95 }).addTo(map);
    pts.forEach(function (p) { bounds.extend(p); });
  }
  if (d.origin) { L.circleMarker([d.origin.lat, d.origin.lng], { radius: 5, color: '#fff', weight: 2, fillColor: '#64748b', fillOpacity: 1 }).addTo(map); bounds.extend([d.origin.lat, d.origin.lng]); }
  if (d.destination) { L.circleMarker([d.destination.lat, d.destination.lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#ef4444', fillOpacity: 1 }).addTo(map); bounds.extend([d.destination.lat, d.destination.lng]); }
  if (bounds.isValid()) map.fitBounds(bounds, { padding: [36, 36], maxZoom: 18 });
  var userDot = null, userAcc = null;
  window.updateUser = function (lat, lng, acc) {
    if (!userDot) {
      userAcc = L.circle([lat, lng], { radius: acc, color: '#3b82f6', weight: 1, fillOpacity: .12 }).addTo(map);
      userDot = L.circleMarker([lat, lng], { radius: 7, color: '#fff', weight: 3, fillColor: '#3b82f6', fillOpacity: 1 }).addTo(map);
      if (!bounds.isValid()) map.setView([lat, lng], 17);
    } else { userDot.setLatLng([lat, lng]); userAcc.setLatLng([lat, lng]).setRadius(acc); }
  };
  if (window.__pendingUser) window.updateUser.apply(null, window.__pendingUser);
</script></body></html>`;
}

export function updateUserScript(user: RouteMapProps['user']): string {
  if (!user) return 'true;';
  const args = `[${user.lat},${user.lng},${Math.max(3, user.accuracy)}]`;
  return `(window.updateUser ? window.updateUser.apply(null, ${args}) : (window.__pendingUser = ${args})); true;`;
}
