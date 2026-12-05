// Real-Time IP, ISP, Edge PoP, and Browser Network Detection Service

export const CLOUDFLARE_COLOS = {
  BOM: { city: 'Mumbai', country: 'India', countryCode: 'IN' },
  DEL: { city: 'New Delhi', country: 'India', countryCode: 'IN' },
  BLR: { city: 'Bengaluru', country: 'India', countryCode: 'IN' },
  HYD: { city: 'Hyderabad', country: 'India', countryCode: 'IN' },
  MAA: { city: 'Chennai', country: 'India', countryCode: 'IN' },
  CCU: { city: 'Kolkata', country: 'India', countryCode: 'IN' },
  PNQ: { city: 'Pune', country: 'India', countryCode: 'IN' },
  AMD: { city: 'Ahmedabad', country: 'India', countryCode: 'IN' },
  PAT: { city: 'Patna', country: 'India', countryCode: 'IN' },
  CNN: { city: 'Kannur', country: 'India', countryCode: 'IN' },
  COK: { city: 'Kochi', country: 'India', countryCode: 'IN' },
  NAG: { city: 'Nagpur', country: 'India', countryCode: 'IN' },
  SIN: { city: 'Singapore', country: 'Singapore', countryCode: 'SG' },
  DXB: { city: 'Dubai', country: 'UAE', countryCode: 'AE' },
  NRT: { city: 'Tokyo', country: 'Japan', countryCode: 'JP' },
  KIX: { city: 'Osaka', country: 'Japan', countryCode: 'JP' },
  HKG: { city: 'Hong Kong', country: 'Hong Kong', countryCode: 'HK' },
  ICN: { city: 'Seoul', country: 'South Korea', countryCode: 'KR' },
  FRA: { city: 'Frankfurt', country: 'Germany', countryCode: 'DE' },
  LHR: { city: 'London', country: 'United Kingdom', countryCode: 'GB' },
  AMS: { city: 'Amsterdam', country: 'Netherlands', countryCode: 'NL' },
  CDG: { city: 'Paris', country: 'France', countryCode: 'FR' },
  JFK: { city: 'New York', country: 'United States', countryCode: 'US' },
  EWR: { city: 'Newark', country: 'United States', countryCode: 'US' },
  IAD: { city: 'Ashburn', country: 'United States', countryCode: 'US' },
  ORD: { city: 'Chicago', country: 'United States', countryCode: 'US' },
  SJC: { city: 'San Jose', country: 'United States', countryCode: 'US' },
  LAX: { city: 'Los Angeles', country: 'United States', countryCode: 'US' },
  SYD: { city: 'Sydney', country: 'Australia', countryCode: 'AU' },
  MEL: { city: 'Melbourne', country: 'Australia', countryCode: 'AU' },
  YYZ: { city: 'Toronto', country: 'Canada', countryCode: 'CA' }
};

export function formatColoName(coloCode) {
  if (!coloCode) return 'Cloudflare Edge';
  const upper = String(coloCode).toUpperCase();
  const info = CLOUDFLARE_COLOS[upper];
  return info ? `${info.city} (${upper})` : `Edge PoP (${upper})`;
}

export function getBrowserNetworkInfo() {
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!conn) return null;
  return {
    effectiveType: conn.effectiveType || null,
    downlink: typeof conn.downlink === 'number' ? conn.downlink : null,
    rtt: typeof conn.rtt === 'number' ? conn.rtt : null,
    saveData: typeof conn.saveData === 'boolean' ? conn.saveData : null
  };
}

