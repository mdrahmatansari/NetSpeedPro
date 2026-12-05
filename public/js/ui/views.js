// Clean Colorful Bootstrap 5 view renderers (White Background)

import { storageService } from '../services/storage.js';
import { getBrowserNetworkInfo } from '../services/geoService.js';
import { FAQ_DATA, FAQ_CATEGORIES } from '../data/faqData.js';
import { GLOSSARY_TERMS, GLOSSARY_CATEGORIES } from '../data/glossaryData.js';
import { GUIDES_DATA, GUIDE_CATEGORIES } from '../data/guidesData.js';
import {
  SPEEDTEST_PLATFORMS,
  PUBLISHED_APP_REQUIREMENTS,
  BROADBAND_TECH_STANDARDS,
  METHODOLOGY_EXPLANATION_REAL
} from '../data/platformsComparisonData.js';
import { SEO_KEYWORD_GROUPS, SEO_LONG_TAIL_PHRASES, SEO_QUESTION_ANSWERS } from '../data/seoKeywordsData.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderFlagHtml(code, size = 'normal') {
  const iso = String(code || 'in').toLowerCase().replace(/[^a-z]/g, '');
  const dims = size === 'small' ? 'width="18" height="13"' : 'width="22" height="16"';
  return `<img src="https://flagcdn.com/w40/${iso}.png" alt="${escapeHtml(iso.toUpperCase())}" ${dims} class="country-flag-img me-1" loading="lazy">`;
}

export function getClientEnvironment(t) {
  const ua = navigator.userAgent;
  let browser = t.modernBrowser || 'Web Browser';
  let os = t.operatingSystem || 'Operating System';
  let device = t.desktopDevice || 'Desktop';

  if (ua.includes('Firefox')) browser = 'Mozilla Firefox';
  else if (ua.includes('Edg/')) browser = 'Microsoft Edge';
  else if (ua.includes('Chrome/')) browser = 'Google Chrome';
  else if (ua.includes('Safari/')) browser = 'Apple Safari';
  else if (ua.includes('Opera') || ua.includes('OPR')) browser = 'Opera';

  if (ua.includes('Win')) os = 'Windows';
  else if (ua.includes('Mac')) os = 'macOS';
  else if (ua.includes('Linux')) os = 'Linux';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

  if (/Mobile|Android|iP(hone|od)/i.test(ua)) device = t.smartphoneMobile || 'Mobile';
  else if (/Tablet|iPad/i.test(ua)) device = t.tabletDevice || 'Tablet';

  return { browser, os, device };
}

