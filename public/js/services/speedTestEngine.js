// Real-time browser speed test engine supporting Cloudflare Edge, M-Lab NDT7, and Local Express

const CLOUDFLARE_BASE = 'https://speed.cloudflare.com';

export class SpeedTestEngine {
  constructor(options = {}) {
    this.duration = Math.max(options.duration || 10, 5);
    this.parallelStreams = Math.min(Math.max(options.parallelStreams || 6, 2), 8);
    this.server = options.server || { mode: 'cloudflare', name: 'Cloudflare Global Edge' };
    this.onProgress = options.onProgress || (() => {});
    this.onPhaseChange = options.onPhaseChange || (() => {});
    this.onComplete = options.onComplete || (() => {});
    this.onError = options.onError || (() => {});

    this.abortController = null;
    this.isRunning = false;
    this.activeXhrs = [];
    this.activeSockets = [];
    this.intervalTimers = [];
    this.useLocalFallback = this.server?.mode === 'local';

    this.results = {
      ping: 0,
      medianPing: 0,
      minPing: 0,
      maxPing: 0,
      downloadLoadedPing: 0,
      uploadLoadedPing: 0,
      jitter: 0,
      download: 0,
      downloadPeak: 0,
      upload: 0,
      uploadPeak: 0,
      packetLoss: 0,
      stability: 0,
      stabilityRating: 'Good',
      bufferbloat: 0,
      totalBytesDownloaded: 0,
      totalBytesUploaded: 0,
      durationTotal: 0,
      endpointUsed: this.server?.name || 'Cloudflare Global Edge',
      samples: { download: [], upload: [], latency: [] }
    };
  }

  async start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.abortController = new AbortController();
    this.activeXhrs = [];
    this.activeSockets = [];
    const startTimeTotal = performance.now();

