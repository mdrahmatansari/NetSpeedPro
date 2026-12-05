import { getTranslations, LANGUAGES } from './translations/i18n.js';
import { storageService } from './services/storage.js';
import { SpeedTestEngine } from './services/speedTestEngine.js';
import { exportService } from './services/exportService.js';
import { geoService } from './services/geoService.js';
import { serverService, DEFAULT_SERVERS } from './services/serverService.js';
import { SpeedometerGauge, LiveThroughputChart } from './ui/gauge.js';
import {
  escapeHtml,
  renderFlagHtml,
  renderConnectionInfoGrid,
  renderResultsPage,
  renderComparisonSection,
  renderDiagnosticsSection,
  renderHistorySection,
  renderServersPage,
  renderFaqSection,
  renderKeyTermsPage,
  renderGuidesPage,
  renderPerformanceDirectoryPage,
  renderGlobalIndexPage,
  renderAwardsPage,
  renderAboutPage,
  renderPrivacyPage,
  renderTermsPage,
  SEO_TOPIC_PAGES,
  renderHomeSeoToolsSection,
  renderTopicLandingPage
} from './ui/views.js';

const state = {
  settings: storageService.getSettings(),
  history: storageService.getHistory(),
  ipInfo: null,
  servers: DEFAULT_SERVERS,
  selectedServer: DEFAULT_SERVERS[0],
  activeTab: 'speedtest',
  guideSlug: null,
  topicKey: null,
  isTesting: false,
  testPhase: 'idle',
  currentSpeed: 0,
  livePing: 0,
  liveJitter: 0,
  liveLoadedPing: 0,
  livePacketLoss: null,
  livePeakSpeed: 0,
  liveBytesDownloaded: 0,
  liveBytesUploaded: 0,
  downloadSamples: [],
  uploadSamples: [],
  testResults: null,
  shareTargetResult: null,
  diagResults: null,
  isRunningDiag: false,
  historyState: { search: '', limit: 5 },
  faqState: { search: '', category: 'All', limit: 20 },
  homeFaqState: { search: '', category: 'All', limit: 6 },
  glossaryState: { search: '', letter: 'All', category: 'All' },
  guidesState: { search: '', category: 'All' },
  dirState: { search: '' },
  giState: { calcSpeedMbps: 100 },
  compareState: { category: 'All', planMbps: 0 }
};

let engine = null;
let gauge = null;
let chart = null;
let resultsChart = null;

function t() {
  return getTranslations(state.settings.language || 'en');
}

function parseRoute(pathname) {
  const clean = pathname ? pathname.replace(/\/+$/, '') || '/' : '/';
  if (clean === '/' || clean === '/speedtest' || clean === '/internet-speed-test') return { tab: 'speedtest', slug: null, topic: null };
  if (clean === '/wifi-speed-test') return { tab: 'topic', slug: null, topic: 'wifi-speed-test' };
  if (clean === '/ping-test') return { tab: 'topic', slug: null, topic: 'ping-test' };
  if (clean === '/broadband-speed-test') return { tab: 'topic', slug: null, topic: 'broadband-speed-test' };
  if (clean === '/mobile-speed-test') return { tab: 'topic', slug: null, topic: 'mobile-speed-test' };
  if (clean === '/results' || clean === '/result') return { tab: 'results', slug: null, topic: null };
  if (clean === '/history') return { tab: 'history', slug: null, topic: null };
  if (clean === '/diagnostics') return { tab: 'diagnostics', slug: null, topic: null };
  if (clean === '/compare') return { tab: 'compare', slug: null, topic: null };
  if (clean === '/servers') return { tab: 'servers', slug: null, topic: null };
  if (clean === '/key-terms') return { tab: 'key-terms', slug: null, topic: null };
  if (clean === '/guides') return { tab: 'guides', slug: null, topic: null };
  if (clean.startsWith('/guides/')) return { tab: 'guides', slug: clean.replace('/guides/', ''), topic: null };
  if (clean === '/speedtest-performance-directory' || clean === '/performance-directory' || clean === '/platforms') return { tab: 'performance-directory', slug: null, topic: null };
  if (clean === '/speedtest-global-index' || clean === '/global-index' || clean === '/calculator') return { tab: 'global-index', slug: null, topic: null };
  if (clean === '/speedtest-awards' || clean === '/awards' || clean === '/methodology') return { tab: 'speedtest-awards', slug: null, topic: null };
  if (clean === '/faq') return { tab: 'faq', slug: null, topic: null };
  if (clean === '/about') return { tab: 'about', slug: null, topic: null };
  if (clean === '/privacy') return { tab: 'privacy', slug: null, topic: null };
  if (clean === '/terms') return { tab: 'terms', slug: null, topic: null };
  return { tab: 'speedtest', slug: null, topic: null };
}

