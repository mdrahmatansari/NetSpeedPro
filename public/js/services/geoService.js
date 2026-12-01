// Real-time IP, ISP, and Geo-Location detection service

export function formatNetworkCompanyName(isp = '', org = '', domain = '', asn = '') {
  const combined = `${isp} ${org} ${domain} ${asn}`.toLowerCase();

  if (combined.includes('jio') || combined.includes('reliance')) return 'Jio';
  if (combined.includes('airtel') || combined.includes('bharti')) return 'Airtel';
  if (combined.includes('bsnl') || combined.includes('bharat sanchar') || combined.includes('as9829')) return 'BSNL';
  if (combined.includes('vodafone') || combined.includes('idea') || combined.includes('vi ') || combined.includes('as55836')) return 'Vi';
  if (combined.includes('act ') || combined.includes('beam telecom') || combined.includes('actcorp')) return 'ACT Fibernet';
  if (combined.includes('tata') || combined.includes('vsnl')) return 'Tata Play Fiber';
  if (combined.includes('hathway')) return 'Hathway';
  if (combined.includes('gtpl')) return 'GTPL';
  if (combined.includes('excitel')) return 'Excitel';
  if (combined.includes('railwire') || combined.includes('railtel')) return 'RailWire';

  const clean = (org || isp || 'Broadband').trim();
  return clean.length > 24 ? clean.slice(0, 22) + '...' : (clean || 'Broadband');
}

export const geoService = {
  async getRealLocation() {
    // 1. Try ipwho.is
    try {
      const res = await fetch('https://ipwho.is/', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && data.success !== false && data.ip) {
          const rawIsp = data.connection?.isp || data.connection?.org || 'Broadband ISP';
          const rawOrg = data.connection?.org || '';
          const rawAsn = data.connection?.asn ? `AS${data.connection.asn}` : 'AS-AUTO';
          const companyName = formatNetworkCompanyName(rawIsp, rawOrg, data.connection?.domain || '', rawAsn);

          return {
            ip: data.ip,
            version: data.type || (data.ip.includes(':') ? 'IPv6' : 'IPv4'),
            isp: companyName,
            rawIsp,
            organization: rawOrg || companyName,
            companyName,
            asn: rawAsn,
            city: data.city || 'Local Area',
            region: data.region || '',
            country: data.country || 'India',
            countryCode: data.country_code || 'IN',
            latitude: data.latitude || null,
            longitude: data.longitude || null,
            timezone: data.timezone?.id || Intl.DateTimeFormat().resolvedOptions().timeZone,
            postal: data.postal || '',
            source: 'ipwhois'
          };
        }
      }
    } catch {}

    // 2. Try freeipapi.com
    try {
      const res = await fetch('https://freeipapi.com/api/json', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && data.ipAddress) {
          const rawOrg = data.asnOrganization || '';
          const rawAsn = data.asn ? `AS${data.asn}` : 'AS-AUTO';
          const companyName = formatNetworkCompanyName(rawOrg, rawOrg, '', rawAsn);
          return {
            ip: data.ipAddress,
            version: data.ipVersion ? `IPv${data.ipVersion}` : (data.ipAddress.includes(':') ? 'IPv6' : 'IPv4'),
            isp: companyName,
            organization: rawOrg || companyName,
            companyName,
            asn: rawAsn,
            city: data.cityName || 'Local Area',
            region: data.regionName || '',
            country: data.countryName || 'India',
            countryCode: data.countryCode || 'IN',
            latitude: data.latitude || null,
            longitude: data.longitude || null,
            timezone: (data.timeZones && data.timeZones[0]) || Intl.DateTimeFormat().resolvedOptions().timeZone,
            postal: data.zipCode || '',
            source: 'freeipapi'
          };
        }
      }
    } catch {}

    // 3. Try local backend endpoint
    try {
      const res = await fetch('/api/speedtest/ip-info', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && data.ip) {
          const companyName = formatNetworkCompanyName(data.isp, data.organization, '', data.asn);
          return { ...data, isp: companyName, companyName };
        }
      }
    } catch {}

    return {
      ip: '127.0.0.1',
      version: 'IPv4',
      isp: 'Local Network',
      organization: 'Broadband / Fiber',
      companyName: 'Local Network',
      asn: 'AS-LOCAL',
      city: 'Mumbai',
      region: 'Maharashtra',
      country: 'India',
      countryCode: 'IN',
      latitude: 19.076,
      longitude: 72.8777,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      source: 'default'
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
                countryCode: (addr.country_code || currentInfo.countryCode || 'in').toUpperCase(),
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
