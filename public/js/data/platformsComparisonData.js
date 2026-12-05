// Factual Comparison of 10 Major Speed Test Platforms & Published Network Standards

export const SPEEDTEST_PLATFORMS = [
  {
    name: 'Speedtest.net (Ookla)',
    url: 'https://www.speedtest.net/',
    operator: 'Ookla (Ziff Davis)',
    infrastructure: 'Thousands of ISP-hosted & commercial partner servers worldwide',
    protocol: 'HTTP/HTTPS (browser) & custom TCP sockets (native apps), multi-stream',
    metrics: 'Download, Upload, Idle Ping, Download/Upload Loaded Ping, Jitter, Packet Loss',
    testType: 'Multi-stream active peak capacity test (often on-net / ISP-peered)',
    bestFor: 'Checking maximum ISP plan capacity to the closest local server',
    whyDifferent: 'Servers are often hosted inside or very close to your ISP network, so speeds usually appear higher than off-net tests.'
  },
  {
    name: 'Fast.com (Netflix)',
    url: 'https://fast.com/',
    operator: 'Netflix',
    infrastructure: 'Netflix Open Connect CDN edge servers',
    protocol: 'HTTPS parallel video-style chunk downloads & uploads',
    metrics: 'Download (primary), Upload, Unloaded & Loaded Latency',
    testType: 'Streaming-workload CDN test',
    bestFor: 'Checking if your ISP throttles or congests video streaming traffic',
    whyDifferent: 'Measures throughput specifically against Netflix CDN servers rather than generic ISP test nodes.'
  },
  {
    name: 'Cloudflare Speed Test',
    url: 'https://speed.cloudflare.com/',
    operator: 'Cloudflare',
    infrastructure: 'Cloudflare global Anycast CDN edge PoPs',
    protocol: 'HTTP/HTTPS (HTTP/2 & HTTP/3) across varying payload sizes (100 KB to 25 MB+)',
    metrics: 'Download, Upload, Idle & Loaded Latency, Jitter, Packet Loss, IP/ASN/Colo, Network Quality Score',
    testType: 'Multi-size web & edge performance benchmark',
    bestFor: 'Real-world web browsing responsiveness, packet loss, and edge latency diagnostics',
    whyDifferent: 'Tests multiple payload sizes to show both small-packet web responsiveness and sustained bandwidth.'
  },
  {
    name: 'Google Internet Speed Test',
    url: 'https://www.google.com/search?q=internet+speed+test',
    operator: 'Google Search (powered by M-Lab)',
    infrastructure: 'Measurement Lab (M-Lab) off-net IXP servers',
    protocol: 'M-Lab NDT (single-stream TCP throughput)',
    metrics: 'Download, Upload, Latency (RTT)',
    testType: 'Quick inline Google Search widget using M-Lab NDT',
    bestFor: 'Fast off-net check directly from Google Search results',
    whyDifferent: 'Uses single-stream off-net M-Lab servers, which can report lower speeds than multi-stream on-net tests.'
  },
  {
    name: 'Measurement Lab (M-Lab)',
    url: 'https://speed.measurementlab.net/',
    operator: 'Measurement Lab (Open-Source Consortium)',
    infrastructure: 'Open research servers hosted at Internet Exchange Points (IXPs)',
    protocol: 'NDT7 over WebSocket / TLS (primarily single TCP stream)',
    metrics: 'Download, Upload, Min/Mean RTT, TCP Retransmission Rate',
    testType: 'Neutral, open-data scientific network diagnostic test',
    bestFor: 'Independent research-grade diagnostics and detecting inter-ISP peering bottlenecks',
    whyDifferent: 'Tests off-net across IXP boundaries and publishes anonymized measurements openly for researchers.'
  },
  {
    name: 'Opensignal',
    url: 'https://www.opensignal.com/',
    operator: 'Opensignal Ltd.',
    infrastructure: 'Global mobile analytics + CDN test endpoints (mobile app)',
    protocol: 'Active speed/video tests + passive background cellular sampling',
    metrics: 'Download, Upload, Latency, 15s Video Buffering Test, Coverage Maps, Cell Tower Compass',
    testType: 'Mobile-first crowdsourced network intelligence & active testing',
    bestFor: 'Comparing 4G/5G carrier coverage, signal direction, and real mobile experience',
    whyDifferent: 'Combines active mobile tests with real-world background cellular coverage statistics.'
  },
  {
    name: 'Meteor (by Opensignal)',
    url: 'https://meteor.opensignal.com/',
    operator: 'Opensignal Ltd.',
    infrastructure: 'Cloud test servers (Android & iOS app)',
    protocol: 'Active HTTP/HTTPS speed & latency measurement',
    metrics: 'Download, Upload, Ping, plus App Performance Scores (YouTube, Zoom, PUBG, Spotify, etc.)',
    testType: 'Consumer-friendly speed test translated into app usability grades',
    bestFor: 'Seeing how well everyday apps and mobile games will run on your connection',
    whyDifferent: 'Focuses on translating Mbps and ping into practical app experience grades rather than raw telemetry.'
  },
  {
    name: 'TestMy.net',
    url: 'https://testmy.net/',
    operator: 'TestMy.net (Independent)',
    infrastructure: 'Independent dedicated servers (North America, Europe, Asia, Oceania)',
    protocol: 'Pure HTTP/HTML5 transfer of non-compressible binary data',
    metrics: 'Download, Upload, Latency, Consistency Variance, Automated Scheduled History',
    testType: 'Sustained single/multi-file transfer without browser plugins or compression tricks',
    bestFor: 'Detecting ISP caching, compression inflation, or sustained-load throttling',
    whyDifferent: 'Avoids short burst peaks and tests sustained file transfers to expose throttling over time.'
  },
  {
    name: 'nPerf',
    url: 'https://www.nperf.com/',
    operator: 'nPerf SAS',
    infrastructure: 'Global partner & operator-hosted dedicated servers',
    protocol: 'Multi-connection HTTP/WebSocket + web browsing & video streaming simulations',
    metrics: 'Download, Upload, Latency, Web Browsing Score, Video Streaming Score (360p/720p/1080p/4K)',
    testType: 'Full Quality-of-Experience (QoE) suite in browser & mobile apps',
    bestFor: 'Testing both raw bandwidth and real web browsing / video streaming playback quality',
    whyDifferent: 'Runs separate web page load and video buffering simulations in addition to throughput tests.'
  },
  {
    name: 'SpeedOf.Me',
    url: 'https://speedof.me/',
    operator: 'SpeedOf.Me',
    infrastructure: 'Distributed global CDN edge PoPs',
    protocol: 'HTML5/JS sequential sample files (128 KB scaling up to 128 MB)',
    metrics: 'Download, Upload, Latency, Real-Time Step Graph',
    testType: 'Lightweight browser-only sequential step-up test',
    bestFor: 'Realistic browser file-download behavior without heavy multi-stream saturation',
    whyDifferent: 'Uses sequential increasing file sizes instead of aggressive parallel connections.'
  }
];