function getSeoMetaForRoute(tab, topicKey = null) {
  const dict = t();
  if (tab === 'topic' && topicKey && SEO_TOPIC_PAGES[topicKey]) {
    const p = SEO_TOPIC_PAGES[topicKey];
    return { title: p.title, description: p.description, path: p.path };
  }

  const map = {
    speedtest: {
      title: 'NetSpeedPro – Free Internet Speed Test, WiFi Speed Test & Ping Checker',
      description: 'Test your internet speed with NetSpeedPro. Check download speed, upload speed, ping, latency and network performance with our free online WiFi and broadband speed test.',
      path: '/'
    },
    results: {
      title: `${dict.resultsTitle || 'Speed Test Results'} | NetSpeedPro`,
      description: 'View detailed download speed, upload speed, ping latency, jitter, stability score, and export PDF/CSV reports.',
      path: '/results'
    },
    history: {
      title: `${dict.navHistory || 'Test History'} | NetSpeedPro`,
      description: 'Review your saved internet, WiFi, and broadband speed test history and export results.',
      path: '/history'
    },
    diagnostics: {
      title: `${dict.navDiagnostics || 'Network Diagnostics'} | NetSpeedPro`,
      description: 'Run quick browser network diagnostics for connectivity, HTTP round-trip latency, jitter, and bufferbloat.',
      path: '/diagnostics'
    },
    compare: {
      title: `${dict.navCompare || 'Speed Comparison'} | NetSpeedPro`,
      description: 'Compare your internet download and upload speed against global broadband averages for 4K streaming and gaming.',
      path: '/compare'
    },
    servers: {
      title: `${dict.navServers || 'Test Servers'} | NetSpeedPro`,
      description: 'Choose from regional and global speed test servers across India, Asia, Europe, and North America.',
      path: '/servers'
    },
    'key-terms': {
      title: `${dict.keyTermsTitle || 'Key Terms & Glossary'} | NetSpeedPro`,
      description: 'Learn networking key terms including bandwidth, Mbps vs MB/s, ping, jitter, bufferbloat, 5G, and WiFi bands.',
      path: '/key-terms'
    },
    guides: {
      title: `${dict.guidesTitle || 'Guides & Tutorials'} | NetSpeedPro`,
      description: 'Step-by-step guides to improve WiFi speed, lower gaming ping, and troubleshoot slow broadband.',
      path: '/guides'
    },
    'performance-directory': {
      title: '10-Site Speed Test Platform Comparison | NetSpeedPro',
      description: 'Compare Speedtest.net, Fast.com, Cloudflare Speed Test, Google Speed Test, M-Lab, Opensignal, Meteor, TestMy.net, nPerf, and SpeedOf.Me.',
      path: '/speedtest-performance-directory'
    },
    'global-index': {
      title: 'Test Analytics & Speed Calculator | NetSpeedPro',
      description: 'Personal speed test history averages and exact file transfer time calculator.',
      path: '/speedtest-global-index'
    },
    'speedtest-awards': {
      title: 'How Speed Tests Work & Methodology | NetSpeedPro',
      description: 'Learn how Cloudflare Edge, M-Lab NDT7, and multi-stream HTTP tests measure throughput and latency.',
      path: '/speedtest-awards'
    },
    faq: {
      title: `${dict.navFAQ || 'FAQ'} | NetSpeedPro`,
      description: 'Answers to 115+ frequently asked questions about internet speed testing, WiFi, ping, and broadband.',
      path: '/faq'
    },
    about: {
      title: `${dict.navAbout || 'About'} | NetSpeedPro`,
      description: 'Learn how NetSpeedPro measures download throughput, upload speed, ping, and jitter in your browser.',
      path: '/about'
    },
    privacy: {
      title: 'Privacy Policy | NetSpeedPro',
      description: 'NetSpeedPro privacy practices and local browser storage information.',
      path: '/privacy'
    },
    terms: {
      title: 'Terms of Use | NetSpeedPro',
      description: 'NetSpeedPro terms of use and network speed test accuracy guidelines.',
      path: '/terms'
    }
  };
  return map[tab] || map.speedtest;
}

function updateDocumentSeo(tab, topicKey = null) {
  const meta = getSeoMetaForRoute(tab, topicKey);
  document.title = meta.title;
  const descEl = document.querySelector('meta[name="description"]');
  if (descEl) descEl.setAttribute('content', meta.description);
  const canonEl = document.querySelector('link[rel="canonical"]');
  if (canonEl) canonEl.setAttribute('href', `https://netspeedpro.app${meta.path}`);
}

function navigateTo(path, push = true) {
  const parsed = parseRoute(path);
  state.activeTab = parsed.tab;
  state.guideSlug = parsed.slug;
  state.topicKey = parsed.topic;

  if (push && window.location.pathname !== path) {
    window.history.pushState({ path }, '', path);
  }

  updateDocumentSeo(state.activeTab, state.topicKey);
  renderActiveView();
  updateNavActiveState();
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Collapse mobile navbar if open
  const navCollapse = document.getElementById('mainNavbar');
  if (navCollapse && navCollapse.classList.contains('show')) {
    bootstrap.Collapse.getOrCreateInstance(navCollapse).hide();
  }
}

function updateNavActiveState() {
  document.querySelectorAll('.navbar .nav-link[data-nav]').forEach(el => {
    const isActive = el.dataset.nav === state.activeTab;
    el.classList.toggle('active', isActive);
    if (isActive) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
}

function applyTranslations() {
  const dict = t();
  const langCode = state.settings.language || 'en';
  const isRtl = ['ar', 'ur', 'fa', 'he'].includes(langCode);
  document.documentElement.setAttribute('lang', langCode);
  document.documentElement.setAttribute('dir', isRtl ? 'rtl' : 'ltr');

  const langObj = LANGUAGES.find(l => l.code === langCode) || LANGUAGES[0];
  document.getElementById('current-lang-label').textContent = langObj.short;

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el && val) el.textContent = val;
  };

  setText('nav-link-speedtest', dict.navSpeedTest);
  setText('nav-link-history', dict.navHistory);
  setText('nav-link-diagnostics', dict.navDiagnostics);
  setText('nav-link-compare', dict.navCompare);
  setText('nav-link-servers', dict.navServers);
  setText('nav-link-more', dict.navMore);
  setText('menu-hdr-learn', dict.navLearn);
  setText('menu-key-terms', dict.keyTermsTitle);
  setText('menu-guides', dict.guidesTitle);
  setText('menu-hdr-tools', dict.navTools);
  setText('menu-hdr-support', dict.navSupport);
  setText('menu-faq', dict.navFAQ);
  setText('menu-about', dict.navAbout);
  setText('nav-settings-label', dict.settings);

  setText('hero-title', dict.heroTitle);
  setText('hero-subtitle', dict.heroSubtitle);
  setText('start-test-btn-label', state.testPhase === 'complete' ? dict.testAgain : dict.startTest);
  setText('stop-test-btn-label', dict.stopTest);
  setText('metric-label-download', dict.download);
  setText('metric-label-upload', dict.upload);
  setText('metric-label-ping', dict.ping);
  setText('metric-label-jitter', dict.jitter);
  setText('live-graph-title', dict.liveGraph);
  setText('live-graph-sub', dict.liveGraphSub);
  setText('legend-dl', dict.download);
  setText('legend-ul', dict.upload);
  setText('server-card-heading', dict.server);
  setText('server-auto-badge', dict.autoServer);
  setText('change-server-label', dict.changeServer);
  setText('settingsModalTitle', dict.settings);
  setText('set-unit-label', dict.units);
  setText('set-duration-label', dict.duration);
  setText('set-lang-label', dict.currentLanguage);
  setText('settings-clear-history-btn', dict.clearHistory);
  setText('footer-desc', dict.footerDesc);

  document.querySelectorAll('.unit-label').forEach(el => {
    el.textContent = state.settings.unit || 'Mbps';
  });

  updateDocumentSeo(state.activeTab, state.topicKey);
}