async function fetchCloudflareTrace() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch('https://speed.cloudflare.com/cdn-cgi/trace', {
      cache: 'no-store',
      mode: 'cors',
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const text = await res.text();
    const trace = {};
    for (const line of text.split('\n')) {
      const idx = line.indexOf('=');
      if (idx > 0) {
        trace[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
      }
    }
    return trace.ip || trace.colo ? trace : null;
  } catch {
    return null;
  }
}

export const geoService = {
  async getRealLocation() {
    // Query Cloudflare cdn-cgi/trace (CORS-enabled edge PoP, protocol, IP) and ipwho.is in parallel
    const [traceResult, ipWhoResult] = await Promise.allSettled([
      fetchCloudflareTrace(),
      fetch('https://ipwho.is/', { cache: 'no-store' }).then(async (res) => {
        if (!res.ok) return null;
        const d = await res.json();
        return d && d.success !== false && d.ip ? d : null;
      }).catch(() => null)
    ]);

    const cfTrace = traceResult.status === 'fulfilled' ? traceResult.value : null;
    const coloUpper = cfTrace?.colo ? String(cfTrace.colo).toUpperCase() : null;
    const coloLoc = coloUpper ? CLOUDFLARE_COLOS[coloUpper] : null;
    const edgeFields = coloUpper ? {
      httpProtocol: cfTrace.http || null,
      tlsVersion: cfTrace.tls || null,
      colo: coloUpper,
      coloLabel: formatColoName(coloUpper),
      coloCity: coloLoc?.city || coloUpper,
      coloCountry: coloLoc?.country || ''
    } : {
      httpProtocol: cfTrace?.http || null,
      tlsVersion: cfTrace?.tls || null,
      colo: null
    };

    const ipWho = ipWhoResult.status === 'fulfilled' ? ipWhoResult.value : null;
    if (ipWho) {
      const ispName = ipWho.connection?.isp || ipWho.connection?.org || 'Unknown ISP';
      return {
        ip: ipWho.ip || cfTrace?.ip,
        version: ipWho.type || ((ipWho.ip || '').includes(':') ? 'IPv6' : 'IPv4'),
        isp: ispName,
        rawIsp: ispName,
        organization: ipWho.connection?.org || ispName,
        companyName: ispName,
        asn: ipWho.connection?.asn ? `AS${ipWho.connection.asn}` : '-',
        city: ipWho.city || '',
        region: ipWho.region || '',
        country: ipWho.country || '',
        countryCode: ipWho.country_code || cfTrace?.loc || '',
        postal: ipWho.postal || '',
        latitude: ipWho.latitude || null,
        longitude: ipWho.longitude || null,
        timezone: ipWho.timezone?.id || Intl.DateTimeFormat().resolvedOptions().timeZone,
        ...edgeFields,
        source: cfTrace ? 'ipwhois+cloudflare-trace' : 'ipwhois'
      };
    }

    // Fallback: freeipapi.com
    try {
      const res = await fetch('https://freeipapi.com/api/json', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && data.ipAddress) {
          const ispName = data.asnOrganization || 'Unknown ISP';
          return {
            ip: data.ipAddress,
            version: data.ipVersion ? `IPv${data.ipVersion}` : (data.ipAddress.includes(':') ? 'IPv6' : 'IPv4'),
            isp: ispName,
            organization: ispName,
            companyName: ispName,
            asn: data.asn ? `AS${data.asn}` : '-',
            city: data.cityName || '',
            region: data.regionName || '',
            country: data.countryName || '',
            countryCode: data.countryCode || cfTrace?.loc || '',
            postal: data.zipCode || '',
            latitude: data.latitude || null,
            longitude: data.longitude || null,
            timezone: (data.timeZones && data.timeZones[0]) || Intl.DateTimeFormat().resolvedOptions().timeZone,
            ...edgeFields,
            source: cfTrace ? 'freeipapi+cloudflare-trace' : 'freeipapi'
          };
        }
      }
    } catch {}

    // Fallback: local backend / Cloudflare Pages function
    try {
      const res = await fetch('/api/speedtest/ip-info', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && data.ip) {
          return {
            ...data,
            ...edgeFields,
            ip: data.ip || cfTrace?.ip || 'Unavailable',
            companyName: data.isp || data.organization || 'Local Network'
          };
        }
      }
    } catch {}

    if (cfTrace?.ip) {
      return {
        ip: cfTrace.ip,
        version: cfTrace.ip.includes(':') ? 'IPv6' : 'IPv4',
        isp: 'Detected via Cloudflare Edge',
        organization: '',
        companyName: 'Detected via Cloudflare Edge',
        asn: '-',
        city: '',
        region: '',
        country: cfTrace.loc || '',
        countryCode: cfTrace.loc || '',
        postal: '',
        latitude: null,
        longitude: null,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        ...edgeFields,
        source: 'cloudflare-trace'
      };
    }

    return {
      ip: 'Unavailable',
      version: 'Unknown',
      isp: 'Unavailable',
      organization: 'Offline / Blocked',
      companyName: 'Unavailable',
      asn: '-',
      city: '',
      region: '',
      country: '',
      countryCode: '',
      latitude: null,
      longitude: null,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      source: 'unavailable'
    };
  },

  async getPreciseGpsLocation(currentInfo = {}) {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(currentInfo);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          try {
            const res = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=12`,
              { headers: { Accept: 'application/json' } }
            );
            if (res.ok) {
              const geoData = await res.json();
              const addr = geoData.address || {};
              resolve({
                ...currentInfo,
                city: addr.city || addr.town || addr.village || addr.county || addr.state_district || currentInfo.city,
                region: addr.state || currentInfo.region,
                country: addr.country || currentInfo.country,
                countryCode: (addr.country_code || currentInfo.countryCode || '').toUpperCase(),
                latitude: lat,
                longitude: lon,
                isGpsPrecise: true
              });
              return;
            }
          } catch {}
          resolve({ ...currentInfo, latitude: lat, longitude: lon, isGpsPrecise: true });
        },
        () => resolve(currentInfo),
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
    });
  }
};