export const PUBLISHED_APP_REQUIREMENTS = [
  { app: 'Web Browsing & Email', category: 'Everyday', minDownloadMbps: 3, minUploadMbps: 1, maxPingMs: 150, sourceNote: 'Standard HTTP page loads' },
  { app: 'Spotify / Apple Music (High Quality)', category: 'Audio', minDownloadMbps: 1, minUploadMbps: 0.5, maxPingMs: 200, sourceNote: '320 kbps audio streaming' },
  { app: 'YouTube / Netflix HD (1080p)', category: 'Streaming', minDownloadMbps: 5, minUploadMbps: 1, maxPingMs: 150, sourceNote: 'Netflix/YouTube published 1080p spec' },
  { app: 'Netflix / YouTube 4K UHD', category: 'Streaming', minDownloadMbps: 25, minUploadMbps: 2, maxPingMs: 120, sourceNote: 'Netflix recommends 15–25 Mbps for 4K' },
  { app: 'Zoom / Google Meet HD Group Call', category: 'Video Call', minDownloadMbps: 3.8, minUploadMbps: 3.8, maxPingMs: 80, sourceNote: 'Zoom published 1080p group call spec' },
  { app: 'WhatsApp / FaceTime Video Call', category: 'Video Call', minDownloadMbps: 2, minUploadMbps: 2, maxPingMs: 100, sourceNote: 'Adaptive mobile video calling' },
  { app: 'Online Multiplayer Gaming (BGMI / Valorant / CS2)', category: 'Gaming', minDownloadMbps: 10, minUploadMbps: 5, maxPingMs: 45, sourceNote: 'Low ping (<45 ms) & low jitter are critical' },
  { app: 'Cloud Gaming (GeForce NOW / Xbox Cloud 1080p60)', category: 'Gaming', minDownloadMbps: 35, minUploadMbps: 5, maxPingMs: 40, sourceNote: 'NVIDIA/Xbox published 1080p60 guidelines' },
  { app: 'YouTube / Twitch 1080p60 Live Streaming', category: 'Creator', minDownloadMbps: 15, minUploadMbps: 10, maxPingMs: 60, sourceNote: '6–8 Mbps sustained bitrate + headroom' },
  { app: 'Cloud Backup & Git / Large File Sync', category: 'Work', minDownloadMbps: 25, minUploadMbps: 25, maxPingMs: 120, sourceNote: 'Fast upload reduces sync wait times' }
];

