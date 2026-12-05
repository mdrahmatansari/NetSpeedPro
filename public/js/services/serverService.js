// Real Measurement Server Discovery (Cloudflare Edge + M-Lab NDT7 Locate + Local Node.js)

import { CLOUDFLARE_COLOS, formatColoName } from './geoService.js';

export const DEFAULT_SERVERS = [
  {
    id: 'cloudflare-edge',
    mode: 'cloudflare',
    name: 'Cloudflare Global Edge',
    city: 'Auto Nearest PoP',
    country: 'Global CDN',
    countryCode: 'US',
    sponsor: 'speed.cloudflare.com (Real Anycast Edge)',
    status: 'checking',
    pingMs: null,
    isDefault: true
  }
];

export function getDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export const serverService = {
  async discoverRealServers(ipInfo = null) {
    const servers = [];

    // 1. Real Cloudflare Edge PoP from /meta + live RTT probe
    let cfPing = null;
    let cfStatus = 'offline';
    const cfStart = performance.now();
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3000);
      const res = await fetch(`https://speed.cloudflare.com/__down?bytes=0&_t=${Date.now()}`, {
        cache: 'no-store',
        mode: 'cors',
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (res.ok) {
        cfPing = Math.max(1, Math.round(performance.now() - cfStart));
        cfStatus = 'online';
      }
    } catch {}

    const coloCode = ipInfo?.colo || null;
    const coloInfo = coloCode ? CLOUDFLARE_COLOS[coloCode] : null;
    servers.push({
      id: 'cloudflare-edge',
      mode: 'cloudflare',
      name: coloCode ? `Cloudflare Edge (${coloCode})` : 'Cloudflare Global Edge',
      city: coloInfo?.city || formatColoName(coloCode),
      country: coloInfo?.country || ipInfo?.country || 'Anycast Edge',
      countryCode: coloInfo?.countryCode || ipInfo?.countryCode || 'US',
      sponsor: `speed.cloudflare.com${ipInfo?.httpProtocol ? ` • ${ipInfo.httpProtocol}` : ''}`,
      status: cfStatus,
      pingMs: cfPing,
      isDefault: true
    });

    // 2. Real M-Lab NDT7 Nearest Research Node (via locate.measurementlab.net)
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3000);
      const res = await fetch('https://locate.measurementlab.net/v2/nearest/ndt/ndt7?client_name=netspeedpro', {
        cache: 'no-store',
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        const first = data?.results?.[0];
        if (first && first.machine) {
          servers.push({
            id: `mlab-${first.machine}`,
            mode: 'mlab',
            name: `M-Lab NDT7 (${first.location?.city || first.machine})`,
            city: first.location?.city || 'Research IXP',
            country: first.location?.country || 'Global',
            countryCode: first.location?.country || 'US',
            sponsor: first.machine,
            urls: first.urls || null,
            status: 'online',
            pingMs: null
          });
        }
      }
    } catch {}

    // 3. Local Express Backend Server (verified via actual download probe)
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 1500);
      const t0 = performance.now();
      const res = await fetch(`/api/speedtest/download?bytes=1024&_t=${Date.now()}`, {
        cache: 'no-store',
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (res.ok) {
        const localPing = Math.max(1, Math.round(performance.now() - t0));
        servers.push({
          id: 'local-express',
          mode: 'local',
          name: 'Local Server (Express API)',
          city: window.location.hostname || 'localhost',
          country: 'Local Network',
          countryCode: ipInfo?.countryCode || 'IN',
          sponsor: `${window.location.origin}/api/speedtest`,
          status: 'online',
          pingMs: localPing
        });
      }
    } catch {}

    return servers;
  }
};