function updateLiveMetricsUI() {
  const dict = t();
  const unit = state.settings.unit || 'Mbps';
  const phaseBadge = document.getElementById('test-phase-badge');
  const statusText = document.getElementById('test-status-text');
  const dlEl = document.getElementById('live-dl-value');
  const ulEl = document.getElementById('live-ul-value');
  const pingEl = document.getElementById('live-ping-value');
  const jitterEl = document.getElementById('live-jitter-value');

  const phaseLabels = {
    idle: ['Ready', dict.browserTested || 'Ready to test', 'pill-blue'],
    connecting: ['Connecting', dict.phaseConnecting || 'Connecting to test endpoint...', 'pill-amber'],
    ping: ['Ping', dict.phasePing || 'Measuring latency and jitter...', 'pill-purple'],
    download: ['Download', dict.phaseDownload || 'Measuring download speed...', 'pill-blue'],
    upload: ['Upload', dict.phaseUpload || 'Measuring upload speed...', 'pill-green'],
    stability: ['Analyzing', dict.phaseStability || 'Calculating connection stability...', 'pill-teal'],
    complete: ['Complete', dict.phaseComplete || 'Speed test complete', 'pill-green'],
    error: ['Error', 'Test could not be completed', 'pill-rose']
  };

  const [badgeTxt, statusMsg, badgePill] = phaseLabels[state.testPhase] || phaseLabels.idle;
  phaseBadge.textContent = badgeTxt;
  phaseBadge.className = `badge ${badgePill} fw-semibold px-3 py-2`;
  statusText.textContent = statusMsg;

  const dlVal = state.testResults?.download ?? (state.testPhase === 'download' ? state.currentSpeed : (state.downloadSamples.at(-1)?.speed || 0));
  const ulVal = state.testResults?.upload ?? (state.testPhase === 'upload' ? state.currentSpeed : (state.uploadSamples.at(-1)?.speed || 0));

  dlEl.textContent = dlVal > 0 ? storageService.formatSpeed(dlVal, unit) : '--';
  ulEl.textContent = ulVal > 0 ? storageService.formatSpeed(ulVal, unit) : '--';
  pingEl.textContent = state.livePing > 0 ? String(state.livePing) : '--';
  jitterEl.textContent = state.liveJitter > 0 ? String(state.liveJitter) : '--';

  const loadedPingEl = document.getElementById('live-loaded-ping-value');
  const lossEl = document.getElementById('live-packet-loss-value');
  const peakEl = document.getElementById('live-peak-value');
  const dataUsedEl = document.getElementById('live-data-used-value');
  if (loadedPingEl) {
    loadedPingEl.textContent = state.liveLoadedPing > 0 ? `${state.liveLoadedPing} ms` : '--';
  }
  if (lossEl) {
    lossEl.textContent = state.livePacketLoss !== null ? `${state.livePacketLoss}%` : '--';
  }
  if (peakEl) {
    const pVal = state.testResults?.downloadPeak || state.livePeakSpeed || 0;
    peakEl.textContent = pVal > 0 ? `${storageService.formatSpeed(pVal, unit)} ${unit}` : '--';
  }
  if (dataUsedEl) {
    const totalB = (state.testResults?.totalBytesDownloaded || state.liveBytesDownloaded || 0)
      + (state.testResults?.totalBytesUploaded || state.liveBytesUploaded || 0);
    dataUsedEl.textContent = storageService.formatBytes(totalB);
  }

  document.getElementById('start-test-btn').classList.toggle('d-none', state.isTesting);
  document.getElementById('stop-test-btn').classList.toggle('d-none', !state.isTesting);
  document.getElementById('start-test-btn-label').textContent = state.testPhase === 'complete' ? (dict.testAgain || 'Test Again') : (dict.startTest || 'Start Speed Test');

  const serverLabel = state.selectedServer ? state.selectedServer.city : 'Auto';
  const ispLabel = state.ipInfo?.companyName || state.ipInfo?.isp || 'Detecting...';
  document.getElementById('live-server-isp-summary').textContent = `Server: ${serverLabel} | Provider: ${ispLabel}`;

  if (gauge) {
    gauge.update({ speed: state.currentSpeed, phase: state.testPhase, unit });
  }

  const graphSection = document.getElementById('live-graph-section');
  if (state.isTesting || state.downloadSamples.length > 0 || state.uploadSamples.length > 0) {
    graphSection.classList.remove('d-none');
    if (chart) chart.update(state.downloadSamples, state.uploadSamples, unit);
  } else {
    graphSection.classList.add('d-none');
  }
}