export const BROADBAND_TECH_STANDARDS = [
  { tech: 'FTTH (Pure Fiber)', downloadRange: '100 – 10,000 Mbps', uploadRange: '100 – 10,000 Mbps (Symmetrical)', typicalPing: '2 – 12 ms', notes: 'Lowest latency and symmetrical upload/download via optical fiber.' },
  { tech: 'Cable Broadband (DOCSIS 3.0 / 3.1)', downloadRange: '50 – 1,200 Mbps', uploadRange: '10 – 100 Mbps (Asymmetrical)', typicalPing: '10 – 30 ms', notes: 'Shared neighborhood coaxial loop; upload is typically much lower than download.' },
  { tech: '5G Mobile / 5G FWA', downloadRange: '50 – 1,000+ Mbps', uploadRange: '10 – 100 Mbps', typicalPing: '15 – 40 ms', notes: 'Depends heavily on mid-band/mmWave tower distance and indoor signal.' },
  { tech: '4G LTE Cellular', downloadRange: '10 – 100 Mbps', uploadRange: '5 – 30 Mbps', typicalPing: '30 – 70 ms', notes: 'Widely available mobile standard; speeds fluctuate with tower congestion.' },
  { tech: 'LEO Satellite (e.g. Starlink)', downloadRange: '50 – 250 Mbps', uploadRange: '10 – 30 Mbps', typicalPing: '25 – 60 ms', notes: 'Low-earth orbit satellite broadband for rural areas with clear sky view.' },
  { tech: 'DSL / VDSL Copper', downloadRange: '5 – 100 Mbps', uploadRange: '1 – 20 Mbps', typicalPing: '15 – 45 ms', notes: 'Copper phone line technology; speed drops sharply with distance from exchange.' }
];

export const METHODOLOGY_EXPLANATION_REAL = {
  summary: 'Different speed test websites show different numbers because they measure different network paths: on-net ISP servers (Ookla/nPerf) measure local line capacity, CDN edge tests (Fast.com/Cloudflare) measure real-world web and video delivery paths, and off-net research tests (M-Lab/Google Search) measure single-stream traffic crossing public IXP boundaries.',
  factors: [
    'On-net vs Off-net Routing: ISP-hosted servers sit inside your provider network, while CDN and IXP servers test cross-network peering.',
    'Single-Stream vs Multi-Stream: Parallel connections saturate total line capacity; single TCP connections expose packet loss and window scaling limits.',
    'Idle vs Loaded Latency: A line can have low idle ping (10 ms) yet spike to 100+ ms under download/upload load (bufferbloat).'
  ]
};
