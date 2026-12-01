// Real-time browser speed test engine with verified measurement accuracy

const CLOUDFLARE_BASE = 'https://speed.cloudflare.com';

export class SpeedTestEngine {
  constructor(options = {}) {
    this.duration = Math.max(options.duration || 10, 5);
    this.parallelStreams = Math.min(Math.max(options.parallelStreams || 6, 2), 8);
    this.onProgress = options.onProgress || (() => {});
    this.onPhaseChange = options.onPhaseChange || (() => {});
    this.onComplete = options.onComplete || (() => {});
    this.onError = options.onError || (() => {});

    this.abortController = null;
    this.isRunning = false;
    this.activeXhrs = [];
    this.intervalTimers = [];
    this.useLocalFallback = false;

    this.results = {
      ping: 0,
      minPing: 0,
      maxPing: 0,
      loadedPing: 0,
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
      samples: { download: [], upload: [], latency: [] }
    };
  }

  async start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.abortController = new AbortController();
    this.activeXhrs = [];
    const startTimeTotal = performance.now();

    try {
      this.onPhaseChange('connecting');
      const endpointReady = await this.selectReachableEndpoint();
      if (!endpointReady) {
        throw new Error('Unable to reach speed test servers. Please verify your internet connection.');
      }
      if (!this.isRunning) return;

      this.onPhaseChange('ping');
      const pingResult = await this.measureLatencyAndJitter(10);
      if (!this.isRunning) return;

      this.results.ping = pingResult.avg;
      this.results.minPing = pingResult.min;
      this.results.maxPing = pingResult.max;
      this.results.jitter = pingResult.jitter;
      this.results.packetLoss = pingResult.packetLoss;
      this.results.samples.latency = pingResult.samples;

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
      this.results.loadedPing = downloadResult.loadedAvgPing || pingResult.avg;

      await this.sleep(200);
      if (!this.isRunning) return;

      this.onPhaseChange('upload');
      const uploadResult = await this.measureUploadThroughput();
      if (!this.isRunning) return;

      this.results.upload = uploadResult.avgSpeed;
      this.results.uploadPeak = uploadResult.peakSpeed;
      this.results.totalBytesUploaded = uploadResult.totalBytes;
      this.results.samples.upload = uploadResult.samples;

      this.onPhaseChange('stability');
      const stabilityEval = this.calculateStability(
        downloadResult.samples,
        pingResult,
        downloadResult.loadedAvgPing
      );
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
    this.activeXhrs.forEach(xhr => {
      try { xhr.abort(); } catch {}
    });
    this.cleanup();
    this.onPhaseChange('idle');
  }