export function formatTransferDuration(megabytes, mbps) {
  if (!mbps || mbps <= 0) return 'N/A';
  const seconds = (megabytes * 8) / mbps;
  if (seconds < 60) return `${seconds.toFixed(1)} sec`;
  const mins = Math.floor(seconds / 60);
  const remSec = Math.round(seconds % 60);
  if (mins < 60) return `${mins}m ${remSec}s`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export function renderConnectionInfoGrid(ipInfo, t) {
  const env = getClientEnvironment(t);
  const netHint = getBrowserNetworkInfo();
  const locationParts = ipInfo ? [ipInfo.city, ipInfo.region, ipInfo.country].filter(Boolean) : [];
  const locationText = ipInfo
    ? (locationParts.length > 0 ? locationParts.join(', ') : 'Unavailable')
    : (t.detectingLocation || 'Detecting...');

  const items = [
    { label: t.ipAddress || 'IP Address', value: ipInfo?.ip || (t.detectingIp || 'Detecting...'), mono: true, box: 'metric-box-blue', icon: 'bi-globe2' },
    { label: t.isp || 'ISP / Provider', value: ipInfo?.isp || (t.broadbandIsp || 'Detecting...'), box: 'metric-box-green', icon: 'bi-wifi' },
    { label: t.location || 'Location', value: `${ipInfo?.countryCode ? renderFlagHtml(ipInfo.countryCode, 'small') : ''}${escapeHtml(locationText)}`, raw: true, box: 'metric-box-amber', icon: 'bi-geo-alt-fill' },
    { label: 'ASN & Protocol', value: `${ipInfo?.asn || '-'}${ipInfo?.httpProtocol ? ` • ${ipInfo.httpProtocol}` : ''}`, mono: true, box: 'metric-box-purple', icon: 'bi-diagram-3' },
    { label: netHint ? 'Browser Network API' : (t.timeZone || 'Time Zone'), value: netHint ? `${(netHint.effectiveType || 'auto').toUpperCase()}${netHint.downlink ? ` • ~${netHint.downlink} Mbps est.` : ''}` : (ipInfo?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone), box: 'metric-box-teal', icon: 'bi-broadcast' },
    { label: `${t.browser || 'Browser'} / ${t.os || 'OS'}`, value: `${env.browser} (${env.os})`, box: 'metric-box-rose', icon: 'bi-laptop' }
  ];

  return items.map(item => `
    <div class="col-sm-6">
      <div class="metric-box ${item.box}">
        <div class="metric-title d-flex align-items-center gap-1" style="font-size: 0.78rem; font-weight: 600;">
          <i class="bi ${item.icon}" aria-hidden="true"></i>
          <span>${escapeHtml(item.label)}</span>
        </div>
        <div class="fw-semibold text-dark text-truncate mt-1 ${item.mono ? 'font-monospace' : ''}" title="${escapeHtml(item.raw ? locationText : item.value)}">
          ${item.raw ? item.value : escapeHtml(item.value)}
        </div>
      </div>
    </div>
  `).join('');
}

export function renderResultDetailsGrid(results, unit, t) {
  const dlPeak = storageService.formatSpeed(results.downloadPeak || results.download, unit);
  const ulPeak = storageService.formatSpeed(results.uploadPeak || results.upload, unit);
  const dlBytes = storageService.formatBytes(results.totalBytesDownloaded || 0);
  const ulBytes = storageService.formatBytes(results.totalBytesUploaded || 0);
  const packetLoss = typeof results.packetLoss === 'number' ? `${results.packetLoss}%` : '0%';

  const cards = [
    { label: `${t.download || 'Download'} (${t.avg || 'Avg'} / ${t.peak || 'Peak'})`, val: `${storageService.formatSpeed(results.download, unit)} / ${dlPeak} ${unit}`, box: 'metric-box-blue' },
    { label: `${t.upload || 'Upload'} (${t.avg || 'Avg'} / ${t.peak || 'Peak'})`, val: `${storageService.formatSpeed(results.upload, unit)} / ${ulPeak} ${unit}`, box: 'metric-box-green' },
    { label: t.ping || 'Idle Ping (Min / Avg / Max)', val: `${results.minPing || 0} / ${results.ping || 0} / ${results.maxPing || 0} ms`, box: 'metric-box-purple' },
    { label: 'Loaded Ping (DL / UL)', val: `${results.downloadLoadedPing ?? results.ping ?? 0} ms / ${results.uploadLoadedPing ?? results.ping ?? 0} ms`, box: 'metric-box-amber' },
    { label: `${t.jitter || 'Jitter'} & Packet Loss`, val: `${results.jitter || 0} ms jitter • ${packetLoss} loss`, box: 'metric-box-amber' },
    { label: 'Bufferbloat (Loaded - Idle)', val: `+${results.bufferbloat || 0} ms (${results.bufferbloat <= 15 ? 'Low' : results.bufferbloat <= 45 ? 'Moderate' : 'High'})`, box: 'metric-box-teal' },
    { label: `${t.stability || 'Stability'} Rating`, val: `${results.stability || 0}% (${results.stabilityRating || 'Good'})`, box: 'metric-box-rose' },
    { label: 'Total Data Transferred', val: `DL ${dlBytes} • UL ${ulBytes}`, box: 'metric-box-blue' }
  ];

  return cards.map(c => `
    <div class="col-6 col-md-3">
      <div class="metric-box ${c.box}">
        <div class="small fw-semibold metric-title">${escapeHtml(c.label)}</div>
        <div class="fw-bold mt-1 font-monospace text-dark">${escapeHtml(c.val)}</div>
      </div>
    </div>
  `).join('');
}

export function renderResultsPage(results, unit, t, compareState = {}, history = []) {
  if (!results) {
    return `
      <div class="card border card-accent-blue text-center p-5">
        <h1 class="h4 fw-bold mb-2">${escapeHtml(t.resultsTitle || 'Speed Test Results')}</h1>
        <p class="text-secondary mb-4">${escapeHtml(t.noHistory || 'No speed test result found yet. Run a test to see your detailed report.')}</p>
        <div>
          <button type="button" class="btn btn-primary px-4 results-go-home-btn">
            <i class="bi bi-speedometer2 me-1" aria-hidden="true"></i>${escapeHtml(t.startTest || 'Start Speed Test')}
          </button>
        </div>
      </div>
    `;
  }

  let qualityTitle = t.averageTitle || 'Standard Connection';
  let qualityDesc = t.averageDesc || 'Suitable for everyday browsing and HD video.';
  let qualityBadge = t.standardConnection || 'Standard';
  let badgeCls = 'text-bg-warning';

  if (results.download >= 100 && results.ping <= 20) {
    qualityTitle = t.ultraFastTitle || 'Fast Fiber-Class Connection';
    qualityDesc = t.ultraFastDesc || 'Suitable for 4K streaming, video conferencing, and large downloads.';
    qualityBadge = t.tier1 || 'Fast';
    badgeCls = 'text-bg-primary';
  } else if (results.download >= 40 && results.ping <= 45) {
    qualityTitle = t.fastTitle || 'High-Speed Broadband';
    qualityDesc = t.fastDesc || 'Handles multiple HD/4K streams and online gaming smoothly.';
    qualityBadge = t.highSpeedBroadband || 'Good';
    badgeCls = 'text-bg-success';
  } else if (results.download < 15) {
    qualityTitle = t.slowTitle || 'Limited Bandwidth';
    qualityDesc = t.slowDesc || 'Suitable for basic web browsing and standard video.';
    qualityBadge = t.congestedSlow || 'Slow';
    badgeCls = 'text-bg-secondary';
  }

  const dlFormatted = storageService.formatSpeed(results.download, unit);
  const ulFormatted = storageService.formatSpeed(results.upload, unit);
  const hasSamples = (results.samples?.download?.length > 1) || (results.samples?.upload?.length > 1);

  return `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1"><i class="bi bi-check-circle-fill text-success me-2" aria-hidden="true"></i>${escapeHtml(t.resultsTitle || 'Speed Test Results')}</h1>
        <p class="small text-secondary mb-0">${escapeHtml(results.formattedDate || new Date().toLocaleString())} &bull; ${escapeHtml(results.server || 'Auto Server')}</p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <button type="button" class="btn btn-outline-secondary btn-sm results-go-home-btn">
          <i class="bi bi-arrow-left me-1" aria-hidden="true"></i>${escapeHtml(t.home || 'Back to Speed Test')}
        </button>
        <button type="button" class="btn btn-primary btn-sm" id="res-retest-btn">
          <i class="bi bi-arrow-clockwise me-1" aria-hidden="true"></i>${escapeHtml(t.testAgain || 'Test Again')}
        </button>
      </div>
    </div>

    <!-- Primary 4 Result Cards -->
    <div class="row g-3 mb-4">
      <div class="col-6 col-md-3">
        <div class="metric-box metric-box-blue p-3">
          <div class="small fw-semibold metric-title"><i class="bi bi-arrow-down-circle-fill me-1" aria-hidden="true"></i>${escapeHtml(t.download || 'Download')}</div>
          <div class="display-6 fw-bold font-monospace tabular-nums metric-val mt-1">${escapeHtml(dlFormatted)}</div>
          <div class="small text-secondary">${escapeHtml(unit)}</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="metric-box metric-box-green p-3">
          <div class="small fw-semibold metric-title"><i class="bi bi-arrow-up-circle-fill me-1" aria-hidden="true"></i>${escapeHtml(t.upload || 'Upload')}</div>
          <div class="display-6 fw-bold font-monospace tabular-nums metric-val mt-1">${escapeHtml(ulFormatted)}</div>
          <div class="small text-secondary">${escapeHtml(unit)}</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="metric-box metric-box-purple p-3">
          <div class="small fw-semibold metric-title"><i class="bi bi-stopwatch-fill me-1" aria-hidden="true"></i>${escapeHtml(t.ping || 'Ping')}</div>
          <div class="display-6 fw-bold font-monospace tabular-nums metric-val mt-1">${escapeHtml(results.ping || 0)}</div>
          <div class="small text-secondary">ms</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="metric-box metric-box-amber p-3">
          <div class="small fw-semibold metric-title"><i class="bi bi-activity me-1" aria-hidden="true"></i>${escapeHtml(t.jitter || 'Jitter')}</div>
          <div class="display-6 fw-bold font-monospace tabular-nums metric-val mt-1">${escapeHtml(results.jitter || 0)}</div>
          <div class="small text-secondary">ms</div>
        </div>
      </div>
    </div>

    <!-- Rating & Export Card -->
    <div class="card border card-accent-green shadow-sm mb-4">
      <div class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
        <div>
          <span class="small text-secondary text-uppercase fw-semibold">${escapeHtml(t.overallRating || 'Connection Rating')}</span>
          <div class="d-flex align-items-center gap-2 mt-1">
            <h2 class="h5 fw-bold mb-0">${escapeHtml(qualityTitle)}</h2>
            <span class="badge ${badgeCls}">${escapeHtml(qualityBadge)}</span>
          </div>
          <p class="small text-secondary mb-0 mt-1">${escapeHtml(qualityDesc)}</p>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <button type="button" class="btn btn-outline-primary btn-sm" id="res-share-btn">
            <i class="bi bi-share me-1" aria-hidden="true"></i>${escapeHtml(t.shareResult || 'Share')}
          </button>
          <button type="button" class="btn btn-outline-danger btn-sm" id="res-pdf-btn">
            <i class="bi bi-file-earmark-pdf me-1" aria-hidden="true"></i>PDF
          </button>
          <button type="button" class="btn btn-outline-success btn-sm" id="res-csv-btn">
            <i class="bi bi-filetype-csv me-1" aria-hidden="true"></i>CSV
          </button>
          <button type="button" class="btn btn-outline-secondary btn-sm" id="res-json-btn">
            <i class="bi bi-filetype-json me-1" aria-hidden="true"></i>JSON
          </button>
        </div>
      </div>
      <div class="card-body">
        <div class="row g-3 mb-3">
          ${renderResultDetailsGrid(results, unit, t)}
        </div>
        <div class="row g-2 small">
          <div class="col-md-3">
            <div class="border rounded p-2 bg-light">
              <span class="text-secondary">${escapeHtml(t.isp || 'Provider')}:</span>
              <strong class="ms-1">${escapeHtml(results.isp || 'Unknown ISP')}</strong>
            </div>
          </div>
          <div class="col-md-3">
            <div class="border rounded p-2 bg-light">
              <span class="text-secondary">${escapeHtml(t.ipAddress || 'IP')}:</span>
              <strong class="ms-1 font-monospace">${escapeHtml(results.ip || 'Unavailable')}</strong>
            </div>
          </div>
          <div class="col-md-3">
            <div class="border rounded p-2 bg-light">
              <span class="text-secondary">ASN &amp; Protocol:</span>
              <strong class="ms-1 font-monospace">${escapeHtml(results.asn || '-')}${results.httpProtocol && results.httpProtocol !== '-' ? ` • ${escapeHtml(results.httpProtocol)}` : ''}</strong>
            </div>
          </div>
          <div class="col-md-3">
            <div class="border rounded p-2 bg-light">
              <span class="text-secondary">${escapeHtml(t.server || 'Server')}:</span>
              <strong class="ms-1">${escapeHtml(results.server || 'Cloudflare Edge')}</strong>
            </div>
          </div>
          <div class="col-md-4">
            <div class="border rounded p-2 bg-light">
              <span class="text-secondary">Your Location:</span>
              <strong class="ms-1">${escapeHtml(results.location || 'Unavailable')}</strong>
            </div>
          </div>
          <div class="col-md-4">
            <div class="border rounded p-2 bg-light">
              <span class="text-secondary">Edge PoP / TLS:</span>
              <strong class="ms-1 font-monospace">${escapeHtml(results.coloLabel || '-')}${results.tlsVersion && results.tlsVersion !== '-' ? ` • ${escapeHtml(results.tlsVersion)}` : ''}</strong>
            </div>
          </div>
          <div class="col-md-4">
            <div class="border rounded p-2 bg-light">
              <span class="text-secondary">Test Duration:</span>
              <strong class="ms-1 font-monospace">${escapeHtml(results.durationTotal || 0)} sec</strong>
            </div>
          </div>
        </div>
      </div>
    </div>

    ${hasSamples ? `
      <div class="card border card-accent-teal mb-4">
        <div class="card-header bg-white d-flex justify-content-between align-items-center py-2">
          <div>
            <h2 class="h6 fw-semibold mb-0">${escapeHtml(t.liveGraph || 'Throughput Graph')}</h2>
            <small class="text-secondary">${escapeHtml(t.liveGraphSub || 'Download and upload speed over test duration')}</small>
          </div>
          <div class="d-flex gap-2 small">
            <span class="badge pill-blue"><span class="legend-dot bg-primary me-1"></span>${escapeHtml(t.download || 'Download')}</span>
            <span class="badge pill-green"><span class="legend-dot bg-success me-1"></span>${escapeHtml(t.upload || 'Upload')}</span>
          </div>
        </div>
        <div class="card-body p-3">
          <canvas id="results-graph-canvas" height="200" aria-label="Completed speed test throughput chart"></canvas>
        </div>
      </div>
    ` : ''}

    <div class="mb-4">
      ${renderComparisonSection(results, unit, t, false, compareState, history)}
    </div>
  `;
}

const APP_CATEGORY_META = {
  All: { icon: 'bi-grid-3x3-gap', pill: 'pill-blue' },
  Everyday: { icon: 'bi-globe2', pill: 'pill-teal' },
  Audio: { icon: 'bi-music-note-beamed', pill: 'pill-purple' },
  Streaming: { icon: 'bi-play-btn-fill', pill: 'pill-blue' },
  'Video Call': { icon: 'bi-camera-video-fill', pill: 'pill-green' },
  Gaming: { icon: 'bi-controller', pill: 'pill-rose' },
  Creator: { icon: 'bi-broadcast-pin', pill: 'pill-amber' },
  Work: { icon: 'bi-cloud-arrow-up-fill', pill: 'pill-purple' }
};

function evaluateAppCompatibility(req, dlMbps, ulMbps, pingMs) {
  const dlRatio = req.minDownloadMbps > 0 ? dlMbps / req.minDownloadMbps : 1;
  const ulRatio = req.minUploadMbps > 0 ? ulMbps / req.minUploadMbps : 1;
  const pingOk = pingMs > 0 ? pingMs <= req.maxPingMs : true;
  const dlOk = dlMbps >= req.minDownloadMbps;
  const ulOk = ulMbps >= req.minUploadMbps;

  const headroomPct = Math.max(0, Math.min(100, Math.round(Math.min(dlRatio, ulRatio, 1) * 100)));

  if (dlOk && ulOk && pingOk) {
    const isOptimal = dlRatio >= 1.5 && ulRatio >= 1.25 && (!pingMs || pingMs <= req.maxPingMs * 0.75);
    return {
      ok: true,
      headroomPct: 100,
      barClass: 'bg-success',
      badgeClass: 'text-bg-success',
      label: isOptimal ? 'Optimal' : 'Ready',
      detail: 'Meets all published targets'
    };
  }

  const gaps = [];
  if (!dlOk) gaps.push(`Need ${req.minDownloadMbps} Mbps DL`);
  if (!ulOk) gaps.push(`Need ${req.minUploadMbps} Mbps UL`);
  if (!pingOk) gaps.push(`Ping ${pingMs} > ${req.maxPingMs} ms`);

  return {
    ok: false,
    headroomPct: !pingOk && dlOk && ulOk ? 65 : headroomPct,
    barClass: headroomPct >= 60 ? 'bg-warning' : 'bg-danger',
    badgeClass: 'text-bg-warning',
    label: !dlOk ? 'Low Download' : (!ulOk ? 'Low Upload' : 'High Ping'),
    detail: gaps.join(' • ')
  };
}

export function renderComparisonSection(latestResult, unit, t, isStandalone = false, compareState = {}, history = []) {
  const userDl = parseFloat(latestResult?.download) || 0;
  const userUl = parseFloat(latestResult?.upload) || 0;
  const userPing = parseFloat(latestResult?.ping) || 0;
  const bufferbloat = typeof latestResult?.bufferbloat === 'number' ? latestResult.bufferbloat : null;
  const hasResult = Boolean(latestResult && (userDl > 0 || userUl > 0));
  const headingTag = isStandalone ? 'h1' : 'h2';

  const planMbps = Math.max(0, parseFloat(compareState?.planMbps) || 0);
  const activeCat = compareState?.category || 'All';

  // Use measured speed when available; if user hasn't run a test yet and picked a plan, preview with planMbps
  const effDl = hasResult ? userDl : planMbps;
  const effUl = hasResult ? userUl : (planMbps > 0 ? Math.round(planMbps * 0.5 * 10) / 10 : 0);
  const effPing = hasResult ? userPing : 0;
  const hasActiveSpeed = effDl > 0;

  const allEvaluations = PUBLISHED_APP_REQUIREMENTS.map(req => ({
    req,
    evalRes: hasActiveSpeed ? evaluateAppCompatibility(req, effDl, effUl, effPing) : null
  }));
  const readyCount = allEvaluations.filter(item => item.evalRes?.ok).length;
  const totalApps = PUBLISHED_APP_REQUIREMENTS.length;
  const readinessPct = hasActiveSpeed ? Math.round((readyCount / totalApps) * 100) : 0;

  const categories = ['All', ...new Set(PUBLISHED_APP_REQUIREMENTS.map(r => r.category))];
  const filteredEvals = allEvaluations.filter(item => activeCat === 'All' || item.req.category === activeCat);

  const streams4k = effDl > 0 ? Math.floor(effDl / 25) : 0;
  const symmetryRatio = effDl > 0 && effUl > 0 ? Math.round((effUl / effDl) * 100) : 0;
  const planDeliveryPct = hasResult && planMbps > 0 ? Math.round((userDl / planMbps) * 1000) / 10 : null;

  let historyDeltaHtml = '';
  if (Array.isArray(history) && history.length >= 2 && hasResult) {
    const prev = history.find(h => h && h.id !== latestResult?.id && h.timestamp !== latestResult?.timestamp) || history[1];
    if (prev && typeof prev.download === 'number') {
      const dlDelta = Math.round((userDl - prev.download) * 10) / 10;
      const ulDelta = Math.round((userUl - (prev.upload || 0)) * 10) / 10;
      const pingDelta = Math.round(userPing - (prev.ping || userPing));
      const fmtDelta = (val, suffix, invertGood = false) => {
        const good = invertGood ? val <= 0 : val >= 0;
        const sign = val > 0 ? '+' : '';
        return `<span class="badge ${good ? 'pill-green' : 'pill-rose'} font-monospace">${sign}${val} ${suffix}</span>`;
      };
      historyDeltaHtml = `
        <div class="border rounded-3 bg-light p-3 mb-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div class="small">
            <strong class="text-dark"><i class="bi bi-clock-history text-primary me-1" aria-hidden="true"></i>Change vs Previous Test:</strong>
            <span class="text-secondary ms-1">(${escapeHtml(prev.formattedDate || 'Previous')})</span>
          </div>
          <div class="d-flex flex-wrap gap-2 small">
            <span>DL ${fmtDelta(dlDelta, unit)}</span>
            <span>UL ${fmtDelta(ulDelta, unit)}</span>
            <span>Ping ${fmtDelta(pingDelta, 'ms', true)}</span>
          </div>
        </div>
      `;
    }
  }

  return `
    <div class="card border card-accent-amber shadow-sm">
      <div class="card-header bg-white py-3">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <${headingTag} class="h5 fw-bold mb-1">
              <i class="bi bi-bar-chart-fill text-warning me-2" aria-hidden="true"></i>${escapeHtml(t.compareTitle || 'Compare Your Speed')}
            </${headingTag}>
            <small class="text-secondary">
              ${hasResult
                ? 'Real-time benchmark against your ISP plan, previous tests, transfer durations, and published app requirements'
                : 'Run a speed test or pick an ISP plan below to benchmark real download, upload, latency, and app readiness'}
            </small>
          </div>
          <div class="d-flex flex-wrap align-items-center gap-2">
            <label for="compare-plan-select" class="small fw-semibold text-secondary mb-0">ISP Plan Benchmark:</label>
            <select class="form-select form-select-sm w-auto" id="compare-plan-select" aria-label="Select ISP plan to compare against">
              <option value="0" ${planMbps === 0 ? 'selected' : ''}>Measured Speed Only</option>
              <option value="30" ${planMbps === 30 ? 'selected' : ''}>30 Mbps Plan</option>
              <option value="50" ${planMbps === 50 ? 'selected' : ''}>50 Mbps Plan</option>
              <option value="100" ${planMbps === 100 ? 'selected' : ''}>100 Mbps Fiber</option>
              <option value="200" ${planMbps === 200 ? 'selected' : ''}>200 Mbps Fiber</option>
              <option value="300" ${planMbps === 300 ? 'selected' : ''}>300 Mbps Fiber</option>
              <option value="500" ${planMbps === 500 ? 'selected' : ''}>500 Mbps Fiber</option>
              <option value="1000" ${planMbps === 1000 ? 'selected' : ''}>1 Gbps Fiber</option>
            </select>
            <div class="input-group input-group-sm" style="width: 128px;">
              <input type="number" min="1" max="10000" step="1" class="form-control" id="compare-custom-plan-input" placeholder="Custom" value="${planMbps > 0 ? escapeHtml(planMbps) : ''}" aria-label="Custom plan speed in Mbps">
              <span class="input-group-text">Mbps</span>
            </div>
          </div>
        </div>
      </div>

      <div class="card-body">
        <!-- 4 Executive Comparison KPI Cards -->
        <div class="row g-3 mb-4">
          <div class="col-sm-6 col-lg-3">
            <div class="compare-kpi-card">
              <div class="small fw-semibold text-secondary d-flex justify-content-between align-items-center">
                <span><i class="bi bi-check2-circle text-success me-1" aria-hidden="true"></i>App Readiness</span>
                <span class="badge ${hasActiveSpeed ? (readinessPct >= 80 ? 'pill-green' : 'pill-amber') : 'text-bg-light border'}">${hasActiveSpeed ? `${readinessPct}%` : '--'}</span>
              </div>
              <div class="fs-4 fw-bold font-monospace text-dark mt-1">${hasActiveSpeed ? `${readyCount} / ${totalApps}` : '--'}</div>
              <div class="compare-headroom-track mt-2">
                <div class="compare-headroom-fill ${readinessPct >= 80 ? 'bg-success' : 'bg-warning'}" style="width: ${readinessPct}%"></div>
              </div>
              <div class="text-secondary mt-1" style="font-size: 0.76rem;">
                ${hasResult ? 'Based on measured DL, UL & ping' : (planMbps > 0 ? `Preview for ${planMbps} Mbps plan` : 'Awaiting live test result')}
              </div>
            </div>
          </div>

          <div class="col-sm-6 col-lg-3">
            <div class="compare-kpi-card">
              <div class="small fw-semibold text-secondary d-flex justify-content-between align-items-center">
                <span><i class="bi bi-speedometer text-primary me-1" aria-hidden="true"></i>${planDeliveryPct !== null ? 'Plan Delivery' : 'Line Symmetry'}</span>
                <span class="badge pill-blue">${planDeliveryPct !== null ? `${planMbps} Mbps` : (effDl > 0 ? (symmetryRatio >= 75 ? 'Symmetrical' : 'Asymmetric') : '--')}</span>
              </div>
              <div class="fs-4 fw-bold font-monospace text-dark mt-1">
                ${planDeliveryPct !== null ? `${planDeliveryPct}%` : (effDl > 0 ? `${symmetryRatio}%` : '--')}
              </div>
              <div class="compare-headroom-track mt-2">
                <div class="compare-headroom-fill ${planDeliveryPct !== null ? (planDeliveryPct >= 85 ? 'bg-primary' : 'bg-warning') : 'bg-info'}" style="width: ${Math.min(100, planDeliveryPct !== null ? planDeliveryPct : symmetryRatio)}%"></div>
              </div>
              <div class="text-secondary mt-1" style="font-size: 0.76rem;">
                ${planDeliveryPct !== null
                  ? `${storageService.formatSpeed(userDl, unit)} ${unit} delivered vs ${planMbps} Mbps plan`
                  : (effDl > 0 ? `Upload is ${symmetryRatio}% of download rate` : 'Select a plan above to check delivery %')}
              </div>
            </div>
          </div>

          <div class="col-sm-6 col-lg-3">
            <div class="compare-kpi-card">
              <div class="small fw-semibold text-secondary d-flex justify-content-between align-items-center">
                <span><i class="bi bi-play-btn text-danger me-1" aria-hidden="true"></i>4K UHD Capacity</span>
                <span class="badge pill-purple">25 Mbps/stream</span>
              </div>
              <div class="fs-4 fw-bold font-monospace text-dark mt-1">${hasActiveSpeed ? `${streams4k} ${streams4k === 1 ? 'Stream' : 'Streams'}` : '--'}</div>
              <div class="text-secondary mt-2" style="font-size: 0.76rem;">
                ${hasActiveSpeed
                  ? (streams4k >= 1 ? `Supports up to ${streams4k} simultaneous 4K Netflix/YouTube streams` : 'Sufficient for 1080p HD (requires 25 Mbps per 4K stream)')
                  : 'Calculated from Netflix/YouTube 4K spec'}
              </div>
            </div>
          </div>

          <div class="col-sm-6 col-lg-3">
            <div class="compare-kpi-card">
              <div class="small fw-semibold text-secondary d-flex justify-content-between align-items-center">
                <span><i class="bi bi-stopwatch text-warning me-1" aria-hidden="true"></i>Responsiveness</span>
                <span class="badge ${hasResult ? (userPing <= 45 ? 'pill-green' : 'pill-amber') : 'text-bg-light border'}">${hasResult ? `${userPing} ms` : '--'}</span>
              </div>
              <div class="fs-4 fw-bold font-monospace text-dark mt-1">
                ${hasResult ? (bufferbloat !== null ? `+${bufferbloat} ms` : `${userPing} ms`) : '--'}
              </div>
              <div class="text-secondary mt-2" style="font-size: 0.76rem;">
                ${hasResult
                  ? (bufferbloat !== null ? `Loaded latency spike (${bufferbloat <= 15 ? 'Low Bufferbloat' : bufferbloat <= 45 ? 'Moderate Load Delay' : 'High Bufferbloat'})` : `Idle ping ${userPing} ms`)
                  : 'Measures idle & loaded latency after test'}
              </div>
            </div>
          </div>
        </div>

        ${historyDeltaHtml}

        <!-- Real-World File Transfer Times -->
        ${hasActiveSpeed ? `
          <div class="row g-2 mb-4">
            <div class="col-6 col-lg-3">
              <div class="metric-box metric-box-blue">
                <div class="small fw-semibold metric-title"><i class="bi bi-download me-1" aria-hidden="true"></i>1 GB File Download</div>
                <div class="fw-bold font-monospace text-dark mt-1">${escapeHtml(formatTransferDuration(1024, effDl))}</div>
              </div>
            </div>
            <div class="col-6 col-lg-3">
              <div class="metric-box metric-box-green">
                <div class="small fw-semibold metric-title"><i class="bi bi-cloud-upload me-1" aria-hidden="true"></i>1 GB Cloud Upload</div>
                <div class="fw-bold font-monospace text-dark mt-1">${escapeHtml(formatTransferDuration(1024, effUl))}</div>
              </div>
            </div>
            <div class="col-6 col-lg-3">
              <div class="metric-box metric-box-amber">
                <div class="small fw-semibold metric-title"><i class="bi bi-film me-1" aria-hidden="true"></i>15 GB 4K Movie</div>
                <div class="fw-bold font-monospace text-dark mt-1">${escapeHtml(formatTransferDuration(15360, effDl))}</div>
              </div>
            </div>
            <div class="col-6 col-lg-3">
              <div class="metric-box metric-box-purple">
                <div class="small fw-semibold metric-title"><i class="bi bi-controller me-1" aria-hidden="true"></i>50 GB Game Download</div>
                <div class="fw-bold font-monospace text-dark mt-1">${escapeHtml(formatTransferDuration(51200, effDl))}</div>
              </div>
            </div>
          </div>
        ` : ''}

        <!-- Category Filter Bar -->
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div class="d-flex flex-wrap gap-1" role="group" aria-label="Filter application benchmarks">
            ${categories.map(cat => {
              const meta = APP_CATEGORY_META[cat] || APP_CATEGORY_META.All;
              return `
                <button type="button" class="btn btn-sm compare-filter-btn ${activeCat === cat ? 'active' : ''}" data-compare-cat="${escapeHtml(cat)}">
                  <i class="bi ${meta.icon} me-1" aria-hidden="true"></i>${escapeHtml(cat)}
                </button>
              `;
            }).join('')}
          </div>
          <span class="small text-secondary">Showing ${filteredEvals.length} of ${totalApps} benchmarks</span>
        </div>

        <!-- Application Readiness Matrix -->
        <div class="table-responsive">
          <table class="table table-hover table-sm align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th scope="col">Application / Activity</th>
                <th scope="col">Category</th>
                <th scope="col">Published Minimum</th>
                <th scope="col" style="min-width: 170px;">Headroom</th>
                <th scope="col">Verdict</th>
              </tr>
            </thead>
            <tbody>
              ${filteredEvals.map(({ req, evalRes }) => {
                const meta = APP_CATEGORY_META[req.category] || APP_CATEGORY_META.All;
                return `
                  <tr>
                    <td>
                      <div class="fw-semibold small d-flex align-items-center gap-1">
                        <i class="bi ${meta.icon} text-primary" aria-hidden="true"></i>
                        <span>${escapeHtml(req.app)}</span>
                      </div>
                      <div class="text-secondary" style="font-size: 0.76rem;">${escapeHtml(req.sourceNote)}</div>
                    </td>
                    <td><span class="badge ${meta.pill}">${escapeHtml(req.category)}</span></td>
                    <td class="small font-monospace text-nowrap">${escapeHtml(req.minDownloadMbps)} DL / ${escapeHtml(req.minUploadMbps)} UL / &le;${escapeHtml(req.maxPingMs)} ms</td>
                    <td>
                      ${evalRes ? `
                        <div class="d-flex align-items-center gap-2">
                          <div class="compare-headroom-track flex-grow-1">
                            <div class="compare-headroom-fill ${evalRes.barClass}" style="width: ${evalRes.headroomPct}%"></div>
                          </div>
                          <span class="small font-monospace text-secondary" style="width: 38px;">${evalRes.headroomPct}%</span>
                        </div>
                        <div class="text-secondary" style="font-size: 0.72rem;">${escapeHtml(evalRes.detail)}</div>
                      ` : '<span class="small text-secondary">Run test or select plan</span>'}
                    </td>
                    <td>
                      ${evalRes
                        ? `<span class="badge ${evalRes.badgeClass}">${escapeHtml(evalRes.label)}</span>`
                        : '<span class="badge text-bg-light border text-secondary">Pending</span>'}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        ${isStandalone ? `
          <div class="mt-4 pt-3 border-top">
            <h2 class="h6 fw-bold mb-3"><i class="bi bi-router text-primary me-2" aria-hidden="true"></i>Published Broadband Technology Reference</h2>
            <div class="row g-2">
              ${BROADBAND_TECH_STANDARDS.map(item => `
                <div class="col-md-6 col-lg-4">
                  <div class="border rounded p-2 bg-light h-100 small">
                    <div class="fw-bold text-dark">${escapeHtml(item.tech)}</div>
                    <div class="font-monospace text-primary mt-1" style="font-size: 0.78rem;">DL: ${escapeHtml(item.downloadRange)}</div>
                    <div class="font-monospace text-success" style="font-size: 0.78rem;">UL: ${escapeHtml(item.uploadRange)}</div>
                    <div class="font-monospace text-secondary" style="font-size: 0.78rem;">Typical Ping: ${escapeHtml(item.typicalPing)}</div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

export function renderDiagnosticsSection(diagResults, isRunning, t, isStandalone = false) {
  const headingTag = isStandalone ? 'h1' : 'h2';
  const badgeMap = {
    excellent: `<span class="badge text-bg-success"><i class="bi bi-check-circle me-1" aria-hidden="true"></i>${escapeHtml(t.excellent || 'Excellent')}</span>`,
    good: `<span class="badge text-bg-primary"><i class="bi bi-check-circle me-1" aria-hidden="true"></i>${escapeHtml(t.good || 'Good')}</span>`,
    fair: `<span class="badge text-bg-warning"><i class="bi bi-exclamation-triangle me-1" aria-hidden="true"></i>${escapeHtml(t.fair || 'Fair')}</span>`,
    poor: `<span class="badge text-bg-danger"><i class="bi bi-x-circle me-1" aria-hidden="true"></i>${escapeHtml(t.poor || 'Poor')}</span>`,
    info: `<span class="badge text-bg-secondary"><i class="bi bi-info-circle me-1" aria-hidden="true"></i>Not tested</span>`
  };

  return `
    <div class="card border card-accent-green">
      <div class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
        <div>
          <${headingTag} class="h5 fw-bold mb-0"><i class="bi bi-shield-check text-success me-2" aria-hidden="true"></i>${escapeHtml(t.diagTitle || 'Network Diagnostics')}</${headingTag}>
          <small class="text-secondary">${escapeHtml(t.diagSubtitle || 'Check browser connectivity, server response, jitter, and TLS status')}</small>
        </div>
        <button type="button" class="btn btn-success btn-sm run-diagnostics-btn" ${isRunning ? 'disabled' : ''}>
          <i class="bi bi-shield-check me-1" aria-hidden="true"></i>
          ${isRunning ? (t.running || 'Checking...') : (t.runDiagnostics || 'Run Diagnostics')}
        </button>
      </div>
      <div class="card-body">
        ${!diagResults ? `
          <p class="text-secondary small mb-0">${escapeHtml(t.diagEmpty || 'Click "Run Diagnostics" to inspect gateway reachability, HTTP round-trip time, jitter, and security.')}</p>
        ` : `
          <div class="table-responsive">
            <table class="table table-sm align-middle mb-0">
              <thead class="table-light">
                <tr>
                  <th scope="col">${escapeHtml(t.check || 'Check')}</th>
                  <th scope="col">${escapeHtml(t.result || 'Metric')}</th>
                  <th scope="col">${escapeHtml(t.status || 'Status')}</th>
                </tr>
              </thead>
              <tbody>
                ${diagResults.map(item => `
                  <tr>
                    <td>
                      <div class="fw-semibold">${escapeHtml(item.name)}</div>
                      <div class="small text-secondary">${escapeHtml(item.description)}</div>
                    </td>
                    <td class="font-monospace fw-semibold">${escapeHtml(item.metric)}</td>
                    <td>${badgeMap[item.status] || badgeMap.good}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    </div>
  `;
}

export function renderHistorySection(history, state, unit, t, isStandalone = false) {
  const headingTag = isStandalone ? 'h1' : 'h2';
  const q = (state.search || '').toLowerCase().trim();
  const filtered = history.filter(item =>
    !q ||
    (item.formattedDate || '').toLowerCase().includes(q) ||
    (item.isp || '').toLowerCase().includes(q) ||
    (item.server || '').toLowerCase().includes(q) ||
    String(item.download).includes(q)
  );
  const displayed = filtered.slice(0, state.limit || 5);
  const hasMore = displayed.length < filtered.length;

  return `
    <div class="card border card-accent-purple">
      <div class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
        <div>
          <${headingTag} class="h5 fw-bold mb-0"><i class="bi bi-clock-history text-primary me-2" aria-hidden="true"></i>${escapeHtml(t.testHistory || 'Test History')}</${headingTag}>
          <small class="text-secondary">${escapeHtml(t.testHistorySubtitle || 'Saved locally in your browser')}</small>
        </div>
        ${history.length > 0 ? `
          <div class="d-flex flex-wrap gap-2 align-items-center">
            <input type="search" class="form-control form-control-sm history-search-input" style="width: 180px;" placeholder="${escapeHtml(t.search || 'Search...')}" value="${escapeHtml(state.search || '')}">
            <button type="button" class="btn btn-outline-success btn-sm history-export-csv">CSV</button>
            <button type="button" class="btn btn-outline-primary btn-sm history-export-json">JSON</button>
            <button type="button" class="btn btn-outline-danger btn-sm history-clear-all">${escapeHtml(t.clearHistory || 'Clear')}</button>
          </div>
        ` : ''}
      </div>
      <div class="card-body p-0">
        ${history.length === 0 ? `
          <p class="text-secondary small p-3 mb-0">${escapeHtml(t.noHistory || 'No saved speed tests yet. Run a test to record results.')}</p>
        ` : filtered.length === 0 ? `
          <p class="text-secondary small p-3 mb-0">No matching records found.</p>
        ` : `
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light">
                <tr>
                  <th scope="col">${escapeHtml(t.dateTime || 'Date')}</th>
                  <th scope="col">${escapeHtml(t.download || 'Download')}</th>
                  <th scope="col">${escapeHtml(t.upload || 'Upload')}</th>
                  <th scope="col">${escapeHtml(t.ping || 'Ping')}</th>
                  <th scope="col">${escapeHtml(t.isp || 'ISP')}</th>
                  <th scope="col">${escapeHtml(t.server || 'Server')}</th>
                  <th scope="col" class="text-end">${escapeHtml(t.actions || 'Actions')}</th>
                </tr>
              </thead>
              <tbody>
                ${displayed.map(item => `
                  <tr>
                    <td class="small text-secondary">${escapeHtml(item.formattedDate || item.timestamp)}</td>
                    <td class="fw-semibold font-monospace text-primary">${escapeHtml(storageService.formatSpeed(item.download, unit))} ${escapeHtml(unit)}</td>
                    <td class="fw-semibold font-monospace text-success">${escapeHtml(storageService.formatSpeed(item.upload, unit))} ${escapeHtml(unit)}</td>
                    <td class="font-monospace">${escapeHtml(item.ping)} ms</td>
                    <td><span class="badge pill-blue">${escapeHtml(item.isp || '-')}</span></td>
                    <td class="small">${escapeHtml(item.server || '-')}</td>
                    <td class="text-end text-nowrap">
                      <button type="button" class="btn btn-outline-primary btn-sm history-view-item" data-id="${escapeHtml(item.id)}" aria-label="View result page">
                        <i class="bi bi-eye" aria-hidden="true"></i>
                      </button>
                      <button type="button" class="btn btn-outline-secondary btn-sm history-share-item" data-id="${escapeHtml(item.id)}" aria-label="Share result">
                        <i class="bi bi-share" aria-hidden="true"></i>
                      </button>
                      <button type="button" class="btn btn-outline-secondary btn-sm history-pdf-item" data-id="${escapeHtml(item.id)}" aria-label="Download PDF">
                        <i class="bi bi-file-earmark-pdf" aria-hidden="true"></i>
                      </button>
                      <button type="button" class="btn btn-outline-danger btn-sm history-delete-item" data-id="${escapeHtml(item.id)}" aria-label="Delete record">
                        <i class="bi bi-trash" aria-hidden="true"></i>
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          ${hasMore ? `
            <div class="p-3 border-top text-center">
              <button type="button" class="btn btn-outline-primary btn-sm history-load-more">${escapeHtml(t.loadMoreRecords || 'Load More')}</button>
            </div>
          ` : ''}
        `}
      </div>
    </div>
  `;
}

export function renderServersPage(servers, selectedServer, ipInfo, t) {
  return `
    <div class="card border card-accent-teal">
      <div class="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h1 class="h4 fw-bold mb-1"><i class="bi bi-hdd-network-fill text-success me-2" aria-hidden="true"></i>${escapeHtml(t.globalRegionalServers || 'Live Measurement Endpoints')}</h1>
          <p class="small text-secondary mb-0">Real endpoints discovered live from Cloudflare Edge (/meta), M-Lab Locate API v2, and your local server.</p>
        </div>
        <button type="button" class="btn btn-outline-primary btn-sm refresh-servers-btn">
          <i class="bi bi-arrow-repeat me-1" aria-hidden="true"></i>Refresh Live Nodes
        </button>
      </div>
      <div class="card-body">
        <div class="row g-3">
          ${servers.map(s => {
            const isActive = selectedServer?.id === s.id;
            const isOnline = s.status === 'online';
            return `
              <div class="col-md-6 col-lg-4">
                <div class="border rounded p-3 h-100 d-flex flex-column justify-content-between server-select-card ${isActive ? 'border-primary metric-box-blue' : 'bg-white'}" data-server-id="${escapeHtml(s.id)}">
                  <div>
                    <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                      <h2 class="h6 fw-bold mb-0">${s.countryCode ? renderFlagHtml(s.countryCode, 'small') : ''}${escapeHtml(s.name)}</h2>
                      <span class="badge ${isOnline ? 'pill-green' : 'pill-rose'}">${isOnline ? (t.online || 'Online') : 'Unreachable'}</span>
                    </div>
                    <p class="small text-secondary mb-1">${escapeHtml(s.city)}${s.country ? `, ${escapeHtml(s.country)}` : ''}</p>
                    <p class="small text-muted mb-2 font-monospace">${escapeHtml(s.sponsor)}</p>
                    ${typeof s.pingMs === 'number' ? `<p class="small text-primary fw-semibold mb-2">Live RTT: ${escapeHtml(s.pingMs)} ms</p>` : ''}
                  </div>
                  <button type="button" class="btn btn-sm ${isActive ? 'btn-primary' : 'btn-outline-primary'} select-server-btn" data-server-id="${escapeHtml(s.id)}">
                    ${isActive ? (t.currentlySelected || 'Selected') : (t.selectServer || 'Select Endpoint')}
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;
}

export function renderFaqSection(state, t, isStandalone = false) {
  const headingTag = isStandalone ? 'h1' : 'h2';
  const q = (state.search || '').toLowerCase().trim();
  const cat = state.category || 'All';

  const filtered = FAQ_DATA.filter(item => {
    const matchCat = cat === 'All' || item.category === cat;
    const matchSearch = !q || item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  const limit = state.limit || (isStandalone ? 20 : 6);
  const shown = filtered.slice(0, limit);

  return `
    <div class="card border card-accent-blue">
      <div class="card-header bg-white py-3">
        <${headingTag} class="h5 fw-bold mb-1"><i class="bi bi-question-circle-fill text-primary me-2" aria-hidden="true"></i>${escapeHtml(t.faqTitle || 'Frequently Asked Questions')}</${headingTag}>
        <p class="small text-secondary mb-0">${escapeHtml(t.faqSubtitle || 'Common questions about internet speed, ping, jitter, Wi-Fi, and testing accuracy.')}</p>
      </div>
      <div class="card-body">
        ${isStandalone ? `
          <search class="row g-2 mb-3">
            <div class="col-md-6">
              <input type="search" class="form-control faq-search-input" placeholder="${escapeHtml(t.search || 'Search questions...')}" value="${escapeHtml(state.search || '')}">
            </div>
            <div class="col-md-6">
              <select class="form-select faq-category-select">
                ${FAQ_CATEGORIES.map(c => `<option value="${escapeHtml(c)}" ${c === cat ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
              </select>
            </div>
          </search>
        ` : ''}

        <div class="faq-list">
          ${shown.map((item, idx) => `
            <details class="clean-disclosure" ${idx === 0 && !isStandalone ? 'open' : ''}>
              <summary>${escapeHtml(item.q)}</summary>
              <div class="disclosure-body">${escapeHtml(item.a)}</div>
            </details>
          `).join('')}
        </div>

        ${shown.length < filtered.length ? `
          <div class="mt-3 d-flex justify-content-between align-items-center">
            <span class="small text-secondary">Showing ${shown.length} of ${filtered.length} questions</span>
            <button type="button" class="btn btn-outline-primary btn-sm faq-load-more">${escapeHtml(t.loadMoreFaqs || 'Load More Questions')}</button>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

export function renderKeyTermsPage(state, t) {
  const letters = ['All', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];
  const q = (state.search || '').toLowerCase().trim();
  const filtered = GLOSSARY_TERMS.filter(item => {
    const matchSearch = !q || item.term.toLowerCase().includes(q) || item.simpleDef.toLowerCase().includes(q) || item.detailedExplanation.toLowerCase().includes(q);
    const matchLetter = (state.letter || 'All') === 'All' || item.letter === state.letter;
    const matchCat = (state.category || 'All') === 'All' || item.category === state.category;
    return matchSearch && matchLetter && matchCat;
  });

  const catPills = ['pill-blue', 'pill-green', 'pill-purple', 'pill-amber', 'pill-teal', 'pill-rose'];

  return `
    <div class="card border card-accent-purple">
      <div class="card-header bg-white py-3">
        <h1 class="h4 fw-bold mb-1"><i class="bi bi-book-fill text-primary me-2" aria-hidden="true"></i>${escapeHtml(t.keyTermsTitle || 'Networking Key Terms & Glossary')}</h1>
        <p class="small text-secondary mb-0">${escapeHtml(t.keyTermsSubtitle || 'Clear definitions for common internet, Wi-Fi, and latency terms.')}</p>
      </div>
      <div class="card-body">
        <search class="row g-2 mb-3">
          <div class="col-md-7">
            <input type="search" class="form-control glossary-search-input" placeholder="${escapeHtml(t.search || 'Search terms...')}" value="${escapeHtml(state.search || '')}">
          </div>
          <div class="col-md-5">
            <select class="form-select glossary-category-select">
              ${GLOSSARY_CATEGORIES.map(c => `<option value="${escapeHtml(c)}" ${c === (state.category || 'All') ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>
          </div>
        </search>

        <div class="d-flex flex-wrap gap-1 mb-3">
          ${letters.map(l => `
            <button type="button" class="btn btn-sm ${(state.letter || 'All') === l ? 'btn-primary' : 'btn-outline-secondary'} glossary-letter-btn" data-letter="${escapeHtml(l)}">${escapeHtml(l)}</button>
          `).join('')}
        </div>

        <p class="small text-secondary mb-3">${filtered.length} terms found</p>

        <div>
          ${filtered.map((item, i) => `
            <details class="clean-disclosure" ${i === 0 ? 'open' : ''}>
              <summary>
                <span>${escapeHtml(item.term)} <span class="badge ${catPills[i % catPills.length]} ms-2 fw-normal">${escapeHtml(item.category)}</span></span>
              </summary>
              <div class="disclosure-body">
                <p class="fw-semibold text-dark mb-2">${escapeHtml(item.simpleDef)}</p>
                <p class="mb-2">${escapeHtml(item.detailedExplanation)}</p>
                ${item.whyItMatters ? `<p class="mb-2"><strong>Why it matters:</strong> ${escapeHtml(item.whyItMatters)}</p>` : ''}
                ${item.realWorldExample ? `<p class="mb-0"><strong>Example:</strong> ${escapeHtml(item.realWorldExample)}</p>` : ''}
              </div>
            </details>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

export function renderGuidesPage(state, slug, t) {
  if (slug) {
    const guide = GUIDES_DATA.find(g => g.slug === slug || g.id === slug);
    if (guide) {
      return `
        <div class="card border card-accent-teal">
          <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
            <button type="button" class="btn btn-outline-primary btn-sm guide-back-btn">
              <i class="bi bi-arrow-left me-1" aria-hidden="true"></i>${escapeHtml(t.backToGuides || 'Back to Guides')}
            </button>
            <span class="badge pill-teal">${escapeHtml(guide.category)} • ${escapeHtml(guide.readTime)}</span>
          </div>
          <article class="card-body p-4">
            <h1 class="h3 fw-bold mb-3">${escapeHtml(guide.title)}</h1>
            <p class="lead fs-6 text-secondary">${escapeHtml(guide.intro)}</p>
            <hr>
            <h2 class="h5 fw-bold mt-3 text-primary">Overview</h2>
            <p>${escapeHtml(guide.explanation)}</p>
            <h2 class="h5 fw-bold mt-4 text-primary">Step-by-Step Instructions</h2>
            <ol class="list-group list-group-numbered mb-4">
              ${guide.steps.map(st => `
                <li class="list-group-item">
                  <strong>${escapeHtml(st.title)}:</strong> ${escapeHtml(st.description)}
                </li>
              `).join('')}
            </ol>
            <div class="row g-3 mb-3">
              <div class="col-md-6">
                <div class="metric-box metric-box-green">
                  <h3 class="h6 fw-bold metric-title">Practical Tips</h3>
                  <ul class="small mb-0 ps-3 text-dark">${guide.tips.map(tip => `<li>${escapeHtml(tip)}</li>`).join('')}</ul>
                </div>
              </div>
              <div class="col-md-6">
                <div class="metric-box metric-box-rose">
                  <h3 class="h6 fw-bold metric-title">Common Mistakes</h3>
                  <ul class="small mb-0 ps-3 text-dark">${guide.commonMistakes.map(m => `<li>${escapeHtml(m)}</li>`).join('')}</ul>
                </div>
              </div>
            </div>
            <p class="mb-0 text-secondary"><strong>Summary:</strong> ${escapeHtml(guide.conclusion)}</p>
          </article>
        </div>
      `;
    }
  }

  const q = (state.search || '').toLowerCase().trim();
  const cat = state.category || 'All';
  const filtered = GUIDES_DATA.filter(g => {
    const matchCat = cat === 'All' || g.category === cat;
    const matchSearch = !q || g.title.toLowerCase().includes(q) || g.summary.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  const accentClasses = ['card-accent-blue', 'card-accent-teal', 'card-accent-green', 'card-accent-purple', 'card-accent-amber'];
  const pillClasses = ['pill-blue', 'pill-teal', 'pill-green', 'pill-purple', 'pill-amber'];

  return `
    <div class="card border card-accent-teal">
      <div class="card-header bg-white py-3">
        <h1 class="h4 fw-bold mb-1"><i class="bi bi-compass-fill text-primary me-2" aria-hidden="true"></i>${escapeHtml(t.guidesTitle || 'Guides & Tutorials')}</h1>
        <p class="small text-secondary mb-0">${escapeHtml(t.guidesDesc || 'Step-by-step guides on Wi-Fi optimization, latency reduction, and broadband troubleshooting.')}</p>
      </div>
      <div class="card-body">
        <search class="row g-2 mb-4">
          <div class="col-md-7">
            <input type="search" class="form-control guides-search-input" placeholder="${escapeHtml(t.search || 'Search guides...')}" value="${escapeHtml(state.search || '')}">
          </div>
          <div class="col-md-5">
            <select class="form-select guides-category-select">
              ${GUIDE_CATEGORIES.map(c => `<option value="${escapeHtml(c)}" ${c === cat ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>
          </div>
        </search>

        <div class="row g-3">
          ${filtered.map((g, i) => `
            <div class="col-md-6 col-lg-4">
              <div class="card border ${accentClasses[i % accentClasses.length]} h-100">
                <div class="card-body d-flex flex-column justify-content-between">
                  <div>
                    <div class="d-flex justify-content-between align-items-center mb-2">
                      <span class="badge ${pillClasses[i % pillClasses.length]}">${escapeHtml(g.category)}</span>
                      <small class="text-muted">${escapeHtml(g.readTime)}</small>
                    </div>
                    <h2 class="h6 fw-bold">${escapeHtml(g.title)}</h2>
                    <p class="small text-secondary">${escapeHtml(g.summary)}</p>
                  </div>
                  <button type="button" class="btn btn-outline-primary btn-sm align-self-start guide-open-btn" data-slug="${escapeHtml(g.slug)}">
                    ${escapeHtml(t.readGuide || 'Read Guide')}
                  </button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

export function renderPerformanceDirectoryPage(state) {
  const q = (state.search || '').toLowerCase().trim();
  const filteredPlatforms = SPEEDTEST_PLATFORMS.filter(p =>
    !q || p.name.toLowerCase().includes(q) || p.operator.toLowerCase().includes(q) || p.infrastructure.toLowerCase().includes(q) || p.bestFor.toLowerCase().includes(q)
  );

  return `
    <div class="card border card-accent-blue mb-4">
      <div class="card-header bg-white py-3">
        <h1 class="h4 fw-bold mb-1"><i class="bi bi-layers-fill text-primary me-2" aria-hidden="true"></i>Speed Test Platforms Comparison (10 Real Services)</h1>
        <p class="small text-secondary mb-0">Factual comparison of infrastructure, protocols, metrics, and why each speed test website can report different numbers.</p>
      </div>
      <div class="card-body">
        <search class="mb-3">
          <input type="search" class="form-control dir-search-input" placeholder="Filter platforms (e.g. Cloudflare, Ookla, Fast, M-Lab, Opensignal)..." value="${escapeHtml(state.search || '')}">
        </search>

        <div class="table-responsive mb-4">
          <table class="table table-hover align-middle">
            <thead class="table-light">
              <tr>
                <th scope="col">Platform</th>
                <th scope="col">Infrastructure</th>
                <th scope="col">Protocol &amp; Method</th>
                <th scope="col">Metrics</th>
                <th scope="col">Best Used For</th>
              </tr>
            </thead>
            <tbody>
              ${filteredPlatforms.map(p => `
                <tr>
                  <td>
                    <a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer" class="fw-bold text-decoration-none">${escapeHtml(p.name)}</a>
                    <div class="small text-secondary">${escapeHtml(p.operator)}</div>
                  </td>
                  <td class="small">${escapeHtml(p.infrastructure)}</td>
                  <td class="small">${escapeHtml(p.protocol)}</td>
                  <td class="small">${escapeHtml(p.metrics)}</td>
                  <td class="small">
                    <div class="fw-semibold text-dark">${escapeHtml(p.bestFor)}</div>
                    <div class="text-secondary mt-1">${escapeHtml(p.whyDifferent)}</div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <h2 class="h5 fw-bold mb-3">Broadband &amp; Cellular Technology Standards</h2>
        <div class="table-responsive">
          <table class="table table-sm align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th scope="col">Access Technology</th>
                <th scope="col">Typical Download</th>
                <th scope="col">Typical Upload</th>
                <th scope="col">Typical Ping</th>
                <th scope="col">Technical Notes</th>
              </tr>
            </thead>
            <tbody>
              ${BROADBAND_TECH_STANDARDS.map(b => `
                <tr>
                  <td class="fw-semibold">${escapeHtml(b.tech)}</td>
                  <td class="font-monospace text-primary small">${escapeHtml(b.downloadRange)}</td>
                  <td class="font-monospace text-success small">${escapeHtml(b.uploadRange)}</td>
                  <td class="font-monospace small">${escapeHtml(b.typicalPing)}</td>
                  <td class="small text-secondary">${escapeHtml(b.notes)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

export function renderGlobalIndexPage(state, t, history = [], unit = 'Mbps') {
  const count = history.length;
  const avgDl = count ? history.reduce((a, b) => a + (parseFloat(b.download) || 0), 0) / count : 0;
  const maxDl = count ? Math.max(...history.map(b => parseFloat(b.download) || 0)) : 0;
  const avgUl = count ? history.reduce((a, b) => a + (parseFloat(b.upload) || 0), 0) / count : 0;
  const minPing = count ? Math.min(...history.map(b => parseFloat(b.ping) || 999)) : 0;

  const calcMbps = parseFloat(state.calcSpeedMbps) || (avgDl > 0 ? avgDl : 100);
  const transferSizes = [
    { label: '100 MB App Update', mb: 100 },
    { label: '1 GB HD Movie', mb: 1024 },
    { label: '5 GB OS ISO / Patch', mb: 5120 },
    { label: '50 GB Modern Game', mb: 51200 }
  ];

  return `
    <div class="card border card-accent-teal mb-4">
      <div class="card-header bg-white py-3">
        <h1 class="h4 fw-bold mb-1"><i class="bi bi-calculator-fill text-primary me-2" aria-hidden="true"></i>Your Real Test Analytics &amp; Speed Calculator</h1>
        <p class="small text-secondary mb-0">Computed strictly from your real saved tests in this browser and exact transfer math (no estimated or synthetic rankings).</p>
      </div>
      <div class="card-body">
        <h2 class="h6 fw-bold mb-2">Your Personal Saved Test Summary (${count} ${count === 1 ? 'test' : 'tests'})</h2>
        ${count === 0 ? `
          <div class="alert alert-light border small mb-4">No tests saved yet. Run a speed test on the home page to track your real average, peak, and lowest ping.</div>
        ` : `
          <div class="row g-3 mb-4">
            <div class="col-6 col-md-3">
              <div class="metric-box metric-box-blue">
                <div class="small fw-semibold metric-title">Average Download</div>
                <div class="h5 fw-bold font-monospace mb-0 mt-1">${escapeHtml(storageService.formatSpeed(avgDl, unit))} ${escapeHtml(unit)}</div>
              </div>
            </div>
            <div class="col-6 col-md-3">
              <div class="metric-box metric-box-teal">
                <div class="small fw-semibold metric-title">Peak Download</div>
                <div class="h5 fw-bold font-monospace mb-0 mt-1">${escapeHtml(storageService.formatSpeed(maxDl, unit))} ${escapeHtml(unit)}</div>
              </div>
            </div>
            <div class="col-6 col-md-3">
              <div class="metric-box metric-box-green">
                <div class="small fw-semibold metric-title">Average Upload</div>
                <div class="h5 fw-bold font-monospace mb-0 mt-1">${escapeHtml(storageService.formatSpeed(avgUl, unit))} ${escapeHtml(unit)}</div>
              </div>
            </div>
            <div class="col-6 col-md-3">
              <div class="metric-box metric-box-purple">
                <div class="small fw-semibold metric-title">Lowest Ping</div>
                <div class="h5 fw-bold font-monospace mb-0 mt-1">${escapeHtml(minPing)} ms</div>
              </div>
            </div>
          </div>
        `}

        <h2 class="h6 fw-bold mb-2">Real File Transfer Time Calculator</h2>
        <div class="row g-2 align-items-center mb-3">
          <div class="col-sm-5">
            <label for="calc-speed-input" class="form-label small text-secondary mb-1">Enter Speed (Mbps)</label>
            <input type="number" min="1" max="10000" step="1" class="form-control calc-speed-input" id="calc-speed-input" value="${escapeHtml(Math.round(calcMbps))}">
          </div>
        </div>
        <div class="row g-2 mb-4">
          ${transferSizes.map(item => `
            <div class="col-6 col-md-3">
              <div class="border rounded p-2 bg-light">
                <div class="small text-secondary">${escapeHtml(item.label)}</div>
                <div class="fw-bold font-monospace text-dark mt-1">${escapeHtml(formatTransferDuration(item.mb, calcMbps))}</div>
              </div>
            </div>
          `).join('')}
        </div>

        <h2 class="h6 fw-bold mb-2">Published Application Bandwidth Requirements</h2>
        <div class="table-responsive">
          <table class="table table-sm align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th scope="col">Service / Use Case</th>
                <th scope="col">Min Download</th>
                <th scope="col">Min Upload</th>
                <th scope="col">Target Ping</th>
              </tr>
            </thead>
            <tbody>
              ${PUBLISHED_APP_REQUIREMENTS.map(r => `
                <tr>
                  <td class="fw-semibold small">${escapeHtml(r.app)}</td>
                  <td class="font-monospace small text-primary">${escapeHtml(r.minDownloadMbps)} Mbps</td>
                  <td class="font-monospace small text-success">${escapeHtml(r.minUploadMbps)} Mbps</td>
                  <td class="font-monospace small">&le; ${escapeHtml(r.maxPingMs)} ms</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

export function renderAwardsPage() {
  return `
    <div class="card border card-accent-amber">
      <div class="card-header bg-white py-3">
        <h1 class="h4 fw-bold mb-1"><i class="bi bi-journal-check text-warning me-2" aria-hidden="true"></i>How Speed Tests Work &amp; Methodology Transparency</h1>
        <p class="small text-secondary mb-0">Exact explanation of how NetSpeedPro measures your connection and why results differ across testing platforms.</p>
      </div>
      <div class="card-body">
        <p class="mb-3">${escapeHtml(METHODOLOGY_EXPLANATION_REAL.summary)}</p>

        <div class="row g-3 mb-4">
          <div class="col-md-4">
            <div class="metric-box metric-box-blue">
              <h2 class="h6 fw-bold metric-title">1. Cloudflare Edge Mode</h2>
              <p class="small text-dark mb-0">Connects to <code>speed.cloudflare.com</code>, reads your real edge PoP from <code>/meta</code>, measures 10 idle pings, saturates download/upload with parallel HTTPS streams, and probes loaded ping under load.</p>
            </div>
          </div>
          <div class="col-md-4">
            <div class="metric-box metric-box-purple">
              <h2 class="h6 fw-bold metric-title">2. M-Lab NDT7 Mode</h2>
              <p class="small text-dark mb-0">Queries <code>locate.measurementlab.net/v2/nearest/ndt/ndt7</code> for the nearest open research server and runs a single-stream WebSocket NDT7 test (<code>net.measurementlab.ndt.v7</code>) with kernel TCP RTT telemetry.</p>
            </div>
          </div>
          <div class="col-md-4">
            <div class="metric-box metric-box-green">
              <h2 class="h6 fw-bold metric-title">3. Local Express Mode</h2>
              <p class="small text-dark mb-0">When running locally with Node.js (<code>npm start</code>), can benchmark your LAN/device directly against <code>/api/speedtest/*</code> non-compressible binary streams.</p>
            </div>
          </div>
        </div>

        <h2 class="h5 fw-bold mb-2">Key Factors That Affect Every Speed Test</h2>
        <ul class="text-secondary mb-0">
          ${METHODOLOGY_EXPLANATION_REAL.factors.map(f => `<li class="mb-1">${escapeHtml(f)}</li>`).join('')}
        </ul>
      </div>
    </div>
  `;
}

export function renderAboutPage(t) {
  return `
    <div class="card border card-accent-blue">
      <div class="card-header bg-white py-3">
        <h1 class="h4 fw-bold mb-1"><i class="bi bi-info-circle-fill text-primary me-2" aria-hidden="true"></i>${escapeHtml(t.aboutTitle || 'About NETSPEEDPRO')}</h1>
        <p class="small text-secondary mb-0">${escapeHtml(t.aboutSubtitle || 'Browser-based internet speed test and diagnostics')}</p>
      </div>
      <div class="card-body">
        <p>${escapeHtml(t.aboutLead || 'NETSPEEDPRO measures download throughput, upload bandwidth, latency, and jitter directly from your browser using parallel HTTP transfers and high-resolution timing.')}</p>
        <div class="row g-3 my-3">
          <div class="col-md-4">
            <div class="metric-box metric-box-blue">
              <h2 class="h6 fw-bold metric-title">${escapeHtml(t.multiStreamArch || 'Multi-Stream Testing')}</h2>
              <p class="small text-dark mb-0">${escapeHtml(t.multiStreamArchDesc || 'Uses parallel HTTP connections to measure sustained bandwidth on broadband and fiber lines.')}</p>
            </div>
          </div>
          <div class="col-md-4">
            <div class="metric-box metric-box-green">
              <h2 class="h6 fw-bold metric-title">${escapeHtml(t.subMilliTelemetry || 'Latency & Jitter')}</h2>
              <p class="small text-dark mb-0">${escapeHtml(t.subMilliTelemetryDesc || 'Uses performance.now() timing across sequential probes to calculate min, average, max ping and jitter.')}</p>
            </div>
          </div>
          <div class="col-md-4">
            <div class="metric-box metric-box-purple">
              <h2 class="h6 fw-bold metric-title">Local Privacy</h2>
              <p class="small text-dark mb-0">Test history and preferences are saved locally in browser localStorage with one-click export and clear options.</p>
            </div>
          </div>
        </div>
        <div class="metric-box metric-box-teal mt-3">
          <h2 class="h6 fw-bold metric-title mb-1">Developer &amp; Contact</h2>
          <p class="small mb-1 text-dark"><strong>MD Rahmat Ansari</strong></p>
          <div class="small d-flex flex-wrap gap-3">
            <a href="https://www.linkedin.com/in/mdrahmat/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a href="tel:+919877807391">+91 9877807391</a>
            <a href="mailto:rahmatansari4171@gmail.com">rahmatansari4171@gmail.com</a>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderPrivacyPage(t) {
  return `
    <div class="card border card-accent-green">
      <div class="card-header bg-white py-3">
        <h1 class="h4 fw-bold mb-1"><i class="bi bi-shield-lock-fill text-success me-2" aria-hidden="true"></i>${escapeHtml(t.privacyTitle || 'Privacy Policy')}</h1>
        <p class="small text-secondary mb-0">${escapeHtml(t.privacySubtitle || 'Effective Date: January 2026')}</p>
      </div>
      <div class="card-body d-flex flex-column gap-3">
        <section>
          <h2 class="h6 fw-bold text-primary">1. Privacy Commitment</h2>
          <p class="small text-secondary mb-0">${escapeHtml(t.privacyCommitmentText || 'We do not sell personal IP information, track browsing history, or share telemetry with third-party brokers.')}</p>
        </section>
        <section>
          <h2 class="h6 fw-bold text-primary">2. Technical Data Processed</h2>
          <p class="small text-secondary mb-0">${escapeHtml(t.privacyProcessedText || 'During a speed test, public IP/ASN is used to identify your ISP and select a nearby test server, along with transferred byte counts and timing.')}</p>
        </section>
        <section>
          <h2 class="h6 fw-bold text-primary">3. Local Storage</h2>
          <p class="small text-secondary mb-0">${escapeHtml(t.privacyStorageText || 'Test history and settings are stored only in your browser localStorage and can be cleared anytime.')}</p>
        </section>
        <section>
          <h2 class="h6 fw-bold text-primary">4. Contact</h2>
          <p class="small text-secondary mb-0">MD Rahmat Ansari &bull; <a href="mailto:rahmatansari4171@gmail.com">rahmatansari4171@gmail.com</a> &bull; <a href="tel:+919877807391">+91 9877807391</a></p>
        </section>
      </div>
    </div>
  `;
}

export function renderTermsPage(t) {
  return `
    <div class="card border card-accent-rose">
      <div class="card-header bg-white py-3">
        <h1 class="h4 fw-bold mb-1"><i class="bi bi-file-text-fill text-danger me-2" aria-hidden="true"></i>${escapeHtml(t.termsTitle || 'Terms of Use')}</h1>
        <p class="small text-secondary mb-0">${escapeHtml(t.termsSubtitle || 'Acceptable usage and measurement disclaimers')}</p>
      </div>
      <div class="card-body d-flex flex-column gap-3">
        <section>
          <h2 class="h6 fw-bold text-primary">1. Acceptance of Terms</h2>
          <p class="small text-secondary mb-0">${escapeHtml(t.termsAcceptanceText || 'By using NETSPEEDPRO, you agree to these terms of use.')}</p>
        </section>
        <section>
          <h2 class="h6 fw-bold text-primary">2. Acceptable Usage</h2>
          <p class="small text-secondary mb-0">${escapeHtml(t.termsUsageText || 'Intended for personal and enterprise network diagnostics. Automated stress testing or abuse of server endpoints is prohibited.')}</p>
        </section>
        <section>
          <h2 class="h6 fw-bold text-primary">3. Measurement Accuracy</h2>
          <p class="small text-secondary mb-0">${escapeHtml(t.termsAccuracyText || 'Results can vary based on Wi-Fi signal strength, router hardware, background downloads, and ISP routing.')}</p>
        </section>
      </div>
    </div>
  `;
}

export const SEO_TOPIC_PAGES = {
  'wifi-speed-test': {
    path: '/wifi-speed-test',
    title: 'WiFi Speed Test – Check Wireless Internet & Router Speed | NetSpeedPro',
    description: 'Run a free online WiFi speed test with NetSpeedPro. Measure 2.4 GHz and 5 GHz wireless download speed, upload rate, ping latency, and router performance.',
    heading: 'WiFi Speed Test & Wireless Performance Checker',
    subtitle: 'Check your home or office WiFi download speed, upload speed, and ping latency directly in your browser without installing any app.',
    accent: 'card-accent-blue',
    badge: 'Wireless & Router',
    badgeClass: 'pill-blue',
    highlights: [
      { title: '2.4 GHz vs 5 GHz WiFi', text: '2.4 GHz gives wider wall coverage at lower throughput, while 5 GHz delivers faster broadband speeds near your router.', box: 'metric-box-blue' },
      { title: 'Mobile & Laptop Ready', text: 'Test WiFi speed on Android phones, iPhones, Windows laptops, and macOS browsers with zero downloads.', box: 'metric-box-green' },
      { title: 'Spot WiFi Bottlenecks', text: 'Compare wireless speeds against wired Ethernet results to see if router placement or interference slows your connection.', box: 'metric-box-amber' }
    ],
    tipsTitle: 'How to get an accurate WiFi speed reading',
    tips: [
      'Stand within 10–15 feet of your wireless router and connect to the 5 GHz band when testing high-speed fiber plans.',
      'Pause background OS updates, cloud backups, and 4K video streams on other devices before starting the test.',
      'Check whether your device supports Wi-Fi 5 (802.11ac) or Wi-Fi 6 (802.11ax) for gigabit plans.'
    ]
  },
  'ping-test': {
    path: '/ping-test',
    title: 'Online Ping Test – Network Latency, Jitter & Gaming Ping Checker | NetSpeedPro',
    description: 'Test your internet ping, latency, jitter, and connection stability online for free. Check gaming ping and server response time with NetSpeedPro.',
    heading: 'Online Ping Test & Gaming Latency Checker',
    subtitle: 'Measure round-trip network response time (ms), jitter variance, and packet stability for online gaming, VoIP, and video calls.',
    accent: 'card-accent-purple',
    badge: 'Latency & Gaming',
    badgeClass: 'pill-purple',
    highlights: [
      { title: 'Under 20 ms Ping', text: 'Ideal for competitive multiplayer FPS games, cloud gaming, and responsive voice/video calls.', box: 'metric-box-purple' },
      { title: 'Jitter & Stability', text: 'Low jitter (under 5 ms) keeps packet arrival steady so online matches and Zoom calls do not stutter.', box: 'metric-box-teal' },
      { title: 'Bufferbloat Check', text: 'Run diagnostics to estimate latency spikes when your connection is under heavy download or upload traffic.', box: 'metric-box-amber' }
    ],
    tipsTitle: 'Ways to lower high ping and jitter',
    tips: [
      'Use a Cat6 Ethernet cable instead of WiFi whenever playing competitive multiplayer games.',
      'Select the closest regional server node before running your ping and latency test.',
      'Disconnect active VPN tunnels when testing raw ISP latency.'
    ]
  },
  'broadband-speed-test': {
    path: '/broadband-speed-test',
    title: 'Broadband & Fiber Speed Test – Jio Fiber, Airtel, BSNL & ISP Checker | NetSpeedPro',
    description: 'Check your broadband and FTTH fiber internet download and upload speed online. Verify Jio Fiber, Airtel Xstream, ACT Fibernet, BSNL, and Tata Play Fiber speeds.',
    heading: 'Broadband & Fiber Internet Speed Test',
    subtitle: 'Measure real-time download Mbps, upload Mbps, and connection stability on residential fiber (FTTH), cable, and wired Ethernet broadband.',
    accent: 'card-accent-green',
    badge: 'Broadband & Fiber',
    badgeClass: 'pill-green',
    highlights: [
      { title: 'Download & Upload Mbps', text: 'Verify whether your ISP delivers your subscribed broadband plan speed during peak evening hours.', box: 'metric-box-blue' },
      { title: 'India & Global ISPs', text: 'Automatic ISP & ASN detection for Jio Fiber, Airtel Xstream, BSNL, ACT Fibernet, Excitel, RailWire, and global carriers.', box: 'metric-box-green' },
      { title: 'Exportable Proof', text: 'Download clean PDF, CSV, or JSON reports of your broadband speed tests for troubleshooting with support.', box: 'metric-box-teal' }
    ],
    tipsTitle: 'Broadband speed benchmarks',
    tips: [
      '25–40 Mbps download supports smooth 4K UHD streaming on a single screen.',
      '100–300 Mbps symmetrical fiber is ideal for multi-user households, remote work, and large downloads.',
      'Always verify your router WAN/LAN link speed is negotiated at 1 Gbps (not capped at 100 Mbps).'
    ]
  },
  'mobile-speed-test': {
    path: '/mobile-speed-test',
    title: 'Mobile Internet Speed Test – 4G LTE & 5G Data Speed Checker | NetSpeedPro',
    description: 'Check your 4G LTE and 5G mobile internet speed online from Android or iPhone browsers. Measure Jio, Airtel, Vi mobile download, upload, and ping.',
    heading: '4G & 5G Mobile Internet Speed Test',
    subtitle: 'Check cellular download speed, upload speed, and mobile network ping directly in your smartphone browser without downloading an app.',
    accent: 'card-accent-amber',
    badge: '4G / 5G Mobile',
    badgeClass: 'pill-amber',
    highlights: [
      { title: '5G & 4G LTE Testing', text: 'Measures multi-stream mobile data throughput across 4G LTE and 5G networks in real time.', box: 'metric-box-amber' },
      { title: 'No App Required', text: 'Works directly inside Chrome, Safari, and Edge on Android smartphones and iPhones.', box: 'metric-box-blue' },
      { title: 'Regional Edge Servers', text: 'Auto-selects nearby test nodes in Mumbai, Delhi, Bengaluru, Patna, Hyderabad, Chennai, and global cities.', box: 'metric-box-green' }
    ],
    tipsTitle: 'Tips for testing mobile data speed',
    tips: [
      'Turn off WiFi on your phone so the test runs strictly over your 4G or 5G cellular connection.',
      'Be aware that high-speed 5G tests transfer real data (often 50–300 MB depending on speed and duration).',
      'Compare speeds indoors vs near a window to check cellular signal strength impact.'
    ]
  }
};

export function renderHomeSeoToolsSection() {
  const cards = [
    { route: '/wifi-speed-test', title: 'WiFi Speed Test', desc: 'Test 2.4 GHz & 5 GHz wireless router throughput and stability.', icon: 'bi-wifi', box: 'metric-box-blue' },
    { route: '/ping-test', title: 'Ping & Latency Test', desc: 'Check gaming ping, jitter variance, and server response time.', icon: 'bi-stopwatch', box: 'metric-box-purple' },
    { route: '/broadband-speed-test', title: 'Broadband & Fiber Test', desc: 'Verify FTTH fiber, Jio Fiber, Airtel, BSNL, and cable speeds.', icon: 'bi-ethernet', box: 'metric-box-green' },
    { route: '/mobile-speed-test', title: '4G & 5G Mobile Test', desc: 'Check smartphone cellular download and upload speed in browser.', icon: 'bi-phone', box: 'metric-box-amber' }
  ];

  return `
    <div class="card border card-accent-blue">
      <div class="card-header bg-white py-3">
        <h2 class="h5 fw-bold mb-1"><i class="bi bi-speedometer2 text-primary me-2" aria-hidden="true"></i>Internet Speed Test Tools &amp; Guides</h2>
        <p class="small text-secondary mb-0">Free browser-based internet speed checker for WiFi, broadband fiber, 4G/5G mobile data, download Mbps, upload Mbps, and gaming ping.</p>
      </div>
      <div class="card-body">
        <div class="row g-3 mb-3">
          ${cards.map(c => `
            <div class="col-sm-6 col-lg-3">
              <a href="${escapeHtml(c.route)}" data-route="${escapeHtml(c.route)}" class="text-decoration-none d-block h-100">
                <div class="metric-box ${c.box}">
                  <div class="fw-bold small metric-title mb-1"><i class="bi ${c.icon} me-1" aria-hidden="true"></i>${escapeHtml(c.title)}</div>
                  <p class="small text-dark mb-0">${escapeHtml(c.desc)}</p>
                </div>
              </a>
            </div>
          `).join('')}
        </div>

        <details class="clean-disclosure">
          <summary>Popular Searches, ISP &amp; Network Speed Topics (All Categories)</summary>
          <div class="disclosure-body">
            <div class="row g-3 mb-3">
              ${SEO_KEYWORD_GROUPS.map(g => `
                <div class="col-md-6">
                  <div class="border rounded p-3 h-100 bg-white">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                      <h3 class="h6 fw-bold mb-0">${escapeHtml(g.title)}</h3>
                      <a href="${escapeHtml(g.route)}" data-route="${escapeHtml(g.route)}" class="badge ${g.badgeClass} text-decoration-none">Open Tool</a>
                    </div>
                    <div class="d-flex flex-wrap gap-1">
                      ${g.keywords.map(kw => `<span class="badge text-bg-light border text-secondary fw-normal">${escapeHtml(kw)}</span>`).join('')}
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>

            <div class="border rounded p-3 mb-3 bg-light">
              <h3 class="h6 fw-bold mb-2">Common Speed Test Search Guides</h3>
              <ol class="small text-secondary mb-0 ps-3">
                ${SEO_LONG_TAIL_PHRASES.map(phrase => `<li>${escapeHtml(phrase)}</li>`).join('')}
              </ol>
            </div>

            <div class="border rounded p-3 bg-white">
              <h3 class="h6 fw-bold mb-2">Quick Speed Test Questions &amp; Answers</h3>
              <div class="row g-2">
                ${SEO_QUESTION_ANSWERS.map(qa => `
                  <div class="col-md-6">
                    <div class="border rounded p-2 h-100">
                      <div class="fw-semibold small text-dark">${escapeHtml(qa.q)}</div>
                      <div class="small text-secondary mt-1">${escapeHtml(qa.a)}</div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </details>
      </div>
    </div>
  `;
}

export function renderTopicLandingPage(topicKey) {
  const page = SEO_TOPIC_PAGES[topicKey];
  if (!page) return '';

  return `
    <div class="card border ${page.accent} mb-4">
      <div class="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <span class="badge ${page.badgeClass} mb-2">${escapeHtml(page.badge)}</span>
          <h1 class="h3 fw-bold mb-1">${escapeHtml(page.heading)}</h1>
          <p class="small text-secondary mb-0">${escapeHtml(page.subtitle)}</p>
        </div>
        <button type="button" class="btn btn-primary topic-start-test-btn">
          <i class="bi bi-play-fill me-1" aria-hidden="true"></i>Run Speed Test Now
        </button>
      </div>
      <div class="card-body">
        <div class="row g-3 mb-4">
          ${page.highlights.map(h => `
            <div class="col-md-4">
              <div class="metric-box ${h.box}">
                <h2 class="h6 fw-bold metric-title">${escapeHtml(h.title)}</h2>
                <p class="small text-dark mb-0">${escapeHtml(h.text)}</p>
              </div>
            </div>
          `).join('')}
        </div>

        <h2 class="h5 fw-bold mb-2">${escapeHtml(page.tipsTitle)}</h2>
        <ul class="mb-4 text-secondary">
          ${page.tips.map(tip => `<li class="mb-1">${escapeHtml(tip)}</li>`).join('')}
        </ul>

        <div class="d-flex flex-wrap gap-2 pt-2 border-top">
          <a href="/" data-route="/" class="btn btn-outline-primary btn-sm">Internet Speed Test</a>
          <a href="/wifi-speed-test" data-route="/wifi-speed-test" class="btn btn-outline-secondary btn-sm">WiFi Speed Test</a>
          <a href="/ping-test" data-route="/ping-test" class="btn btn-outline-secondary btn-sm">Ping Test</a>
          <a href="/broadband-speed-test" data-route="/broadband-speed-test" class="btn btn-outline-secondary btn-sm">Broadband Speed Test</a>
          <a href="/mobile-speed-test" data-route="/mobile-speed-test" class="btn btn-outline-secondary btn-sm">Mobile Speed Test</a>
        </div>
      </div>
    </div>
  `;
}