    try {
      this.onPhaseChange('connecting');

      if (this.server?.mode === 'mlab') {
        await this.runMlabNdt7Test(startTimeTotal);
        return;
      }

      const endpointReady = await this.selectReachableEndpoint();
      if (!endpointReady) {
        throw new Error('Unable to reach speed test servers. Please verify your internet connection.');
      }
      if (!this.isRunning) return;

      // One extra warmup GET ensures TCP+TLS session is already pooled before Ping #1
      await this.warmUpConnection();
      if (!this.isRunning) return;

      this.results.endpointUsed = this.useLocalFallback
        ? 'Local Express Server'
        : (this.server?.name || 'Cloudflare Global Edge');

      this.onPhaseChange('ping');
      const pingResult = await this.measureLatencyAndJitter(15);
      if (!this.isRunning) return;

      this.results.ping = pingResult.avg;
      this.results.medianPing = pingResult.median;
      this.results.minPing = pingResult.min;
      this.results.maxPing = pingResult.max;
      this.results.jitter = pingResult.jitter;
      this.results.packetLoss = pingResult.packetLoss;
      this.results.samples.latency = pingResult.samples;

      this.onProgress({
        phase: 'ping',
        currentPing: pingResult.avg,
        currentJitter: pingResult.jitter,
        packetLoss: pingResult.packetLoss,
        minPing: pingResult.min,
        maxPing: pingResult.max
      });

      this.onPhaseChange('download');
      const downloadResult = await this.measureDownloadThroughput();
      if (!this.isRunning) return;

      if (downloadResult.totalBytes <= 0) {
        throw new Error('Download test received 0 bytes. Please check your connection.');
      }

      this.results.download = downloadResult.avgSpeed;
      this.results.downloadPeak = downloadResult.peakSpeed;
      this.results.totalBytesDownloaded = downloadResult.totalBytes;
      this.results.samples.download = downloadResult.samples;
      this.results.downloadLoadedPing = downloadResult.loadedAvgPing ?? pingResult.avg;

      await this.sleep(250);
      if (!this.isRunning) return;

      this.onPhaseChange('upload');
      const uploadResult = await this.measureUploadThroughput(downloadResult.avgSpeed);
      if (!this.isRunning) return;

      this.results.upload = uploadResult.avgSpeed;
      this.results.uploadPeak = uploadResult.peakSpeed;
      this.results.totalBytesUploaded = uploadResult.totalBytes;
      this.results.samples.upload = uploadResult.samples;
      this.results.uploadLoadedPing = uploadResult.loadedAvgPing ?? this.results.downloadLoadedPing;

      this.onPhaseChange('stability');
      const worstLoadedPing = Math.max(
        downloadResult.loadedAvgPing ?? pingResult.avg,
        uploadResult.loadedAvgPing ?? pingResult.avg
      );
      const stabilityEval = this.calculateStability(downloadResult.samples, pingResult, worstLoadedPing);
      this.results.stability = stabilityEval.score;
      this.results.stabilityRating = stabilityEval.rating;
      this.results.bufferbloat = stabilityEval.bufferbloat;
      this.results.durationTotal = Math.round((performance.now() - startTimeTotal) / 1000);

      this.onPhaseChange('complete');
      this.onComplete(this.results);
    } catch (err) {
      if (err.name === 'AbortError' || !this.isRunning) return;
      this.onError(err.message || 'Unable to complete the speed test. Please check your internet connection.');
    } finally {
      this.cleanup();
    }
  }

  stop() {
    this.isRunning = false;
    if (this.abortController) {
      try { this.abortController.abort(); } catch {}
    }
    this.activeXhrs.forEach(xhr => { try { xhr.abort(); } catch {} });
    this.activeSockets.forEach(ws => { try { ws.close(); } catch {} });
    this.cleanup();
    this.onPhaseChange('idle');
  }

  cleanup() {
    this.intervalTimers.forEach(t => clearInterval(t));
    this.intervalTimers = [];
    this.activeXhrs = [];
    this.activeSockets = [];
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async warmUpConnection() {
    try {
      await fetch(this.getPingUrl('warmup'), {
        method: 'GET',
        cache: 'no-store',
        signal: this.abortController.signal
      });
    } catch {}
  }

  async selectReachableEndpoint() {
    if (this.server?.mode === 'local') {
      const ok = await this.probeLocalDownload();
      if (ok) {
        this.useLocalFallback = true;
        return true;
      }
      return false;
    }

    const cfController = new AbortController();
    const cfTimer = setTimeout(() => cfController.abort(), 2500);
    try {
      const res = await fetch(`${CLOUDFLARE_BASE}/__down?bytes=0&_t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store',
        mode: 'cors',
        signal: cfController.signal
      });
      clearTimeout(cfTimer);
      if (res.ok) {
        this.useLocalFallback = false;
        return true;
      }
    } catch {
      clearTimeout(cfTimer);
    }

    if (await this.probeLocalDownload()) {
      this.useLocalFallback = true;
      return true;
    }
    return false;
  }

  async probeLocalDownload() {
    const localController = new AbortController();
    const localTimer = setTimeout(() => localController.abort(), 2000);
    try {
      const res = await fetch(`/api/speedtest/download?bytes=1024&_t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store',
        signal: localController.signal
      });
      clearTimeout(localTimer);
      return res.ok;
    } catch {
      clearTimeout(localTimer);
      return false;
    }
  }

  getPingUrl(index) {
    if (this.useLocalFallback) {
      return `/api/speedtest/ping?t=${Date.now()}&i=${index}`;
    }
    return `${CLOUDFLARE_BASE}/__down?bytes=0&_t=${Date.now()}_${index}`;
  }

  getDownloadUrl(bytes, workerId, chunkIndex) {
    if (this.useLocalFallback) {
      return `/api/speedtest/download?bytes=${bytes}&_t=${Date.now()}_${workerId}_${chunkIndex}`;
    }
    return `${CLOUDFLARE_BASE}/__down?bytes=${bytes}&_t=${Date.now()}_${workerId}_${chunkIndex}`;
  }

  getUploadUrl(workerId) {
    if (this.useLocalFallback) {
      return `/api/speedtest/upload?w=${workerId}&_t=${Date.now()}`;
    }
    return `${CLOUDFLARE_BASE}/__up?w=${workerId}&_t=${Date.now()}`;
  }

  // Real M-Lab NDT7 WebSocket implementation (net.measurementlab.ndt.v7)
  async runMlabNdt7Test(startTimeTotal) {
    const locateRes = await fetch('https://locate.measurementlab.net/v2/nearest/ndt/ndt7?client_name=netspeedpro', {
      cache: 'no-store',
      signal: this.abortController.signal
    });
    if (!locateRes.ok) {
      throw new Error('Unable to locate an M-Lab NDT7 server.');
    }
    const locateData = await locateRes.json();
    const target = locateData?.results?.[0];
    const dlUrl = target?.urls?.['wss:///ndt/v7/download'];
    const ulUrl = target?.urls?.['wss:///ndt/v7/upload'];
    if (!dlUrl || !ulUrl) {
      throw new Error('M-Lab server did not return NDT7 WebSocket URLs.');
    }

    this.results.endpointUsed = `M-Lab NDT7 (${target.location?.city || target.machine})`;

    // Measure live ping baseline to Cloudflare edge / HTTP before NDT7 WebSocket so idle ping is accurate
    this.onPhaseChange('ping');
    let prePing = null;
    try {
      prePing = await this.measureLatencyAndJitter(8);
    } catch {}

    // Phase: Download via NDT7 WebSocket
    this.onPhaseChange('download');
    const dlRes = await this.runNdt7Download(dlUrl);
    if (!this.isRunning) return;

    this.results.download = dlRes.avgSpeed;
    this.results.downloadPeak = dlRes.peakSpeed;
    this.results.totalBytesDownloaded = dlRes.totalBytes;
    this.results.samples.download = dlRes.samples;

    const pingVal = dlRes.rttMs > 0 ? dlRes.rttMs : (prePing?.avg || 0);
    this.results.ping = pingVal;
    this.results.medianPing = pingVal;
    this.results.minPing = dlRes.minRttMs > 0 ? dlRes.minRttMs : (prePing?.min || pingVal);
    this.results.maxPing = dlRes.maxRttMs > 0 ? dlRes.maxRttMs : (prePing?.max || pingVal);
    this.results.jitter = dlRes.jitterMs > 0 ? dlRes.jitterMs : (prePing?.jitter || 0);
    this.results.packetLoss = prePing?.packetLoss ?? 0;
    this.results.downloadLoadedPing = dlRes.rttMs || pingVal;
    this.onProgress({
      phase: 'ping',
      currentPing: this.results.ping,
      currentJitter: this.results.jitter,
      packetLoss: this.results.packetLoss
    });

    await this.sleep(200);
    if (!this.isRunning) return;

    // Phase: Upload via NDT7 WebSocket
    this.onPhaseChange('upload');
    const ulRes = await this.runNdt7Upload(ulUrl);
    if (!this.isRunning) return;

    this.results.upload = ulRes.avgSpeed;
    this.results.uploadPeak = ulRes.peakSpeed;
    this.results.totalBytesUploaded = ulRes.totalBytes;
    this.results.samples.upload = ulRes.samples;
    this.results.uploadLoadedPing = ulRes.rttMs || this.results.downloadLoadedPing;

    this.onPhaseChange('stability');
    const stabilityEval = this.calculateStability(
      dlRes.samples,
      { avg: this.results.ping, jitter: this.results.jitter },
      Math.max(this.results.downloadLoadedPing, this.results.uploadLoadedPing)
    );
    this.results.stability = stabilityEval.score;
    this.results.stabilityRating = stabilityEval.rating;
    this.results.bufferbloat = stabilityEval.bufferbloat;
    this.results.durationTotal = Math.round((performance.now() - startTimeTotal) / 1000);

    this.onPhaseChange('complete');
    this.onComplete(this.results);
  }

  runNdt7Download(wsUrl) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl, 'net.measurementlab.ndt.v7');
      ws.binaryType = 'arraybuffer';
      this.activeSockets.push(ws);

      const startTime = performance.now();
      const maxMs = Math.min(this.duration, 10) * 1000;
      const warmupMs = 1000;
      let totalBytes = 0;
      let warmupBytes = 0;
      let warmupCaptured = false;
      let peakSpeed = 0;
      const samples = [];
      const tcpRttSamples = [];
      let minTcpRtt = 0;
      let lastReport = startTime;
      let lastBytes = 0;

      const timer = setTimeout(() => {
        try { ws.close(); } catch {}
      }, maxMs);

      ws.onmessage = (event) => {
        if (!this.isRunning) return;
        const now = performance.now();
        if (typeof event.data === 'string') {
          try {
            const msg = JSON.parse(event.data);
            if (msg?.TCPInfo?.RTT) tcpRttSamples.push(Math.max(1, Math.round(msg.TCPInfo.RTT / 1000)));
            if (msg?.TCPInfo?.MinRTT) {
              const m = Math.max(1, Math.round(msg.TCPInfo.MinRTT / 1000));
              if (minTcpRtt === 0 || m < minTcpRtt) minTcpRtt = m;
            }
          } catch {}
          return;
        }
        totalBytes += event.data.byteLength || 0;
        if (!warmupCaptured && now - startTime >= warmupMs) {
          warmupBytes = totalBytes;
          warmupCaptured = true;
        }
        if (now - lastReport >= 120) {
          const dt = (now - lastReport) / 1000;
          const mbps = ((totalBytes - lastBytes) * 8) / (dt * 1000000);
          if (mbps > peakSpeed && (now - startTime) > 700) peakSpeed = mbps;
          const elapsed = Math.round(((now - startTime) / 1000) * 10) / 10;
          const rounded = Math.round(mbps * 100) / 100;
          samples.push({ time: elapsed, speed: rounded });
          this.onProgress({
            phase: 'download',
            currentSpeed: rounded,
            elapsed,
            peakSpeed: Math.round(peakSpeed * 100) / 100,
            bytesTransferred: totalBytes
          });
          lastReport = now;
          lastBytes = totalBytes;
        }
      };

      ws.onerror = () => {
        clearTimeout(timer);
        reject(new Error('M-Lab NDT7 WebSocket download failed.'));
      };

      ws.onclose = () => {
        clearTimeout(timer);
        const elapsedSec = (performance.now() - startTime) / 1000;
        const steadyBytes = warmupCaptured ? Math.max(0, totalBytes - warmupBytes) : totalBytes;
        const steadySec = warmupCaptured ? Math.max(0.5, elapsedSec - warmupMs / 1000) : Math.max(0.2, elapsedSec);
        const avgSpeed = steadyBytes > 0
          ? (steadyBytes * 8) / (steadySec * 1000000)
          : this.computeSustainedAverage(samples, totalBytes, elapsedSec);

        const minRtt = minTcpRtt > 0 ? minTcpRtt : (tcpRttSamples.length ? Math.min(...tcpRttSamples) : 0);
        const maxRtt = tcpRttSamples.length ? Math.max(...tcpRttSamples) : minRtt;
        const avgRtt = tcpRttSamples.length
          ? Math.round(tcpRttSamples.reduce((a, b) => a + b, 0) / tcpRttSamples.length)
          : minRtt;

        let jitterSum = 0;
        for (let i = 1; i < tcpRttSamples.length; i++) {
          jitterSum += Math.abs(tcpRttSamples[i] - tcpRttSamples[i - 1]);
        }
        const jitterMs = tcpRttSamples.length > 1
          ? Math.round((jitterSum / (tcpRttSamples.length - 1)) * 10) / 10
          : 0;

        resolve({
          avgSpeed: Math.round(avgSpeed * 100) / 100,
          peakSpeed: Math.round(Math.max(peakSpeed, avgSpeed) * 100) / 100,
          totalBytes,
          samples,
          rttMs: avgRtt,
          minRttMs: minRtt,
          maxRttMs: maxRtt,
          jitterMs
        });
      };
    });
  }

  runNdt7Upload(wsUrl) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl, 'net.measurementlab.ndt.v7');
      this.activeSockets.push(ws);

      const startTime = performance.now();
      const maxMs = Math.min(this.duration, 10) * 1000;
      const warmupMs = 1000;
      const chunk = new Uint8Array(65536);
      for (let i = 0; i < chunk.length; i += 64) chunk[i] = (i ^ 0x5a) & 0xff;

      let totalBytes = 0;
      let warmupBytes = 0;
      let warmupCaptured = false;
      let peakSpeed = 0;
      const samples = [];
      const rttSamples = [];
      let sending = false;
      let lastReport = startTime;
      let lastBytes = 0;

      const pump = () => {
        if (!sending || !this.isRunning || ws.readyState !== WebSocket.OPEN) return;
        const now = performance.now();
        if (now - startTime >= maxMs) {
          sending = false;
          try { ws.close(); } catch {}
          return;
        }
        while (ws.bufferedAmount < 512 * 1024 && ws.readyState === WebSocket.OPEN) {
          ws.send(chunk);
          totalBytes += chunk.byteLength;
        }
        const acked = Math.max(0, totalBytes - ws.bufferedAmount);
        if (!warmupCaptured && now - startTime >= warmupMs) {
          warmupBytes = acked;
          warmupCaptured = true;
        }
        if (now - lastReport >= 120) {
          const dt = (now - lastReport) / 1000;
          const mbps = ((acked - lastBytes) * 8) / (dt * 1000000);
          if (mbps > peakSpeed && (now - startTime) > 700) peakSpeed = mbps;
          const elapsed = Math.round(((now - startTime) / 1000) * 10) / 10;
          const rounded = Math.round(mbps * 100) / 100;
          samples.push({ time: elapsed, speed: rounded });
          this.onProgress({
            phase: 'upload',
            currentSpeed: rounded,
            elapsed,
            peakSpeed: Math.round(peakSpeed * 100) / 100,
            bytesTransferred: acked
          });
          lastReport = now;
          lastBytes = acked;
        }
        setTimeout(pump, 15);
      };

      ws.onopen = () => {
        sending = true;
        pump();
      };

      ws.onmessage = (event) => {
        if (typeof event.data === 'string') {
          try {
            const msg = JSON.parse(event.data);
            if (msg?.TCPInfo?.RTT) rttSamples.push(Math.max(1, Math.round(msg.TCPInfo.RTT / 1000)));
          } catch {}
        }
      };

      ws.onerror = () => {
        sending = false;
        reject(new Error('M-Lab NDT7 WebSocket upload failed.'));
      };

      ws.onclose = () => {
        sending = false;
        const elapsedSec = (performance.now() - startTime) / 1000;
        const ackedTotal = Math.max(0, totalBytes - ws.bufferedAmount);
        const steadyBytes = warmupCaptured ? Math.max(0, ackedTotal - warmupBytes) : ackedTotal;
        const steadySec = warmupCaptured ? Math.max(0.5, elapsedSec - warmupMs / 1000) : Math.max(0.2, elapsedSec);
        const avgSpeed = steadyBytes > 0
          ? (steadyBytes * 8) / (steadySec * 1000000)
          : this.computeSustainedAverage(samples, ackedTotal, elapsedSec);
        const avgRtt = rttSamples.length ? Math.round(rttSamples.reduce((a, b) => a + b, 0) / rttSamples.length) : 0;
        resolve({
          avgSpeed: Math.round(avgSpeed * 100) / 100,
          peakSpeed: Math.round(Math.max(peakSpeed, avgSpeed) * 100) / 100,
          totalBytes: ackedTotal,
          samples,
          rttMs: avgRtt
        });
      };
    });
  }

  async measureLatencyAndJitter(sampleCount = 15) {
    const rtts = [];
    let failed = 0;

    for (let i = 0; i < sampleCount; i++) {
      if (!this.isRunning) break;
      const probeCtrl = new AbortController();
      const onParentAbort = () => probeCtrl.abort();
      this.abortController.signal.addEventListener('abort', onParentAbort, { once: true });
      const probeTimer = setTimeout(() => probeCtrl.abort(), 2000);
      const tStart = performance.now();

      try {
        const res = await fetch(this.getPingUrl(i), {
          method: 'GET',
          cache: 'no-store',
          signal: probeCtrl.signal
        });
        clearTimeout(probeTimer);
        if (res.ok) {
          const rtt = Math.max(1, Math.round(performance.now() - tStart));
          rtts.push(rtt);

          let runningJitter = 0;
          if (rtts.length > 1) {
            let jSum = 0;
            for (let j = 1; j < rtts.length; j++) jSum += Math.abs(rtts[j] - rtts[j - 1]);
            runningJitter = Math.round((jSum / (rtts.length - 1)) * 10) / 10;
          }

          this.onProgress({
            phase: 'ping',
            currentPing: rtt,
            currentJitter: runningJitter,
            packetLoss: Math.round((failed / (i + 1)) * 100),
            sampleIndex: i + 1,
            totalSamples: sampleCount
          });
        } else {
          failed++;
        }
      } catch (err) {
        clearTimeout(probeTimer);
        if (this.abortController.signal.aborted) throw err;
        failed++;
      } finally {
        this.abortController.signal.removeEventListener('abort', onParentAbort);
      }
      await this.sleep(25);
    }

    if (rtts.length === 0) {
      throw new Error('Ping measurement failed. Please verify your internet connection.');
    }

    const sorted = [...rtts].sort((a, b) => a - b);
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const median = sorted[Math.floor(sorted.length / 2)];
    const avg = Math.round(rtts.reduce((a, b) => a + b, 0) / rtts.length);

    let jitterSum = 0;
    for (let i = 1; i < rtts.length; i++) {
      jitterSum += Math.abs(rtts[i] - rtts[i - 1]);
    }
    const jitter = rtts.length > 1 ? Math.round((jitterSum / (rtts.length - 1)) * 10) / 10 : 0;
    const packetLoss = Math.round((failed / sampleCount) * 1000) / 10;

    return { min, max, median, avg, jitter, packetLoss, samples: rtts };
  }

  async measureDownloadThroughput() {
    const testDurationMs = this.duration * 1000;
    const warmupMs = Math.min(1200, Math.round(testDurationMs * 0.15));
    const startTime = performance.now();
    let totalBytesLoaded = 0;
    let warmupBytes = 0;
    let warmupTime = null;
    const speedSamples = [];
    const loadedRtts = [];
    let peakSpeed = 0;
    const rollingHistory = [];

    const phaseController = new AbortController();
    const abortListener = () => phaseController.abort();
    this.abortController.signal.addEventListener('abort', abortListener, { once: true });

    const timeoutId = setTimeout(() => {
      try { phaseController.abort(); } catch {}
    }, testDurationMs);

    const reportTimer = setInterval(() => {
      const now = performance.now();
      const elapsedMs = now - startTime;
      const elapsedTotal = elapsedMs / 1000;

      if (warmupTime === null && elapsedMs >= warmupMs) {
        warmupTime = now;
        warmupBytes = totalBytesLoaded;
      }

      rollingHistory.push({ time: now, bytes: totalBytesLoaded });
      while (rollingHistory.length > 2 && now - rollingHistory[0].time > 500) {
        rollingHistory.shift();
      }

      if (rollingHistory.length >= 2) {
        const oldest = rollingHistory[0];
        const deltaBytes = totalBytesLoaded - oldest.bytes;
        const windowDuration = (now - oldest.time) / 1000;
        if (windowDuration > 0.05) {
          const instantMbps = Math.max(0, (deltaBytes * 8) / (windowDuration * 1000000));
          if (instantMbps > peakSpeed && elapsedTotal > 0.8) peakSpeed = instantMbps;
          const rounded = Math.round(instantMbps * 100) / 100;
          const elapsedRounded = Math.round(elapsedTotal * 10) / 10;
          const latestLoadedPing = loadedRtts.length ? loadedRtts[loadedRtts.length - 1] : null;
          speedSamples.push({ time: elapsedRounded, speed: rounded });
          this.onProgress({
            phase: 'download',
            currentSpeed: rounded,
            elapsed: elapsedRounded,
            peakSpeed: Math.round(peakSpeed * 100) / 100,
            loadedPing: latestLoadedPing,
            progress: Math.min(100, Math.round((elapsedMs / testDurationMs) * 100)),
            bytesTransferred: totalBytesLoaded
          });
        }
      }
    }, 80);

    this.intervalTimers.push(reportTimer);

    const loadedPingProbe = async () => {
      for (let i = 0; i < 4; i++) {
        await this.sleep(Math.round(testDurationMs * 0.2));
        if (!this.isRunning || phaseController.signal.aborted) break;
        const t0 = performance.now();
        try {
          const res = await fetch(this.getPingUrl(`dl_loaded_${i}`), {
            method: 'GET',
            cache: 'no-store',
            signal: phaseController.signal
          });
          if (res.ok) loadedRtts.push(Math.max(1, Math.round(performance.now() - t0)));
        } catch {}
      }
    };

    // Progressive ramp-up avoids starving slow lines while saturating fast gigabit fiber
    const chunkSizes = this.useLocalFallback
      ? [250000, 1000000, 4000000, 8000000, 16000000]
      : [250000, 1000000, 5000000, 15000000, 25000000];

    const streamWorker = async (workerId) => {
      let chunkIndex = 0;
      while (performance.now() - startTime < testDurationMs && this.isRunning && !phaseController.signal.aborted) {
        try {
          const size = chunkSizes[Math.min(chunkIndex++, chunkSizes.length - 1)];
          const res = await fetch(this.getDownloadUrl(size, workerId, chunkIndex), {
            method: 'GET',
            cache: 'no-store',
            signal: phaseController.signal
          });
          if (!res.ok || !res.body) {
            await this.sleep(25);
            continue;
          }
          const reader = res.body.getReader();
          while (this.isRunning && !phaseController.signal.aborted) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) totalBytesLoaded += value.length;
          }
        } catch (err) {
          if (err.name === 'AbortError') break;
          await this.sleep(15);
        }
      }
    };

    const workers = [loadedPingProbe()];
    for (let i = 0; i < this.parallelStreams; i++) {
      workers.push(streamWorker(i));
    }

    await Promise.all(workers);
    clearTimeout(timeoutId);
    clearInterval(reportTimer);
    this.abortController.signal.removeEventListener('abort', abortListener);

    const endTime = performance.now();
    const totalSec = (endTime - startTime) / 1000;
    let avgSpeed = 0;

    // Steady-state exact throughput: bits transferred after TCP slow-start warmup / steady seconds
    if (warmupTime !== null && totalBytesLoaded > warmupBytes) {
      const steadyBytes = totalBytesLoaded - warmupBytes;
      const steadySec = Math.max(0.5, (endTime - warmupTime) / 1000);
      avgSpeed = (steadyBytes * 8) / (steadySec * 1000000);
    } else {
      avgSpeed = this.computeSustainedAverage(speedSamples, totalBytesLoaded, totalSec);
    }

    const loadedAvgPing = loadedRtts.length > 0
      ? Math.round(loadedRtts.reduce((a, b) => a + b, 0) / loadedRtts.length)
      : null;

    return {
      avgSpeed: Math.round(avgSpeed * 100) / 100,
      peakSpeed: Math.round(Math.max(peakSpeed, avgSpeed) * 100) / 100,
      totalBytes: totalBytesLoaded,
      samples: speedSamples,
      loadedAvgPing
    };
  }

  async measureUploadThroughput(measuredDownloadMbps = 25) {
    const testDurationMs = this.duration * 1000;
    const warmupMs = Math.min(1200, Math.round(testDurationMs * 0.15));
    const startTime = performance.now();
    const speedSamples = [];
    const loadedRtts = [];
    let peakSpeed = 0;
    const rollingHistory = [];
    const workerLoaded = {};
    let serverConfirmedBytes = 0;
    let steadyConfirmedBytes = 0;
    let warmupTime = null;
    let warmupConfirmedBytes = 0;

    const getTotalBufferedAndConfirmed = () => {
      let active = 0;
      for (const k in workerLoaded) active += workerLoaded[k] || 0;
      return serverConfirmedBytes + active;
    };

    // Pre-allocate reusable random/pattern buffer up to 8 MB and slice chunks adaptively
    const maxChunkBytes = 8 * 1024 * 1024;
    const masterData = new Uint8Array(maxChunkBytes);
    for (let i = 0; i < masterData.length; i += 64) masterData[i] = (i ^ 0xa5) & 0xff;
    const makePayload = (bytes) => new Blob([masterData.subarray(0, bytes)], { type: 'application/octet-stream' });

    const streamCount = Math.min(Math.max(this.parallelStreams, 2), 4);
    // Target ~0.5s per chunk per stream based on download speed heuristic, clamped 131KB..8MB
    let estimatedTotalBps = Math.max(250000, ((measuredDownloadMbps > 0 ? measuredDownloadMbps : 15) * 1000000) / 8);

    const isUploadingRef = { active: true };
    const timeoutId = setTimeout(() => {
      isUploadingRef.active = false;
      this.activeXhrs.forEach(xhr => { try { xhr.abort(); } catch {} });
    }, testDurationMs);

    const reportTimer = setInterval(() => {
      const now = performance.now();
      const elapsedMs = now - startTime;
      const elapsedTotal = elapsedMs / 1000;
      const totalBytes = getTotalBufferedAndConfirmed();

      if (warmupTime === null && elapsedMs >= warmupMs) {
        warmupTime = now;
        warmupConfirmedBytes = serverConfirmedBytes;
      }

      rollingHistory.push({ time: now, bytes: totalBytes });
      while (rollingHistory.length > 2 && now - rollingHistory[0].time > 600) {
        rollingHistory.shift();
      }

      if (rollingHistory.length >= 2) {
        const oldest = rollingHistory[0];
        const deltaBytes = totalBytes - oldest.bytes;
        const windowDuration = (now - oldest.time) / 1000;
        if (windowDuration > 0.08) {
          // Prefer server-confirmed average once chunks complete so socket buffer spikes don't mislead user
          let displayMbps = Math.max(0, (deltaBytes * 8) / (windowDuration * 1000000));
          if (serverConfirmedBytes > 0 && elapsedTotal > 1.2) {
            const confirmedAvg = (serverConfirmedBytes * 8) / (elapsedTotal * 1000000);
            displayMbps = displayMbps * 0.45 + confirmedAvg * 0.55;
          }
          if (displayMbps > peakSpeed && elapsedTotal > 1.0 && serverConfirmedBytes > 0) peakSpeed = displayMbps;
          const rounded = Math.round(displayMbps * 100) / 100;
          const elapsedRounded = Math.round(elapsedTotal * 10) / 10;
          const latestLoadedPing = loadedRtts.length ? loadedRtts[loadedRtts.length - 1] : null;
          speedSamples.push({ time: elapsedRounded, speed: rounded });
          this.onProgress({
            phase: 'upload',
            currentSpeed: rounded,
            elapsed: elapsedRounded,
            peakSpeed: Math.round(peakSpeed * 100) / 100,
            loadedPing: latestLoadedPing,
            progress: Math.min(100, Math.round((elapsedMs / testDurationMs) * 100)),
            bytesTransferred: totalBytes
          });
        }
      }
    }, 100);

    this.intervalTimers.push(reportTimer);

    const loadedPingProbe = async () => {
      for (let i = 0; i < 4; i++) {
        await this.sleep(Math.round(testDurationMs * 0.2));
        if (!this.isRunning || !isUploadingRef.active) break;
        const t0 = performance.now();
        try {
          const res = await fetch(this.getPingUrl(`ul_loaded_${i}`), {
            method: 'GET',
            cache: 'no-store',
            signal: this.abortController.signal
          });
          if (res.ok) loadedRtts.push(Math.max(1, Math.round(performance.now() - t0)));
        } catch {}
      }
    };

    const uploadSingleChunk = (workerId, bytes) => {
      return new Promise((resolve) => {
        if (!this.isRunning || !isUploadingRef.active) {
          resolve({ ok: false, durationMs: 0, bytes: 0 });
          return;
        }
        const chunkStart = performance.now();
        const xhr = new XMLHttpRequest();
        this.activeXhrs.push(xhr);
        xhr.open('POST', this.getUploadUrl(workerId), true);
        xhr.setRequestHeader('Content-Type', 'application/octet-stream');

        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) workerLoaded[workerId] = e.loaded;
        });

        const finish = (ok) => {
          const durMs = Math.max(1, performance.now() - chunkStart);
          if (ok) {
            serverConfirmedBytes += bytes;
            if (warmupTime !== null) steadyConfirmedBytes += bytes;
            const chunkBps = bytes / (durMs / 1000);
            estimatedTotalBps = estimatedTotalBps * 0.4 + chunkBps * streamCount * 0.6;
          }
          workerLoaded[workerId] = 0;
          const idx = this.activeXhrs.indexOf(xhr);
          if (idx !== -1) this.activeXhrs.splice(idx, 1);
          resolve({ ok, durationMs: durMs, bytes: ok ? bytes : 0 });
        };

        xhr.onload = () => {
          finish(xhr.status >= 200 && xhr.status < 300);
        };
        xhr.onerror = () => finish(false);
        xhr.onabort = () => finish(false);
        xhr.send(makePayload(bytes));
      });
    };

    const uploadWorker = async (workerId) => {
      let step = 0;
      while (performance.now() - startTime < testDurationMs && this.isRunning && isUploadingRef.active) {
        let targetBytes;
        if (step === 0) {
          targetBytes = 131072; // 128 KB initial probe
        } else if (step === 1) {
          targetBytes = 262144; // 256 KB ramp
        } else {
          // Adaptive chunk targeting ~0.55s per worker so server acknowledgements stay crisp
          const perWorkerBps = Math.max(64000, estimatedTotalBps / streamCount);
          targetBytes = Math.min(maxChunkBytes, Math.max(131072, Math.round(perWorkerBps * 0.55)));
        }
        step++;
        const res = await uploadSingleChunk(workerId, targetBytes);
        if (!res.ok && (!this.isRunning || !isUploadingRef.active)) break;
      }
    };

    const workers = [loadedPingProbe()];
    for (let i = 0; i < streamCount; i++) {
      workers.push(uploadWorker(i));
    }

    await Promise.all(workers);
    clearTimeout(timeoutId);
    clearInterval(reportTimer);

    const endTime = performance.now();
    const totalSec = (endTime - startTime) / 1000;
    const totalConfirmed = serverConfirmedBytes > 0 ? serverConfirmedBytes : getTotalBufferedAndConfirmed();

    let avgSpeed = 0;
    if (warmupTime !== null && serverConfirmedBytes > warmupConfirmedBytes && serverConfirmedBytes > 0) {
      const steadyBytes = serverConfirmedBytes - warmupConfirmedBytes;
      const steadySec = Math.max(0.5, (endTime - warmupTime) / 1000);
      avgSpeed = (steadyBytes * 8) / (steadySec * 1000000);
    } else if (serverConfirmedBytes > 0 && totalSec > 0) {
      avgSpeed = (serverConfirmedBytes * 8) / (totalSec * 1000000);
    } else {
      avgSpeed = this.computeSustainedAverage(speedSamples, totalConfirmed, totalSec);
    }

    const loadedAvgPing = loadedRtts.length > 0
      ? Math.round(loadedRtts.reduce((a, b) => a + b, 0) / loadedRtts.length)
      : null;

    return {
      avgSpeed: Math.round(avgSpeed * 100) / 100,
      peakSpeed: Math.round(Math.max(peakSpeed, avgSpeed) * 100) / 100,
      totalBytes: totalConfirmed,
      samples: speedSamples,
      loadedAvgPing
    };
  }

  computeSustainedAverage(samples, totalBytes, elapsedSec) {
    const valid = samples.filter(s => s.time >= 1.0 && s.speed > 0).map(s => s.speed);
    if (valid.length >= 4) {
      valid.sort((a, b) => a - b);
      const slice = valid.slice(Math.floor(valid.length * 0.15), Math.floor(valid.length * 0.90));
      if (slice.length > 0) {
        return slice.reduce((sum, v) => sum + v, 0) / slice.length;
      }
      return valid[Math.floor(valid.length / 2)];
    }
    if (elapsedSec > 0 && totalBytes > 0) {
      return (totalBytes * 8) / (elapsedSec * 1000000);
    }
    return 0;
  }

  calculateStability(downloadSamples, pingResult, loadedAvgPing = null) {
    const speeds = downloadSamples.map(s => s.speed).filter(s => s > 0);
    let score = 0;

    if (speeds.length >= 2) {
      const mean = speeds.reduce((a, b) => a + b, 0) / speeds.length;
      const variance = speeds.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / speeds.length;
      const cv = mean > 0 ? Math.sqrt(variance) / mean : 0;
      score = Math.max(10, Math.min(100, Math.round(
        (1 - Math.min(cv, 0.5) / 0.5) * 70 +
        (1 - Math.min(pingResult.jitter, 25) / 25) * 30
      )));
    } else {
      score = Math.max(10, Math.min(100, Math.round((1 - Math.min(pingResult.jitter, 30) / 30) * 100)));
    }

    let rating = 'Poor';
    if (score >= 85 && pingResult.jitter <= 15) rating = 'Excellent';
    else if (score >= 65 && pingResult.jitter <= 30) rating = 'Good';
    else if (score >= 45) rating = 'Fair';

    const bufferbloat = typeof loadedAvgPing === 'number'
      ? Math.max(0, Math.round(loadedAvgPing - pingResult.avg))
      : Math.max(0, Math.round(pingResult.jitter));

    return { score, rating, bufferbloat };
  }
}
