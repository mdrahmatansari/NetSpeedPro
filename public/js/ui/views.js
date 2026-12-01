// Clean Colorful Bootstrap 5 view renderers (White Background)

import { storageService } from '../services/storage.js';
import { getDistanceKm } from '../services/serverService.js';
import { FAQ_DATA, FAQ_CATEGORIES } from '../data/faqData.js';
import { GLOSSARY_TERMS, GLOSSARY_CATEGORIES } from '../data/glossaryData.js';
import { GUIDES_DATA, GUIDE_CATEGORIES } from '../data/guidesData.js';
import { ISP_DIRECTORY_DATA, PERFORMANCE_METRICS_INFO, METHODOLOGY_EXPLANATION } from '../data/performanceDirectoryData.js';
import { GLOBAL_INDEX_METADATA, FIXED_BROADBAND_RANKINGS, MOBILE_RANKINGS } from '../data/globalIndexData.js';
import { SPEEDTEST_AWARDS_DATA } from '../data/awardsData.js';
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

export function renderConnectionInfoGrid(ipInfo, t) {
  const env = getClientEnvironment(t);
  const locationParts = ipInfo ? [ipInfo.city, ipInfo.region, ipInfo.country].filter(Boolean) : [];
  const locationText = ipInfo
    ? (locationParts.length > 0 ? locationParts.join(', ') : 'Unavailable')
    : (t.detectingLocation || 'Detecting...');

  const items = [
    { label: t.ipAddress || 'IP Address', value: ipInfo?.ip || (t.detectingIp || 'Detecting...'), mono: true, box: 'metric-box-blue', icon: 'bi-globe2' },
    { label: t.isp || 'ISP / Provider', value: ipInfo?.isp || (t.broadbandIsp || 'Broadband'), box: 'metric-box-green', icon: 'bi-wifi' },
    { label: t.location || 'Location', value: `${ipInfo?.countryCode ? renderFlagHtml(ipInfo.countryCode, 'small') : ''}${escapeHtml(locationText)}`, raw: true, box: 'metric-box-amber', icon: 'bi-geo-alt-fill' },
    { label: 'ASN', value: ipInfo?.asn || '-', mono: true, box: 'metric-box-purple', icon: 'bi-diagram-3' },
    { label: t.timeZone || 'Time Zone', value: ipInfo?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone, box: 'metric-box-teal', icon: 'bi-clock' },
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
  const totalData = storageService.formatBytes((results.totalBytesDownloaded || 0) + (results.totalBytesUploaded || 0));

  const cards = [
    { label: `${t.download || 'Download'} (${t.avg || 'Avg'})`, val: `${storageService.formatSpeed(results.download, unit)} ${unit}`, box: 'metric-box-blue' },
    { label: `${t.download || 'Download'} (${t.peak || 'Peak'})`, val: `${dlPeak} ${unit}`, box: 'metric-box-teal' },
    { label: `${t.upload || 'Upload'} (${t.avg || 'Avg'})`, val: `${storageService.formatSpeed(results.upload, unit)} ${unit}`, box: 'metric-box-green' },
    { label: `${t.upload || 'Upload'} (${t.peak || 'Peak'})`, val: `${ulPeak} ${unit}`, box: 'metric-box-teal' },
    { label: t.ping || 'Ping', val: `${results.ping || 0} ms (min ${results.minPing || 0} / max ${results.maxPing || 0})`, box: 'metric-box-purple' },
    { label: t.jitter || 'Jitter', val: `${results.jitter || 0} ms`, box: 'metric-box-amber' },
    { label: t.stability || 'Stability', val: `${results.stability || 100}% (${results.stabilityRating || 'Good'})`, box: 'metric-box-green' },
    { label: t.totalData || 'Data Used', val: totalData, box: 'metric-box-rose' }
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

export function renderResultsPage(results, unit, t) {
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
              <strong class="ms-1">${escapeHtml(results.isp || 'Broadband')}</strong>
            </div>
          </div>
          <div class="col-md-3">
            <div class="border rounded p-2 bg-light">
              <span class="text-secondary">${escapeHtml(t.ipAddress || 'IP')}:</span>
              <strong class="ms-1 font-monospace">${escapeHtml(results.ip || 'Protected')}</strong>
            </div>
          </div>
          <div class="col-md-3">
            <div class="border rounded p-2 bg-light">
              <span class="text-secondary">ASN:</span>
              <strong class="ms-1 font-monospace">${escapeHtml(results.asn || 'AS-AUTO')}</strong>
            </div>
          </div>
          <div class="col-md-3">
            <div class="border rounded p-2 bg-light">
              <span class="text-secondary">${escapeHtml(t.server || 'Server')}:</span>
              <strong class="ms-1">${escapeHtml(results.server || 'Auto')}</strong>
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
      ${renderComparisonSection(results, unit, t, false)}
    </div>
  `;
}

export function renderComparisonSection(latestResult, unit, t, isStandalone = false) {
  const userDl = parseFloat(latestResult?.download) || 0;
  const userUl = parseFloat(latestResult?.upload) || 0;
  const userPing = parseFloat(latestResult?.ping) || 0;
  const hasResult = Boolean(latestResult && (userDl > 0 || userUl > 0));

  const dlDisplay = hasResult ? userDl : 92.5;
  const ulDisplay = hasResult ? userUl : 41.2;
  const pingDisplay = hasResult ? userPing : 22;

  const globalAvgDl = 92.5;
  const globalAvgUl = 41.2;

  const calcPercentile = (s) => {
    if (s <= 10) return 15;
    if (s <= 30) return 40;
    if (s <= 60) return 60;
    if (s <= 100) return 75;
    if (s <= 200) return 88;
    if (s <= 500) return 96;
    return 99;
  };
  const pct = calcPercentile(dlDisplay);

  const useCases = [
    { title: t.activityStreaming || '4K Video Streaming', req: '25+ Mbps Download', ok: dlDisplay >= 25, icon: 'bi-tv' },
    { title: t.activityGaming || 'Online Gaming', req: '< 35 ms Ping', ok: pingDisplay <= 35, icon: 'bi-controller' },
    { title: t.activityZoom || 'HD Video Calls', req: '10+ Mbps DL / 5+ Mbps UL', ok: dlDisplay >= 10 && ulDisplay >= 5, icon: 'bi-camera-video' },
    { title: t.activityDownloads || 'Cloud Backups', req: '25+ Mbps Upload', ok: ulDisplay >= 25, icon: 'bi-cloud-arrow-up' }
  ];

  const headingTag = isStandalone ? 'h1' : 'h2';

  return `
    <div class="card border card-accent-amber">
      <div class="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
        <div>
          <${headingTag} class="h5 fw-bold mb-0"><i class="bi bi-bar-chart-fill text-warning me-2" aria-hidden="true"></i>${escapeHtml(t.compareTitle || 'Speed Comparison')}</${headingTag}>
          <small class="text-secondary">${hasResult ? escapeHtml(t.compareSubtitle || 'Compared against global average speeds') : 'Showing global baseline until you run a test'}</small>
        </div>
        <span class="badge pill-amber px-3 py-2">
          ${hasResult ? `Faster than ${pct}% of tested connections` : 'Global Avg: 92.5 Mbps DL / 41.2 Mbps UL'}
        </span>
      </div>
      <div class="card-body">
        <div class="mb-3">
          <div class="d-flex justify-content-between small fw-semibold mb-1">
            <span class="text-primary">${escapeHtml(t.download || 'Download')}</span>
            <span>${storageService.formatSpeed(dlDisplay, unit)} ${escapeHtml(unit)} (Avg: ${storageService.formatSpeed(globalAvgDl, unit)} ${escapeHtml(unit)})</span>
          </div>
          <div class="progress benchmark-bar-wrap" style="height: 20px;">
            <div class="progress-bar bg-primary" style="width: ${Math.min(100, Math.max(5, (dlDisplay / 300) * 100))}%"></div>
            <div class="benchmark-avg-line" style="left: ${(globalAvgDl / 300) * 100}%;" title="Global Average"></div>
          </div>
        </div>

        <div class="mb-4">
          <div class="d-flex justify-content-between small fw-semibold mb-1">
            <span class="text-success">${escapeHtml(t.upload || 'Upload')}</span>
            <span>${storageService.formatSpeed(ulDisplay, unit)} ${escapeHtml(unit)} (Avg: ${storageService.formatSpeed(globalAvgUl, unit)} ${escapeHtml(unit)})</span>
          </div>
          <div class="progress benchmark-bar-wrap" style="height: 20px;">
            <div class="progress-bar bg-success" style="width: ${Math.min(100, Math.max(5, (ulDisplay / 150) * 100))}%"></div>
            <div class="benchmark-avg-line" style="left: ${(globalAvgUl / 150) * 100}%;" title="Global Average"></div>
          </div>
        </div>

        <div class="row g-2">
          ${useCases.map(u => `
            <div class="col-sm-6 col-lg-3">
              <div class="metric-box ${u.ok ? 'metric-box-green' : 'metric-box-amber'} d-flex flex-column justify-content-between">
                <div>
                  <div class="fw-semibold small text-dark"><i class="bi ${u.icon} me-1 metric-title" aria-hidden="true"></i>${escapeHtml(u.title)}</div>
                  <div class="text-secondary mt-1" style="font-size: 0.78rem;">${escapeHtml(u.req)}</div>
                </div>
                <div class="mt-2">
                  <span class="badge ${u.ok ? 'text-bg-success' : 'text-bg-warning'}">${u.ok ? (t.ready || 'Ready') : (t.limited || 'Limited')}</span>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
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
      <div class="card-header bg-white py-3">
        <h1 class="h4 fw-bold mb-1"><i class="bi bi-hdd-network-fill text-success me-2" aria-hidden="true"></i>${escapeHtml(t.globalRegionalServers || 'Test Server Locations')}</h1>
        <p class="small text-secondary mb-0">${escapeHtml(t.serversPageSubtitle || 'Select a server location for latency and route testing.')}</p>
      </div>
      <div class="card-body">
        <div class="row g-3">
          ${servers.map(s => {
            const isActive = selectedServer?.id === s.id;
            const dist = (ipInfo?.latitude && s.lat) ? `${getDistanceKm(ipInfo.latitude, ipInfo.longitude, s.lat, s.lon)} km` : '';
            return `
              <div class="col-md-6 col-lg-4">
                <div class="border rounded p-3 h-100 d-flex flex-column justify-content-between server-select-card ${isActive ? 'border-primary metric-box-blue' : 'bg-white'}" data-server-id="${escapeHtml(s.id)}">
                  <div>
                    <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                      <h2 class="h6 fw-bold mb-0">${renderFlagHtml(s.countryCode, 'small')}${escapeHtml(s.city)}, ${escapeHtml(s.country)}</h2>
                      <span class="badge pill-green">${escapeHtml(t.online || 'Online')}</span>
                    </div>
                    <p class="small text-secondary mb-2">${escapeHtml(s.sponsor)}</p>
                    ${dist ? `<p class="small text-primary mb-2">~${escapeHtml(dist)}</p>` : ''}
                  </div>
                  <button type="button" class="btn btn-sm ${isActive ? 'btn-primary' : 'btn-outline-primary'} select-server-btn" data-server-id="${escapeHtml(s.id)}">
                    ${isActive ? (t.currentlySelected || 'Selected') : (t.selectServer || 'Select Server')}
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

export function renderPerformanceDirectoryPage(state, t) {
  const q = (state.search || '').toLowerCase().trim();
  const tech = state.tech || 'All';
  const sortField = state.sortField || 'avgDownload';
  const sortOrder = state.sortOrder || 'desc';

  const list = ISP_DIRECTORY_DATA.filter(item => {
    const matchSearch = !q || item.name.toLowerCase().includes(q) || item.country.toLowerCase().includes(q);
    const matchTech = tech === 'All' || item.type.includes(tech);
    return matchSearch && matchTech;
  }).sort((a, b) => {
    const av = a[sortField];
    const bv = b[sortField];
    return sortOrder === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
  });

  const boxes = ['metric-box-blue', 'metric-box-green', 'metric-box-purple', 'metric-box-amber', 'metric-box-teal'];

  return `
    <div class="card border card-accent-blue">
      <div class="card-header bg-white py-3">
        <h1 class="h4 fw-bold mb-1"><i class="bi bi-speedometer text-primary me-2" aria-hidden="true"></i>${escapeHtml(t.directoryTitle || 'ISP Performance Directory')}</h1>
        <p class="small text-secondary mb-0">${escapeHtml(t.directoryMainLead || 'Reference broadband metrics and regional ISP benchmarks.')}</p>
      </div>
      <div class="card-body">
        <div class="row g-3 mb-4">
          ${PERFORMANCE_METRICS_INFO.map((m, i) => `
            <div class="col-md-4">
              <div class="metric-box ${boxes[i % boxes.length]}">
                <div class="fw-bold small metric-title">${escapeHtml(m.name)} (${escapeHtml(m.unit)})</div>
                <div class="small text-dark mt-1">${escapeHtml(m.description)}</div>
                <div class="small fw-semibold mt-1 text-secondary">Target: ${escapeHtml(m.goodRange)}</div>
              </div>
            </div>
          `).join('')}
        </div>

        <search class="row g-2 mb-3">
          <div class="col-md-7">
            <input type="search" class="form-control dir-search-input" placeholder="Search ISP or country..." value="${escapeHtml(state.search || '')}">
          </div>
          <div class="col-md-5">
            <select class="form-select dir-tech-select">
              <option value="All" ${tech === 'All' ? 'selected' : ''}>All Technologies</option>
              <option value="Fiber" ${tech === 'Fiber' ? 'selected' : ''}>Fiber (FTTH)</option>
              <option value="Cable" ${tech === 'Cable' ? 'selected' : ''}>Cable</option>
              <option value="Satellite" ${tech === 'Satellite' ? 'selected' : ''}>Satellite</option>
            </select>
          </div>
        </search>

        <div class="table-responsive">
          <table class="table table-hover align-middle">
            <thead class="table-light">
              <tr>
                <th scope="col">ISP</th>
                <th scope="col">Country</th>
                <th scope="col">Type</th>
                <th scope="col"><button type="button" class="btn btn-link btn-sm p-0 text-primary fw-bold text-decoration-none dir-sort-btn" data-field="avgDownload">Download (Mbps)</button></th>
                <th scope="col"><button type="button" class="btn btn-link btn-sm p-0 text-success fw-bold text-decoration-none dir-sort-btn" data-field="avgUpload">Upload (Mbps)</button></th>
                <th scope="col"><button type="button" class="btn btn-link btn-sm p-0 text-dark fw-bold text-decoration-none dir-sort-btn" data-field="avgPing">Ping (ms)</button></th>
                <th scope="col">Stability</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(row => `
                <tr>
                  <td class="fw-semibold">${escapeHtml(row.name)}</td>
                  <td>${renderFlagHtml(row.countryCode, 'small')}${escapeHtml(row.country)}</td>
                  <td><span class="badge ${row.type.includes('Fiber') ? 'pill-green' : row.type.includes('Satellite') ? 'pill-purple' : 'pill-blue'}">${escapeHtml(row.type)}</span></td>
                  <td class="font-monospace text-primary fw-semibold">${escapeHtml(row.avgDownload)}</td>
                  <td class="font-monospace text-success fw-semibold">${escapeHtml(row.avgUpload)}</td>
                  <td class="font-monospace">${escapeHtml(row.avgPing)}</td>
                  <td><span class="badge pill-teal">${escapeHtml(row.stabilityScore)}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <p class="small text-secondary mb-0 mt-2">${escapeHtml(METHODOLOGY_EXPLANATION?.summary || '')}</p>
      </div>
    </div>
  `;
}

export function renderGlobalIndexPage(state, t) {
  const indexType = state.indexType || 'fixed';
  const raw = indexType === 'fixed' ? FIXED_BROADBAND_RANKINGS : MOBILE_RANKINGS;
  const regions = ['All', ...new Set(raw.map(i => i.region).filter(Boolean))];
  const q = (state.search || '').toLowerCase().trim();
  const region = state.region || 'All';
  const sortField = state.sortField || 'rank';
  const sortOrder = state.sortOrder || 'asc';

  const list = raw.filter(item => {
    const matchSearch = !q || item.country.toLowerCase().includes(q) || (item.topIsp || '').toLowerCase().includes(q);
    const matchRegion = region === 'All' || item.region === region;
    return matchSearch && matchRegion;
  }).sort((a, b) => {
    const av = a[sortField];
    const bv = b[sortField];
    return sortOrder === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
  });

  return `
    <div class="card border card-accent-teal">
      <div class="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h1 class="h4 fw-bold mb-1"><i class="bi bi-globe-americas text-primary me-2" aria-hidden="true"></i>${escapeHtml(t.globalIndexTitle || 'Global Speed Index')}</h1>
          <p class="small text-secondary mb-0">Updated ${escapeHtml(GLOBAL_INDEX_METADATA.lastUpdated)}</p>
        </div>
        <div class="btn-group" role="group" aria-label="Index type">
          <button type="button" class="btn btn-sm ${indexType === 'fixed' ? 'btn-primary' : 'btn-outline-primary'} gi-type-btn" data-type="fixed">Fixed Broadband</button>
          <button type="button" class="btn btn-sm ${indexType === 'mobile' ? 'btn-primary' : 'btn-outline-primary'} gi-type-btn" data-type="mobile">Mobile</button>
        </div>
      </div>
      <div class="card-body">
        <search class="row g-2 mb-3">
          <div class="col-md-7">
            <input type="search" class="form-control gi-search-input" placeholder="Search country or ISP..." value="${escapeHtml(state.search || '')}">
          </div>
          <div class="col-md-5">
            <select class="form-select gi-region-select">
              ${regions.map(r => `<option value="${escapeHtml(r)}" ${r === region ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}
            </select>
          </div>
        </search>

        <div class="table-responsive">
          <table class="table table-hover align-middle">
            <thead class="table-light">
              <tr>
                <th scope="col"><button type="button" class="btn btn-link btn-sm p-0 text-dark fw-bold text-decoration-none gi-sort-btn" data-field="rank">Rank</button></th>
                <th scope="col">Country</th>
                <th scope="col"><button type="button" class="btn btn-link btn-sm p-0 text-primary fw-bold text-decoration-none gi-sort-btn" data-field="download">Download (Mbps)</button></th>
                <th scope="col"><button type="button" class="btn btn-link btn-sm p-0 text-success fw-bold text-decoration-none gi-sort-btn" data-field="upload">Upload (Mbps)</button></th>
                <th scope="col"><button type="button" class="btn btn-link btn-sm p-0 text-dark fw-bold text-decoration-none gi-sort-btn" data-field="latency">Latency (ms)</button></th>
                <th scope="col">Top ISP</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(row => {
                const rankCls = row.rank === 1 ? 'rank-gold' : row.rank === 2 ? 'rank-silver' : row.rank === 3 ? 'rank-bronze' : 'pill-blue';
                return `
                  <tr class="gi-country-row" data-code="${escapeHtml(row.code)}" style="cursor: pointer;">
                    <td><span class="badge ${rankCls}">#${escapeHtml(row.rank)}</span></td>
                    <td class="fw-semibold">${renderFlagHtml(row.code, 'small')}${escapeHtml(row.country)}</td>
                    <td class="font-monospace text-primary fw-semibold">${escapeHtml(row.download)}</td>
                    <td class="font-monospace text-success fw-semibold">${escapeHtml(row.upload)}</td>
                    <td class="font-monospace">${escapeHtml(row.latency)}</td>
                    <td class="small text-secondary">${escapeHtml(row.topIsp || '-')}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

export function renderAwardsPage(t) {
  const accents = ['card-accent-blue', 'card-accent-green', 'card-accent-purple', 'card-accent-amber', 'card-accent-teal'];
  return `
    <div class="card border card-accent-amber">
      <div class="card-header bg-white py-3">
        <h1 class="h4 fw-bold mb-1"><i class="bi bi-trophy-fill text-warning me-2" aria-hidden="true"></i>${escapeHtml(t.speedtestAwardsTitle || 'Speedtest Awards')}</h1>
        <p class="small text-secondary mb-0">${escapeHtml(SPEEDTEST_AWARDS_DATA.programOverview)}</p>
      </div>
      <div class="card-body">
        <div class="metric-box metric-box-amber small mb-4">
          <strong class="metric-title">Eligibility:</strong> <span class="text-dark">${escapeHtml(SPEEDTEST_AWARDS_DATA.eligibilityThreshold)}</span>
        </div>
        <div class="row g-3 mb-4">
          ${SPEEDTEST_AWARDS_DATA.categories.map((cat, idx) => `
            <div class="col-md-6">
              <div class="card border ${accents[idx % accents.length]} h-100">
                <div class="card-body">
                  <h2 class="h6 fw-bold mb-1">${escapeHtml(cat.title)}</h2>
                  <p class="small text-secondary mb-3">${escapeHtml(cat.description)}</p>
                  <div class="table-responsive">
                    <table class="table table-sm mb-0">
                      <thead class="table-light">
                        <tr><th scope="col">Region</th><th scope="col">Winner</th><th scope="col">Score</th></tr>
                      </thead>
                      <tbody>
                        ${cat.winners2026.map(w => `
                          <tr>
                            <td class="small">${escapeHtml(w.region)}</td>
                            <td class="fw-semibold small">${escapeHtml(w.winner)}</td>
                            <td class="font-monospace small text-primary fw-semibold">${escapeHtml(w.score)}</td>
                          </tr>
                        `).join('')}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          `).join('')}
        </div>

        <h2 class="h5 fw-bold mb-2">Methodology FAQ</h2>
        ${SPEEDTEST_AWARDS_DATA.methodologyFaq.map((f, i) => `
          <details class="clean-disclosure" ${i === 0 ? 'open' : ''}>
            <summary>${escapeHtml(f.q)}</summary>
            <div class="disclosure-body">${escapeHtml(f.a)}</div>
          </details>
        `).join('')}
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