function renderServerAndConnectionCards() {
  const dict = t();
  const s = state.selectedServer || DEFAULT_SERVERS[0];
  document.getElementById('selected-server-name').textContent = s.name;
  document.getElementById('selected-server-sponsor').textContent = s.sponsor;
  document.getElementById('selected-server-loc').textContent = `${s.city}, ${s.country}`;

  const pingWrap = document.getElementById('selected-server-ping-wrap');
  if (state.livePing > 0) {
    pingWrap.classList.remove('d-none');
    document.getElementById('selected-server-ping').textContent = `${state.livePing} ms`;
  } else {
    pingWrap.classList.add('d-none');
  }

  document.getElementById('connection-info-grid').innerHTML = renderConnectionInfoGrid(state.ipInfo, dict);
}

function renderActiveView() {
  document.querySelectorAll('.app-view').forEach(sec => sec.classList.add('d-none'));
  const targetEl = document.getElementById(`view-${state.activeTab}`);
  if (targetEl) targetEl.classList.remove('d-none');

  const dict = t();
  const unit = state.settings.unit || 'Mbps';
  const latest = state.testResults || state.history[0] || null;

  if (state.activeTab === 'speedtest') {
    updateLiveMetricsUI();
    renderServerAndConnectionCards();
    document.getElementById('home-comparison-container').innerHTML = renderComparisonSection(latest, unit, dict, false, state.compareState, state.history);
    document.getElementById('home-diagnostics-container').innerHTML = renderDiagnosticsSection(state.diagResults, state.isRunningDiag, dict, false);
    document.getElementById('home-history-container').innerHTML = renderHistorySection(state.history, state.historyState, unit, dict, false);
    document.getElementById('home-seo-tools-container').innerHTML = renderHomeSeoToolsSection();
    document.getElementById('home-faq-container').innerHTML = renderFaqSection(state.homeFaqState, dict, false);
  } else if (state.activeTab === 'topic') {
    targetEl.innerHTML = renderTopicLandingPage(state.topicKey);
  } else if (state.activeTab === 'results') {
    const activeResult = state.testResults || state.history[0] || null;
    targetEl.innerHTML = renderResultsPage(activeResult, unit, dict, state.compareState, state.history);
    const resCanvas = document.getElementById('results-graph-canvas');
    if (resCanvas && activeResult?.samples) {
      resultsChart = new LiveThroughputChart(resCanvas);
      resultsChart.update(activeResult.samples.download || [], activeResult.samples.upload || [], unit);
    }
  } else if (state.activeTab === 'history') {
    targetEl.innerHTML = renderHistorySection(state.history, { ...state.historyState, limit: 50 }, unit, dict, true);
  } else if (state.activeTab === 'diagnostics') {
    targetEl.innerHTML = renderDiagnosticsSection(state.diagResults, state.isRunningDiag, dict, true);
  } else if (state.activeTab === 'compare') {
    targetEl.innerHTML = renderComparisonSection(latest, unit, dict, true, state.compareState, state.history);
  } else if (state.activeTab === 'servers') {
    targetEl.innerHTML = renderServersPage(state.servers, state.selectedServer, state.ipInfo, dict);
  } else if (state.activeTab === 'key-terms') {
    targetEl.innerHTML = renderKeyTermsPage(state.glossaryState, dict);
  } else if (state.activeTab === 'guides') {
    targetEl.innerHTML = renderGuidesPage(state.guidesState, state.guideSlug, dict);
  } else if (state.activeTab === 'performance-directory') {
    targetEl.innerHTML = renderPerformanceDirectoryPage(state.dirState);
  } else if (state.activeTab === 'global-index') {
    targetEl.innerHTML = renderGlobalIndexPage(state.giState, dict, state.history, unit);
  } else if (state.activeTab === 'speedtest-awards') {
    targetEl.innerHTML = renderAwardsPage();
  } else if (state.activeTab === 'faq') {
    targetEl.innerHTML = renderFaqSection(state.faqState, dict, true);
  } else if (state.activeTab === 'about') {
    targetEl.innerHTML = renderAboutPage(dict);
  } else if (state.activeTab === 'privacy') {
    targetEl.innerHTML = renderPrivacyPage(dict);
  } else if (state.activeTab === 'terms') {
    targetEl.innerHTML = renderTermsPage(dict);
  }
}

