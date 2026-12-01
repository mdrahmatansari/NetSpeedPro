// Clean Colorful HTML5 Canvas Speedometer & Live Throughput Chart (White Background)

import { storageService } from '../services/storage.js';

const SCALE_POINTS = [0, 5, 10, 25, 50, 100, 250, 500, 1000, 2000];

const ZONE_SEGMENTS = [
  { from: 0, to: 10, color: '#fecaca', active: '#dc2626' },      // Red zone (0 - 10 Mbps)
  { from: 10, to: 50, color: '#fde68a', active: '#d97706' },     // Amber zone (10 - 50 Mbps)
  { from: 50, to: 250, color: '#bfdbfe', active: '#2563eb' },    // Blue zone (50 - 250 Mbps)
  { from: 250, to: 2000, color: '#bbf7d0', active: '#16a34a' }   // Green zone (250 - 2000 Mbps)
];

export class SpeedometerGauge {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.currentSpeed = 0;
    this.targetSpeed = 0;
    this.phase = 'idle';
    this.unit = 'Mbps';
    this.rafId = null;

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.startLoop();
  }

  resize() {
    if (!this.canvas) return;
    const parentWidth = this.canvas.parentElement?.clientWidth || 390;
    const width = Math.min(390, Math.max(260, parentWidth));
    const height = Math.round(width * 0.68);
    const dpr = window.devicePixelRatio || 1;

    this.width = width;
    this.height = height;
    this.canvas.width = width * dpr;
    this.canvas.height = height * dpr;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(dpr, dpr);
  }

  update({ speed, phase, unit }) {
    if (typeof speed === 'number') this.targetSpeed = speed;
    if (phase) this.phase = phase;
    if (unit) this.unit = unit;
  }

  speedToAngle(speed) {
    const minAngle = 145 * (Math.PI / 180);
    const maxAngle = 395 * (Math.PI / 180);
    const sweep = maxAngle - minAngle;

    if (speed <= 0) return minAngle;
    if (speed >= 2000) return maxAngle;

    for (let i = 0; i < SCALE_POINTS.length - 1; i++) {
      const p1 = SCALE_POINTS[i];
      const p2 = SCALE_POINTS[i + 1];
      if (speed >= p1 && speed <= p2) {
        const ratio = (speed - p1) / (p2 - p1);
        return minAngle + ((i + ratio) / (SCALE_POINTS.length - 1)) * sweep;
      }
    }
    return maxAngle;
  }

  startLoop() {
    const render = () => {
      this.currentSpeed += (this.targetSpeed - this.currentSpeed) * 0.2;
      this.draw();
      this.rafId = requestAnimationFrame(render);
    };
    this.rafId = requestAnimationFrame(render);
  }

  draw() {
    const { ctx, width, height } = this;
    ctx.clearRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height * 0.58;
    const scale = width / 390;
    const radius = 132 * scale;
    const startAngle = 145 * (Math.PI / 180);
    const activeAngle = this.speedToAngle(this.currentSpeed);

    // 1. Multi-color zone track segments
    ZONE_SEGMENTS.forEach((seg, idx) => {
      const a1 = this.speedToAngle(seg.from);
      const a2 = this.speedToAngle(seg.to);
      ctx.beginPath();
      ctx.arc(cx, cy, radius, a1, a2);
      ctx.lineWidth = 15 * scale;
      ctx.lineCap = idx === 0 || idx === ZONE_SEGMENTS.length - 1 ? 'round' : 'butt';
      ctx.strokeStyle = seg.color;
      ctx.stroke();
    });

    // 2. Active progress arc (Download = Blue, Upload = Green, Ping = Purple)
    const phaseColor = this.phase === 'upload' ? '#16a34a' : this.phase === 'ping' ? '#7c3aed' : '#2563eb';
    if (this.currentSpeed > 0.2) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, startAngle, activeAngle);
      ctx.lineWidth = 15 * scale;
      ctx.lineCap = 'round';
      ctx.strokeStyle = phaseColor;
      ctx.stroke();
    }

    // 3. Scale ticks and labels
    ctx.font = `600 ${Math.round(10 * scale)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    SCALE_POINTS.forEach((val) => {
      const angle = this.speedToAngle(val);
      const innerR = radius - 18 * scale;
      const outerR = radius - 10 * scale;
      const labelR = radius - 30 * scale;

      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
      ctx.lineTo(cx + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = val >= 250 ? '#16a34a' : val >= 50 ? '#2563eb' : '#64748b';
      ctx.stroke();

      const label = val >= 1000 ? `${val / 1000}G` : String(val);
      ctx.fillStyle = '#475569';
      ctx.fillText(label, cx + Math.cos(angle) * labelR, cy + Math.sin(angle) * labelR);
    });

    // 4. Clean vibrant needle
    const needleLen = radius - 40 * scale;
    const nx = cx + Math.cos(activeAngle) * needleLen;
    const ny = cy + Math.sin(activeAngle) * needleLen;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(nx, ny);
    ctx.lineWidth = 3 * scale;
    ctx.lineCap = 'round';
    ctx.strokeStyle = phaseColor;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 6 * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    // 5. Digital readout below needle hub
    const displayVal = storageService.formatSpeed(this.currentSpeed, this.unit);
    ctx.font = `700 ${Math.round(36 * scale)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillStyle = this.currentSpeed > 0.2 ? phaseColor : '#0f172a';
    ctx.fillText(displayVal, cx, cy + 44 * scale);

    ctx.font = `600 ${Math.round(12 * scale)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.fillStyle = '#64748b';
    ctx.fillText(this.unit, cx, cy + 68 * scale);
  }
}

export class LiveThroughputChart {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.downloadSamples = [];
    this.uploadSamples = [];
    window.addEventListener('resize', () => this.draw());
  }

  update(downloadSamples = [], uploadSamples = []) {
    this.downloadSamples = downloadSamples;
    this.uploadSamples = uploadSamples;
    this.draw();
  }

  draw() {
    if (!this.canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const width = this.canvas.parentElement?.clientWidth || 600;
    const height = width < 480 ? 170 : 210;

    this.canvas.width = width * dpr;
    this.canvas.height = height * dpr;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(dpr, dpr);

    const ctx = this.ctx;
    ctx.clearRect(0, 0, width, height);

    const pad = { top: 16, right: 20, bottom: 28, left: 46 };
    const gw = Math.max(20, width - pad.left - pad.right);
    const gh = Math.max(20, height - pad.top - pad.bottom);

    const allSpeeds = [
      ...this.downloadSamples.map(s => s.speed),
      ...this.uploadSamples.map(s => s.speed),
      20
    ];
    let maxSpeed = Math.ceil((Math.max(...allSpeeds) * 1.15) / 10) * 10;
    if (maxSpeed < 50) maxSpeed = 50;

    const maxTime = Math.max(
      10,
      ...this.downloadSamples.map(s => s.time),
      ...this.uploadSamples.map(s => s.time)
    );

    const ySteps = 4;
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (let i = 0; i <= ySteps; i++) {
      const yVal = Math.round((maxSpeed / ySteps) * i);
      const y = pad.top + gh - (i / ySteps) * gh;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(width - pad.right, y);
      ctx.strokeStyle = i === 0 ? '#94a3b8' : '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillText(String(yVal), pad.left - 8, y);
    }

    const xSteps = 5;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 0; i <= xSteps; i++) {
      const tVal = Math.round((maxTime / xSteps) * i);
      const x = pad.left + (i / xSteps) * gw;
      ctx.fillText(`${tVal}s`, x, pad.top + gh + 8);
    }

    const drawSeries = (samples, strokeColor, fillColor) => {
      if (!samples || samples.length < 2) return;
      const pts = samples.map(s => ({
        x: pad.left + (Math.min(s.time, maxTime) / maxTime) * gw,
        y: pad.top + gh - (Math.min(s.speed, maxSpeed) / maxSpeed) * gh
      }));

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pad.top + gh);
      pts.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.lineTo(pts[pts.length - 1].x, pad.top + gh);
      ctx.closePath();
      ctx.fillStyle = fillColor;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    };

    drawSeries(this.downloadSamples, '#2563eb', 'rgba(37, 99, 235, 0.14)');
    drawSeries(this.uploadSamples, '#16a34a', 'rgba(22, 163, 74, 0.14)');
  }
}