  cleanup() {
    this.intervalTimers.forEach(t => clearInterval(t));
    this.intervalTimers = [];
    this.activeXhrs = [];
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async selectReachableEndpoint() {
    // 1. Try Cloudflare edge speed test endpoint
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

    // 2. Fallback to local Express /api/speedtest/download only if available
    const localController = new AbortController();
    const localTimer = setTimeout(() => localController.abort(), 2000);
    try {
      const res = await fetch(`/api/speedtest/download?bytes=1024&_t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store',
        signal: localController.signal
      });
      clearTimeout(localTimer);
      if (res.ok) {
        this.useLocalFallback = true;
        return true;
      }
    } catch {
      clearTimeout(localTimer);
    }

    return false;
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

  async measureLatencyAndJitter(sampleCount = 10) {
    const rtts = [];
    let failed = 0;

    for (let i = 0; i < sampleCount; i++) {
      if (!this.isRunning) break;
      const tStart = performance.now();
      try {
        const res = await fetch(this.getPingUrl(i), {
          method: 'GET',
          cache: 'no-store',
          signal: this.abortController.signal
        });
        if (res.ok) {
          const rtt = Math.max(1, Math.round(performance.now() - tStart));
          rtts.push(rtt);
          this.onProgress({ phase: 'ping', currentPing: rtt, sampleIndex: i + 1, totalSamples: sampleCount });
        } else {
          failed++;
        }
      } catch (err) {
        if (err.name === 'AbortError') throw err;
        failed++;
      }
      await this.sleep(40);
    }

    if (rtts.length === 0) {
      throw new Error('Ping measurement failed. Please verify your internet connection.');
    }

    const min = Math.min(...rtts);
    const max = Math.max(...rtts);
    const avg = Math.round(rtts.reduce((a, b) => a + b, 0) / rtts.length);

    let jitterSum = 0;
    for (let i = 1; i < rtts.length; i++) {
      jitterSum += Math.abs(rtts[i] - rtts[i - 1]);
    }
    const jitter = rtts.length > 1 ? Math.round((jitterSum / (rtts.length - 1)) * 10) / 10 : 0;
    const packetLoss = Math.round((failed / sampleCount) * 100);

    return { min, max, avg, jitter, packetLoss, samples: rtts };
  }

  async measureDownloadThroughput() {
    const testDurationMs = this.duration * 1000;
    const startTime = performance.now();
    let totalBytesLoaded = 0;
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
      const elapsedTotal = (now - startTime) / 1000;
      rollingHistory.push({ time: now, bytes: totalBytesLoaded });

      while (rollingHistory.length > 2 && now - rollingHistory[0].time > 450) {
        rollingHistory.shift();
      }

      if (rollingHistory.length >= 2) {
        const oldest = rollingHistory[0];
        const deltaBytes = totalBytesLoaded - oldest.bytes;
        const windowDuration = (now - oldest.time) / 1000;
        if (windowDuration > 0.05) {
          const instantMbps = Math.max(0, (deltaBytes * 8) / (windowDuration * 1000000));
          if (instantMbps > peakSpeed && elapsedTotal > 0.6) peakSpeed = instantMbps;
          const rounded = Math.round(instantMbps * 100) / 100;
          const elapsedRounded = Math.round(elapsedTotal * 10) / 10;
          speedSamples.push({ time: elapsedRounded, speed: rounded });
          this.onProgress({
            phase: 'download',
            currentSpeed: rounded,
            elapsed: elapsedRounded,
            peakSpeed: Math.round(peakSpeed * 100) / 100,
            progress: Math.min(100, Math.round(((now - startTime) / testDurationMs) * 100)),
            bytesTransferred: totalBytesLoaded
          });
        }
      }
    }, 60);

    this.intervalTimers.push(reportTimer);

    // Measure loaded latency under download load for real bufferbloat calculation
    const loadedPingProbe = async () => {
      for (let i = 0; i < 3; i++) {
        await this.sleep(Math.round(testDurationMs * 0.25));
        if (!this.isRunning || phaseController.signal.aborted) break;
        const t0 = performance.now();
        try {
          const res = await fetch(this.getPingUrl(`loaded_${i}`), {
            method: 'GET',
            cache: 'no-store',
            signal: phaseController.signal
          });
          if (res.ok) {
            loadedRtts.push(Math.max(1, Math.round(performance.now() - t0)));
          }
        } catch {}
      }
    };

    const chunkSizes = this.useLocalFallback
      ? [4000000, 8000000, 16000000, 16000000]
      : [10000000, 25000000, 50000000, 50000000];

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

    const avgSpeed = this.computeSustainedAverage(speedSamples, totalBytesLoaded, (performance.now() - startTime) / 1000);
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

  async measureUploadThroughput() {
    const testDurationMs = this.duration * 1000;
    const startTime = performance.now();
    const speedSamples = [];
    let peakSpeed = 0;
    const rollingHistory = [];
    const workerLoaded = {};
    let completedBytes = 0;

    const getTotalUploaded = () => {
      let active = 0;
      for (const k in workerLoaded) active += workerLoaded[k] || 0;
      return completedBytes + active;
    };

    const payloadSizes = [2000000, 4000000, 8000000, 12000000];
    const payloadBlobs = payloadSizes.map(size => {
      const data = new Uint8Array(size);
      for (let i = 0; i < size; i += 64) data[i] = (i ^ 0xa5) & 0xff;
      return { size, blob: new Blob([data], { type: 'application/octet-stream' }) };
    });

    const isUploadingRef = { active: true };
    const timeoutId = setTimeout(() => {
      isUploadingRef.active = false;
      this.activeXhrs.forEach(xhr => { try { xhr.abort(); } catch {} });
    }, testDurationMs);

    const reportTimer = setInterval(() => {
      const now = performance.now();
      const totalBytes = getTotalUploaded();
      const elapsedTotal = (now - startTime) / 1000;
      rollingHistory.push({ time: now, bytes: totalBytes });

      while (rollingHistory.length > 2 && now - rollingHistory[0].time > 450) {
        rollingHistory.shift();
      }

      if (rollingHistory.length >= 2) {
        const oldest = rollingHistory[0];
        const deltaBytes = totalBytes - oldest.bytes;
        const windowDuration = (now - oldest.time) / 1000;
        if (windowDuration > 0.05) {
          const instantMbps = Math.max(0, (deltaBytes * 8) / (windowDuration * 1000000));
          if (instantMbps > peakSpeed && elapsedTotal > 0.6) peakSpeed = instantMbps;
          const rounded = Math.round(instantMbps * 100) / 100;
          const elapsedRounded = Math.round(elapsedTotal * 10) / 10;
          speedSamples.push({ time: elapsedRounded, speed: rounded });
          this.onProgress({
            phase: 'upload',
            currentSpeed: rounded,
            elapsed: elapsedRounded,
            peakSpeed: Math.round(peakSpeed * 100) / 100,
            progress: Math.min(100, Math.round(((now - startTime) / testDurationMs) * 100)),
            bytesTransferred: totalBytes
          });
        }
      }
    }, 60);

    this.intervalTimers.push(reportTimer);

    const uploadSingleChunk = (workerId, payload) => {
      return new Promise((resolve) => {
        if (!this.isRunning || !isUploadingRef.active) {
          resolve(false);
          return;
        }
        const xhr = new XMLHttpRequest();
        this.activeXhrs.push(xhr);
        xhr.open('POST', this.getUploadUrl(workerId), true);
        xhr.setRequestHeader('Content-Type', 'application/octet-stream');

        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) workerLoaded[workerId] = e.loaded;
        });

        const finish = (ok, addBytes) => {
          if (addBytes) completedBytes += payload.size;
          workerLoaded[workerId] = 0;
          const idx = this.activeXhrs.indexOf(xhr);
          if (idx !== -1) this.activeXhrs.splice(idx, 1);
          resolve(ok);
        };

        xhr.onload = () => {
          const success = xhr.status >= 200 && xhr.status < 300;
          finish(success, success);
        };
        xhr.onerror = () => finish(false, false);
        xhr.onabort = () => finish(false, false);
        xhr.send(payload.blob);
      });
    };

    const uploadWorker = async (workerId) => {
      let payloadIndex = 0;
      while (performance.now() - startTime < testDurationMs && this.isRunning && isUploadingRef.active) {
        const item = payloadBlobs[Math.min(payloadIndex++, payloadBlobs.length - 1)];
        const ok = await uploadSingleChunk(workerId, item);
        if (!ok && (!this.isRunning || !isUploadingRef.active)) break;
      }
    };

    const workers = [];
    const streamCount = Math.min(this.parallelStreams, 6);
    for (let i = 0; i < streamCount; i++) {
      workers.push(uploadWorker(i));
    }

    await Promise.all(workers);
    clearTimeout(timeoutId);
    clearInterval(reportTimer);

    const totalUploaded = getTotalUploaded();
    const avgSpeed = this.computeSustainedAverage(speedSamples, totalUploaded, (performance.now() - startTime) / 1000);
    return {
      avgSpeed: Math.round(avgSpeed * 100) / 100,
      peakSpeed: Math.round(Math.max(peakSpeed, avgSpeed) * 100) / 100,
      totalBytes: totalUploaded,
      samples: speedSamples
    };
  }

  computeSustainedAverage(samples, totalBytes, elapsedSec) {
    const valid = samples.filter(s => s.time >= 1.0 && s.speed > 0).map(s => s.speed);
    if (valid.length >= 4) {
      valid.sort((a, b) => a - b);
      const slice = valid.slice(Math.floor(valid.length * 0.20), Math.floor(valid.length * 0.95));
      if (slice.length > 0) {
        return slice.reduce((sum, v) => sum + v, 0) / slice.length;
      }
      return valid[valid.length - 1];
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