function startSpeedTest() {
  if (state.isTesting) return;
  document.getElementById('test-error-alert').classList.add('d-none');

  state.isTesting = true;
  state.testPhase = 'connecting';
  state.currentSpeed = 0;
  state.livePing = 0;
  state.liveJitter = 0;
  state.liveLoadedPing = 0;
  state.livePacketLoss = null;
  state.livePeakSpeed = 0;
  state.liveBytesDownloaded = 0;
  state.liveBytesUploaded = 0;
  state.downloadSamples = [];
  state.uploadSamples = [];
  state.testResults = null;
  updateLiveMetricsUI();

  engine = new SpeedTestEngine({
    duration: state.settings.duration || 10,
    parallelStreams: state.settings.parallelStreams || 6,
    server: state.selectedServer,
    onPhaseChange: (phase) => {
      state.testPhase = phase;
      updateLiveMetricsUI();
    },
    onProgress: (data) => {
      if (data.phase === 'ping') {
        if (typeof data.currentPing === 'number') state.livePing = data.currentPing;
        if (typeof data.currentJitter === 'number') state.liveJitter = data.currentJitter;
        if (typeof data.packetLoss === 'number') state.livePacketLoss = data.packetLoss;
      } else if (data.phase === 'download') {
        state.currentSpeed = data.currentSpeed;
        if (typeof data.peakSpeed === 'number') state.livePeakSpeed = Math.max(state.livePeakSpeed, data.peakSpeed);
        if (typeof data.loadedPing === 'number') state.liveLoadedPing = data.loadedPing;
        if (typeof data.bytesTransferred === 'number') state.liveBytesDownloaded = data.bytesTransferred;
        state.downloadSamples.push({ time: data.elapsed ?? state.downloadSamples.length * 0.08, speed: data.currentSpeed });
      } else if (data.phase === 'upload') {
        state.currentSpeed = data.currentSpeed;
        if (typeof data.peakSpeed === 'number') state.livePeakSpeed = Math.max(state.livePeakSpeed, data.peakSpeed);
        if (typeof data.loadedPing === 'number') state.liveLoadedPing = data.loadedPing;
        if (typeof data.bytesTransferred === 'number') state.liveBytesUploaded = data.bytesTransferred;
        state.uploadSamples.push({ time: data.elapsed ?? state.uploadSamples.length * 0.1, speed: data.currentSpeed });
      }
      updateLiveMetricsUI();
    },
    onComplete: (results) => {
      state.isTesting = false;
      state.testPhase = 'complete';
      state.currentSpeed = results.download;
      state.livePing = results.ping;
      state.liveJitter = results.jitter;

      const fullResult = {
        ...results,
        formattedDate: new Intl.DateTimeFormat(undefined, {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }).format(new Date()),
        isp: state.ipInfo?.isp || 'Unknown ISP',
        ip: state.ipInfo?.ip || 'Unavailable',
        asn: state.ipInfo?.asn || '-',
        httpProtocol: state.ipInfo?.httpProtocol || '-',
        tlsVersion: state.ipInfo?.tlsVersion || '-',
        coloLabel: state.ipInfo?.coloLabel || '-',
        location: [state.ipInfo?.city, state.ipInfo?.region, state.ipInfo?.country].filter(Boolean).join(', ') || 'Unavailable',
        server: results.endpointUsed || (state.selectedServer ? `${state.selectedServer.name} (${state.selectedServer.city})` : 'Cloudflare Edge')
      };
      state.livePacketLoss = results.packetLoss ?? 0;
      state.liveLoadedPing = Math.max(results.downloadLoadedPing || 0, results.uploadLoadedPing || 0);
      state.testResults = fullResult;

      if (state.settings.saveHistory) {
        state.history = storageService.saveHistory(fullResult);
      }
      navigateTo('/results');
    },
    onError: (msg) => {
      state.isTesting = false;
      state.testPhase = 'error';
      document.getElementById('error-alert-message').textContent = msg;
      document.getElementById('test-error-alert').classList.remove('d-none');
      document.getElementById('test-error-alert').classList.add('d-flex');
      updateLiveMetricsUI();
    }
  });

  engine.start();
}

function stopSpeedTest() {
  if (engine) engine.stop();
  state.isTesting = false;
  state.testPhase = 'idle';
  state.currentSpeed = 0;
  updateLiveMetricsUI();
}

async function runDiagnostics() {
  if (state.isRunningDiag) return;
  state.isRunningDiag = true;
  renderActiveView();

  const dict = t();
  const tests = [];
  const online = navigator.onLine;
  tests.push({
    name: dict.testGateway || 'Network Connectivity',
    status: online ? 'excellent' : 'poor',
    metric: online ? (dict.online || 'Online') : (dict.offline || 'Offline'),
    description: dict.testGatewayDesc || 'Browser internet connectivity status'
  });

  // Run 5 real sequential RTT probes to measure actual HTTP latency and live jitter
  const rtts = [];
  for (let i = 0; i < 5; i++) {
    const t0 = performance.now();
    try {
      const res = await fetch(`/api/speedtest/ping?t=${Date.now()}_${i}`, { cache: 'no-store' });
      if (res.ok) rtts.push(Math.max(1, Math.round(performance.now() - t0)));
    } catch {}
  }

  if (rtts.length > 0) {
    const avgRtt = Math.round(rtts.reduce((a, b) => a + b, 0) / rtts.length);
    let jitterSum = 0;
    for (let i = 1; i < rtts.length; i++) jitterSum += Math.abs(rtts[i] - rtts[i - 1]);
    const liveJitter = rtts.length > 1 ? Math.round((jitterSum / (rtts.length - 1)) * 10) / 10 : 0;

    tests.push({
      name: dict.testHttp || 'Server HTTP Round-Trip',
      status: avgRtt < 40 ? 'excellent' : avgRtt < 90 ? 'good' : 'fair',
      metric: `${avgRtt} ms`,
      description: dict.testHttpDesc || 'Average latency across 5 live probes to test endpoint'
    });

    tests.push({
      name: dict.testJitter || 'Jitter Variance',
      status: liveJitter <= 8 ? 'excellent' : liveJitter <= 20 ? 'good' : 'fair',
      metric: `${liveJitter} ms`,
      description: dict.testJitterDesc || 'Live variation between consecutive probe round-trip times'
    });
  } else {
    tests.push({
      name: dict.testHttp || 'Server HTTP Round-Trip',
      status: 'poor',
      metric: 'Unreachable',
      description: dict.testHttpDesc || 'Response latency to backend test endpoint'
    });
    tests.push({
      name: dict.testJitter || 'Jitter Variance',
      status: 'poor',
      metric: 'Unreachable',
      description: dict.testJitterDesc || 'Could not measure jitter while server is unreachable'
    });
  }

  const secure = window.location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(window.location.hostname);
  tests.push({
    name: dict.testSecurity || 'Secure Context (HTTPS/Local)',
    status: secure ? 'excellent' : 'fair',
    metric: secure ? 'Verified' : 'HTTP',
    description: dict.testSecurityDesc || 'Encrypted browser transfer environment'
  });

  const latest = state.testResults || state.history[0];
  if (typeof latest?.bufferbloat === 'number') {
    const bb = latest.bufferbloat;
    tests.push({
      name: dict.testBufferbloat || 'Loaded Latency (Bufferbloat)',
      status: bb <= 15 ? 'excellent' : bb <= 35 ? 'good' : 'fair',
      metric: `+${bb} ms`,
      description: dict.testBufferbloatDesc || 'Measured latency increase under download load from latest test'
    });
  } else {
    tests.push({
      name: dict.testBufferbloat || 'Loaded Latency (Bufferbloat)',
      status: 'info',
      metric: 'Run speed test',
      description: dict.testBufferbloatDesc || 'Requires an active download speed test to measure loaded latency'
    });
  }

  state.diagResults = tests;
  state.isRunningDiag = false;
  renderActiveView();
}

function renderLanguageMenus(search = '') {
  const q = search.toLowerCase().trim();
  const filtered = LANGUAGES.filter(l =>
    !q || l.label.toLowerCase().includes(q) || l.native.toLowerCase().includes(q) || l.code.toLowerCase().includes(q)
  );

  const listEl = document.getElementById('lang-list-container');
  listEl.innerHTML = filtered.map(l => `
    <button type="button" class="lang-item-btn ${l.code === state.settings.language ? 'active' : ''}" data-lang="${escapeHtml(l.code)}">
      <span>${escapeHtml(l.native)} <small class="text-secondary">(${escapeHtml(l.label)})</small></span>
      <span class="small font-monospace">${escapeHtml(l.short)}</span>
    </button>
  `).join('') || '<div class="small text-secondary p-2">No language found</div>';

  const selectEl = document.getElementById('setting-lang-select');
  if (selectEl.options.length === 0) {
    selectEl.innerHTML = LANGUAGES.map(l =>
      `<option value="${escapeHtml(l.code)}">${escapeHtml(l.native)} (${escapeHtml(l.label)})</option>`
    ).join('');
  }
  selectEl.value = state.settings.language;
}

function renderServerModalList() {
  const q = (document.getElementById('server-search-input').value || '').toLowerCase().trim();

  const filtered = state.servers.filter(s => {
    return !q || s.name.toLowerCase().includes(q) || s.city.toLowerCase().includes(q) || (s.country || '').toLowerCase().includes(q) || s.sponsor.toLowerCase().includes(q);
  });

  const container = document.getElementById('server-modal-list');
  container.innerHTML = filtered.map(s => {
    const active = state.selectedServer?.id === s.id;
    const isOnline = s.status === 'online';
    const badgeLabel = typeof s.pingMs === 'number' ? `${s.pingMs} ms` : (isOnline ? 'Online' : 'Offline');
    return `
      <button type="button" class="list-group-item list-group-item-action d-flex justify-content-between align-items-center ${active ? 'active' : ''}" data-modal-server-id="${escapeHtml(s.id)}">
        <div>
          <div class="fw-semibold">${s.countryCode ? renderFlagHtml(s.countryCode, 'small') : ''}${escapeHtml(s.name)} <small class="${active ? 'text-white-50' : 'text-secondary'}">(${escapeHtml(s.city)})</small></div>
          <div class="small ${active ? 'text-white-50' : 'text-secondary'} font-monospace">${escapeHtml(s.sponsor)}</div>
        </div>
        <span class="badge ${active ? 'text-bg-light text-primary' : (isOnline ? 'pill-green' : 'pill-rose')}">${escapeHtml(badgeLabel)}</span>
      </button>
    `;
  }).join('') || '<div class="p-3 text-secondary small">No live endpoints found.</div>';
}

function openShareModal(result) {
  if (!result) return;
  state.shareTargetResult = result;
  const unit = state.settings.unit || 'Mbps';
  document.getElementById('share-date-text').textContent = result.formattedDate || new Date().toLocaleDateString();
  document.getElementById('share-dl-val').textContent = storageService.formatSpeed(result.download, unit);
  document.getElementById('share-ul-val').textContent = storageService.formatSpeed(result.upload, unit);
  document.getElementById('share-ping-val').textContent = String(result.ping || 0);
  document.getElementById('share-meta-text').textContent = `Jitter: ${result.jitter || 0} ms | ISP: ${result.isp || 'Broadband'} | Server: ${result.server || 'Auto'}`;
  document.getElementById('share-copy-label').textContent = 'Copy Result Summary';
  bootstrap.Modal.getOrCreateInstance(document.getElementById('shareModal')).show();
}

function syncSettingsModalUI() {
  document.querySelectorAll('.unit-btn').forEach(btn => {
    const active = btn.dataset.unit === state.settings.unit;
    btn.classList.toggle('btn-primary', active);
    btn.classList.toggle('btn-outline-primary', !active);
  });
  document.getElementById('setting-duration-select').value = String(state.settings.duration || 10);
  document.getElementById('setting-streams-select').value = String(state.settings.parallelStreams || 6);
  document.getElementById('setting-save-history').checked = Boolean(state.settings.saveHistory);
  document.getElementById('setting-lang-select').value = state.settings.language || 'en';
}

function setLanguage(code) {
  state.settings = storageService.saveSettings({ language: code });
  applyTranslations();
  renderLanguageMenus(document.getElementById('lang-search-input').value);
  renderActiveView();
}

function bindEvents() {
  // SPA navigation links
  document.addEventListener('click', async (e) => {
    const routeLink = e.target.closest('a[data-route]');
    if (routeLink) {
      e.preventDefault();
      navigateTo(routeLink.getAttribute('data-route'));
      return;
    }

    const langBtn = e.target.closest('.lang-item-btn[data-lang]');
    if (langBtn) {
      setLanguage(langBtn.dataset.lang);
      const dd = bootstrap.Dropdown.getInstance(document.getElementById('langDropdownBtn'));
      if (dd) dd.hide();
      return;
    }

    const modalServerBtn = e.target.closest('[data-modal-server-id]');
    if (modalServerBtn) {
      const found = state.servers.find(s => s.id === modalServerBtn.dataset.modalServerId);
      if (found) {
        state.selectedServer = found;
        state.settings = storageService.saveSettings({ serverId: found.id });
        renderServerAndConnectionCards();
        updateLiveMetricsUI();
        bootstrap.Modal.getOrCreateInstance(document.getElementById('serverModal')).hide();
      }
      return;
    }

    if (e.target.closest('.run-diagnostics-btn')) {
      runDiagnostics();
      return;
    }

    if (e.target.closest('.history-export-csv')) {
      exportService.exportToCsv(state.history);
      return;
    }
    if (e.target.closest('.history-export-json')) {
      exportService.exportToJson(state.history);
      return;
    }
    if (e.target.closest('.history-clear-all')) {
      if (confirm(t().confirmClearHistory || 'Delete all saved speed test history?')) {
        state.history = storageService.clearHistory();
        renderActiveView();
      }
      return;
    }
    if (e.target.closest('.history-load-more')) {
      state.historyState.limit += 10;
      renderActiveView();
      return;
    }

    const delBtn = e.target.closest('.history-delete-item');
    if (delBtn) {
      state.history = storageService.deleteHistoryItem(delBtn.dataset.id);
      renderActiveView();
      return;
    }
    const pdfBtn = e.target.closest('.history-pdf-item');
    if (pdfBtn) {
      const item = state.history.find(h => h.id === pdfBtn.dataset.id);
      if (item) exportService.exportToPdf(item);
      return;
    }
    const viewItemBtn = e.target.closest('.history-view-item');
    if (viewItemBtn) {
      const item = state.history.find(h => h.id === viewItemBtn.dataset.id);
      if (item) {
        state.testResults = item;
        navigateTo('/results');
      }
      return;
    }
    const shareItemBtn = e.target.closest('.history-share-item');
    if (shareItemBtn) {
      const item = state.history.find(h => h.id === shareItemBtn.dataset.id);
      if (item) openShareModal(item);
      return;
    }

    if (e.target.closest('.results-go-home-btn')) {
      navigateTo('/');
      return;
    }
    if (e.target.closest('.topic-start-test-btn')) {
      navigateTo('/');
      startSpeedTest();
      return;
    }
    if (e.target.closest('#res-retest-btn')) {
      navigateTo('/');
      startSpeedTest();
      return;
    }
    if (e.target.closest('#res-share-btn')) {
      const activeResult = state.testResults || state.history[0];
      if (activeResult) openShareModal(activeResult);
      return;
    }
    if (e.target.closest('#res-pdf-btn')) {
      const activeResult = state.testResults || state.history[0];
      if (activeResult) exportService.exportToPdf(activeResult);
      return;
    }
    if (e.target.closest('#res-csv-btn')) {
      const activeResult = state.testResults || state.history[0];
      if (activeResult) exportService.exportToCsv(activeResult);
      return;
    }
    if (e.target.closest('#res-json-btn')) {
      const activeResult = state.testResults || state.history[0];
      if (activeResult) exportService.exportToJson(activeResult);
      return;
    }

    const serverCardBtn = e.target.closest('.select-server-btn, .server-select-card');
    if (serverCardBtn && state.activeTab === 'servers') {
      const sid = serverCardBtn.dataset.serverId;
      const found = state.servers.find(s => s.id === sid);
      if (found) {
        state.selectedServer = found;
        state.settings = storageService.saveSettings({ serverId: found.id });
        navigateTo('/');
      }
      return;
    }

    const letterBtn = e.target.closest('.glossary-letter-btn');
    if (letterBtn) {
      state.glossaryState.letter = letterBtn.dataset.letter;
      renderActiveView();
      return;
    }

    const guideOpenBtn = e.target.closest('.guide-open-btn');
    if (guideOpenBtn) {
      navigateTo(`/guides/${guideOpenBtn.dataset.slug}`);
      return;
    }
    if (e.target.closest('.guide-back-btn')) {
      navigateTo('/guides');
      return;
    }

    if (e.target.closest('.faq-load-more')) {
      if (state.activeTab === 'faq') state.faqState.limit += 20;
      else state.homeFaqState.limit += 10;
      renderActiveView();
      return;
    }

    const compareCatBtn = e.target.closest('.compare-filter-btn');
    if (compareCatBtn) {
      state.compareState.category = compareCatBtn.dataset.compareCat || 'All';
      renderActiveView();
      return;
    }

    if (e.target.closest('.refresh-servers-btn')) {
      const btn = e.target.closest('.refresh-servers-btn');
      btn.disabled = true;
      state.servers = await serverService.discoverRealServers(state.ipInfo);
      const match = state.servers.find(s => s.id === state.selectedServer?.id) || state.servers[0];
      if (match) state.selectedServer = match;
      renderActiveView();
      return;
    }
  });

  // Dynamic view search & filter inputs
  document.addEventListener('input', (e) => {
    if (e.target.classList.contains('history-search-input')) {
      state.historyState.search = e.target.value;
      renderActiveView();
      const input = document.querySelector('.history-search-input');
      if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
    } else if (e.target.classList.contains('faq-search-input')) {
      state.faqState.search = e.target.value;
      renderActiveView();
      const input = document.querySelector('.faq-search-input');
      if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
    } else if (e.target.classList.contains('glossary-search-input')) {
      state.glossaryState.search = e.target.value;
      renderActiveView();
      const input = document.querySelector('.glossary-search-input');
      if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
    } else if (e.target.classList.contains('guides-search-input')) {
      state.guidesState.search = e.target.value;
      renderActiveView();
      const input = document.querySelector('.guides-search-input');
      if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
    } else if (e.target.classList.contains('dir-search-input')) {
      state.dirState.search = e.target.value;
      renderActiveView();
      const input = document.querySelector('.dir-search-input');
      if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
    } else if (e.target.classList.contains('calc-speed-input')) {
      state.giState.calcSpeedMbps = e.target.value;
      renderActiveView();
      const input = document.querySelector('.calc-speed-input');
      if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
    } else if (e.target.id === 'compare-custom-plan-input') {
      state.compareState.planMbps = Math.max(0, parseFloat(e.target.value) || 0);
      renderActiveView();
      const input = document.getElementById('compare-custom-plan-input');
      if (input) { input.focus(); }
    }
  });

  document.addEventListener('change', (e) => {
    if (e.target.classList.contains('faq-category-select')) {
      state.faqState.category = e.target.value;
      renderActiveView();
    } else if (e.target.classList.contains('glossary-category-select')) {
      state.glossaryState.category = e.target.value;
      renderActiveView();
    } else if (e.target.classList.contains('guides-category-select')) {
      state.guidesState.category = e.target.value;
      renderActiveView();
    } else if (e.target.id === 'compare-plan-select') {
      state.compareState.planMbps = Math.max(0, parseFloat(e.target.value) || 0);
      renderActiveView();
    }
  });

  // Static Controls
  document.getElementById('start-test-btn').addEventListener('click', startSpeedTest);
  document.getElementById('stop-test-btn').addEventListener('click', stopSpeedTest);
  document.getElementById('dismiss-error-btn').addEventListener('click', () => {
    document.getElementById('test-error-alert').classList.add('d-none');
  });

  document.getElementById('detect-gps-btn').addEventListener('click', async () => {
    const btn = document.getElementById('detect-gps-btn');
    btn.disabled = true;
    state.ipInfo = await geoService.getPreciseGpsLocation(state.ipInfo || {});
    renderServerAndConnectionCards();
    updateLiveMetricsUI();
    btn.disabled = false;
  });

  document.getElementById('refresh-ip-btn').addEventListener('click', async () => {
    const btn = document.getElementById('refresh-ip-btn');
    btn.disabled = true;
    state.ipInfo = await geoService.getRealLocation();
    state.servers = await serverService.discoverRealServers(state.ipInfo);
    const match = state.servers.find(s => s.id === state.selectedServer?.id) || state.servers[0];
    if (match) state.selectedServer = match;
    renderServerAndConnectionCards();
    updateLiveMetricsUI();
    btn.disabled = false;
  });

  // Language search
  document.getElementById('lang-search-input').addEventListener('input', (e) => {
    renderLanguageMenus(e.target.value);
  });

  // Server modal search
  document.getElementById('serverModal').addEventListener('show.bs.modal', renderServerModalList);
  document.getElementById('server-search-input').addEventListener('input', renderServerModalList);

  // Settings modal
  document.getElementById('settingsModal').addEventListener('show.bs.modal', syncSettingsModalUI);
  document.querySelectorAll('.unit-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.settings = storageService.saveSettings({ unit: btn.dataset.unit });
      syncSettingsModalUI();
      applyTranslations();
      renderActiveView();
    });
  });
  document.getElementById('setting-duration-select').addEventListener('change', (e) => {
    state.settings = storageService.saveSettings({ duration: parseInt(e.target.value, 10) });
  });
  document.getElementById('setting-streams-select').addEventListener('change', (e) => {
    state.settings = storageService.saveSettings({ parallelStreams: parseInt(e.target.value, 10) });
  });
  document.getElementById('setting-save-history').addEventListener('change', (e) => {
    state.settings = storageService.saveSettings({ saveHistory: e.target.checked });
  });
  document.getElementById('setting-lang-select').addEventListener('change', (e) => {
    setLanguage(e.target.value);
  });
  document.getElementById('settings-clear-history-btn').addEventListener('click', () => {
    if (confirm(t().confirmClearHistory || 'Delete all saved speed test history?')) {
      state.history = storageService.clearHistory();
      renderActiveView();
    }
  });

  // Share modal actions
  const buildShareText = () => {
    const r = state.shareTargetResult || {};
    const unit = state.settings.unit || 'Mbps';
    return `NetSpeedPro Speed Test\nDownload: ${storageService.formatSpeed(r.download, unit)} ${unit}\nUpload: ${storageService.formatSpeed(r.upload, unit)} ${unit}\nPing: ${r.ping || 0} ms | Jitter: ${r.jitter || 0} ms\n${window.location.origin}`;
  };

  document.getElementById('share-copy-btn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(buildShareText());
      document.getElementById('share-copy-label').textContent = 'Copied!';
    } catch {}
  });
  document.getElementById('share-whatsapp-btn').addEventListener('click', () => {
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(buildShareText())}`, '_blank', 'noopener');
  });
  document.getElementById('share-x-btn').addEventListener('click', () => {
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(buildShareText())}`, '_blank', 'noopener');
  });
  document.getElementById('share-telegram-btn').addEventListener('click', () => {
    window.open(`https://t.me/share/url?url=${encodeURIComponent(window.location.origin)}&text=${encodeURIComponent(buildShareText())}`, '_blank', 'noopener');
  });
  document.getElementById('share-native-btn').addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'NetSpeedPro Result', text: buildShareText(), url: window.location.origin });
      } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(buildShareText());
        document.getElementById('share-copy-label').textContent = 'Copied!';
      } catch {}
    }
  });

  window.addEventListener('popstate', () => {
    navigateTo(window.location.pathname, false);
  });
}

async function init() {
  gauge = new SpeedometerGauge(document.getElementById('speedometer-canvas'));
  chart = new LiveThroughputChart(document.getElementById('live-graph-canvas'));

  renderLanguageMenus();
  applyTranslations();
  bindEvents();

  const initial = parseRoute(window.location.pathname);
  state.activeTab = initial.tab;
  state.guideSlug = initial.slug;
  state.topicKey = initial.topic;
  updateDocumentSeo(state.activeTab, state.topicKey);
  updateNavActiveState();
  renderActiveView();

  try {
    const loc = await geoService.getRealLocation();
    state.ipInfo = loc;
    const servers = await serverService.discoverRealServers(loc);
    if (servers && servers.length > 0) state.servers = servers;

    const savedServer = state.servers.find(s => s.id === state.settings.serverId && s.status === 'online');
    state.selectedServer = savedServer || state.servers.find(s => s.status === 'online') || state.servers[0];
    if (typeof state.selectedServer?.pingMs === 'number' && state.livePing === 0) {
      state.livePing = state.selectedServer.pingMs;
    }

    renderServerAndConnectionCards();
    updateLiveMetricsUI();
  } catch {}
}

init();
