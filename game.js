(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  let width = window.innerWidth;
  let height = window.innerHeight;

  // Deterministic pseudo-random helper for consistent scene layout
  function mulberry32(seed) {
    return function () {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Scene elements regenerated on resize
  let roots = [];
  let mushrooms = [];
  let spores = [];
  let stalactites = [];

  const PALETTE = {
    bgTop: '#05080f',
    bgMid: '#09101a',
    bgBottom: '#0d1620',
    rockDark: '#070b12',
    rockMid: '#0c131d',
    hyphae: 'rgba(94, 234, 212, 0.16)',
    hyphaeBright: 'rgba(125, 249, 255, 0.35)',
    mushColors: [
      { cap: '#2dd4bf', glow: 'rgba(45, 212, 191, 0.22)', stem: '#134e4a' }, // Teal
      { cap: '#38bdf8', glow: 'rgba(56, 189, 248, 0.20)', stem: '#0c4a6e' }, // Sky cyan
      { cap: '#a78bfa', glow: 'rgba(167, 139, 250, 0.18)', stem: '#3b0764' }, // Soft violet
      { cap: '#fbbf24', glow: 'rgba(251, 191, 36, 0.14)', stem: '#451a03' }   // Warm amber
    ]
  };

  function buildScene() {
    const rand = mulberry32(4207);
    roots = [];
    mushrooms = [];
    spores = [];
    stalactites = [];

    // Ceiling stalactites & rocky silhouettes
    const stalactiteCount = Math.max(10, Math.floor(width / 110));
    for (let i = 0; i < stalactiteCount; i++) {
      const x = (i / stalactiteCount) * width + rand() * 80 - 40;
      const w = 35 + rand() * 75;
      const h = 40 + rand() * (height * 0.16);
      stalactites.push({ x, w, h });
    }

    // Mycelium root networks along the floor and sides
    const rootCount = Math.max(14, Math.floor(width / 90));
    for (let i = 0; i < rootCount; i++) {
      const startX = rand() * width;
      const startY = height - rand() * (height * 0.18);
      const cp1x = startX + (rand() - 0.5) * 260;
      const cp1y = startY - 30 - rand() * 90;
      const endX = startX + (rand() - 0.5) * 380;
      const endY = height - rand() * (height * 0.12);
      roots.push({
        startX,
        startY,
        cp1x,
        cp1y,
        endX,
        endY,
        width: 1 + rand() * 1.8,
        hasNode: rand() > 0.35
      });
    }

    // Glowing mushrooms clustered near edges and floor, keeping center clear for gameplay
    const clusterCount = Math.max(8, Math.floor(width / 140));
    for (let c = 0; c < clusterCount; c++) {
      const baseX = (c + 0.5) * (width / clusterCount) + (rand() - 0.5) * 70;
      const baseY = height - (10 + rand() * (height * 0.1));
      const countInCluster = 1 + Math.floor(rand() * 3);
      const color = PALETTE.mushColors[Math.floor(rand() * PALETTE.mushColors.length)];

      for (let m = 0; m < countInCluster; m++) {
        const offsetX = (rand() - 0.5) * 44;
        const scale = 0.65 + rand() * 0.9;
        const stemH = (26 + rand() * 48) * scale;
        const capW = (22 + rand() * 30) * scale;
        const capH = (12 + rand() * 14) * scale;
        const lean = (rand() - 0.5) * 14;
        mushrooms.push({
          x: baseX + offsetX,
          y: baseY + (rand() - 0.5) * 10,
          stemH,
          capW,
          capH,
          lean,
          color,
          phase: rand() * Math.PI * 2
        });
      }
    }

    // Floating bioluminescent spores
    const sporeCount = Math.max(28, Math.floor((width * height) / 32000));
    for (let i = 0; i < sporeCount; i++) {
      spores.push({
        x: rand() * width,
        y: rand() * height,
        r: 1 + rand() * 2.2,
        vx: (rand() - 0.5) * 0.18,
        vy: -0.12 - rand() * 0.25,
        alpha: 0.2 + rand() * 0.45,
        phase: rand() * Math.PI * 2,
        tint: rand() > 0.3 ? '94, 234, 212' : '167, 139, 250'
      });
    }
  }

  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildScene();
  }

  function drawBackground() {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, PALETTE.bgTop);
    bgGrad.addColorStop(0.55, PALETTE.bgMid);
    bgGrad.addColorStop(1, PALETTE.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle soft ambient cavern glow in upper-center
    const ambient = ctx.createRadialGradient(
      width * 0.5,
      height * 0.42,
      20,
      width * 0.5,
      height * 0.42,
      Math.max(width, height) * 0.55
    );
    ambient.addColorStop(0, 'rgba(20, 83, 89, 0.14)');
    ambient.addColorStop(0.6, 'rgba(12, 34, 54, 0.08)');
    ambient.addColorStop(1, 'rgba(5, 8, 15, 0)');
    ctx.fillStyle = ambient;
    ctx.fillRect(0, 0, width, height);
  }

  function drawCavernSilhouettes() {
    // Ceiling stalactites
    ctx.fillStyle = PALETTE.rockDark;
    for (const s of stalactites) {
      ctx.beginPath();
      ctx.moveTo(s.x - s.w / 2, 0);
      ctx.quadraticCurveTo(s.x - s.w * 0.15, s.h * 0.6, s.x, s.h);
      ctx.quadraticCurveTo(s.x + s.w * 0.15, s.h * 0.6, s.x + s.w / 2, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Uneven subterranean floor ridge
    ctx.fillStyle = PALETTE.rockMid;
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, height * 0.88);
    ctx.quadraticCurveTo(width * 0.25, height * 0.84, width * 0.5, height * 0.89);
    ctx.quadraticCurveTo(width * 0.78, height * 0.93, width, height * 0.86);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  }

  function drawMyceliumRoots(time) {
    ctx.lineCap = 'round';
    for (const r of roots) {
      ctx.strokeStyle = PALETTE.hyphae;
      ctx.lineWidth = r.width;
      ctx.beginPath();
      ctx.moveTo(r.startX, r.startY);
      ctx.quadraticCurveTo(r.cp1x, r.cp1y, r.endX, r.endY);
      ctx.stroke();

      if (r.hasNode) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 0.0018 + r.startX * 0.01);
        ctx.fillStyle = `rgba(94, 234, 212, ${0.15 + pulse * 0.25})`;
        ctx.beginPath();
        ctx.arc(r.cp1x, r.cp1y, 2 + pulse * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawMushrooms(time) {
    for (const m of mushrooms) {
      const pulse = 0.85 + 0.15 * Math.sin(time * 0.002 + m.phase);
      const topX = m.x + m.lean;
      const topY = m.y - m.stemH;

      // Soft bioluminescent halo
      const glowRadius = m.capW * 1.9 * pulse;
      const glow = ctx.createRadialGradient(topX, topY, 2, topX, topY, glowRadius);
      glow.addColorStop(0, m.color.glow);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(topX, topY, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // Stem
      ctx.strokeStyle = m.color.stem;
      ctx.lineWidth = Math.max(2.5, m.capW * 0.16);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.quadraticCurveTo(m.x + m.lean * 0.3, m.y - m.stemH * 0.5, topX, topY);
      ctx.stroke();

      // Cap
      ctx.fillStyle = m.color.cap;
      ctx.globalAlpha = 0.78 * pulse;
      ctx.beginPath();
      ctx.ellipse(topX, topY, m.capW * 0.5, m.capH * 0.55, 0, Math.PI, 0);
      ctx.quadraticCurveTo(topX, topY + m.capH * 0.22, topX - m.capW * 0.5, topY);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function updateAndDrawSpores(time) {
    for (const s of spores) {
      s.x += s.vx + Math.sin(time * 0.001 + s.phase) * 0.08;
      s.y += s.vy;

      if (s.y < -10) {
        s.y = height + 10;
        s.x = (s.x + width) % width;
      }
      if (s.x < -10) s.x = width + 10;
      if (s.x > width + 10) s.x = -10;

      const twinkle = 0.6 + 0.4 * Math.sin(time * 0.003 + s.phase);
      ctx.fillStyle = `rgba(${s.tint}, ${s.alpha * twinkle})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const screens = {
    menu: document.getElementById('menuScreen'),
    instructions: document.getElementById('instructionsScreen'),
    game: document.getElementById('gameScreen'),
    win: document.getElementById('winScreen'),
    lose: document.getElementById('loseScreen')
  };

  const startGameBtn = document.getElementById('startGameBtn');
  const instructionsBtn = document.getElementById('instructionsBtn');
  const backFromInstructionsBtn = document.getElementById('backFromInstructionsBtn');
  const backToMenuBtn = document.getElementById('backToMenuBtn');
  const levelCards = document.querySelectorAll('.level-card');
  const hudLevelNum = document.getElementById('hudLevelNum');
  const hudLevelName = document.getElementById('hudLevelName');
  const hudObjective = document.getElementById('hudObjective');
  const hudAlignmentStatus = document.getElementById('hudAlignmentStatus');
  const hudTimer = document.getElementById('hudTimer');
  const hudPills = document.querySelectorAll('#hudSwitchPills .hud-pill');
  const nextConstellationBtn = document.getElementById('nextConstellationBtn');
  const muteBtn = document.getElementById('muteBtn');
  const retryLevelBtn = document.getElementById('retryLevelBtn');
  const loseToMenuBtn = document.getElementById('loseToMenuBtn');
  const winRestartBtn = document.getElementById('winRestartBtn');
  const winToMenuBtn = document.getElementById('winToMenuBtn');
  const winSummary = document.getElementById('winSummary');
  const tutorialBanner = document.getElementById('tutorialBanner');
  const tutorialText = document.getElementById('tutorialText');
  // --- Lightweight Web Audio Sound Engine ---
  const SoundEngine = {
    ctx: null,
    muted: false,
    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    },
    playTone(freq, duration, type = 'sine', volume = 0.08, endFreq = null) {
      if (this.muted) return;
      this.ensureContext();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    },
    playRotate() {
      this.playTone(320, 0.07, 'triangle', 0.06, 420);
    },
    playAlign() {
      this.playTone(587.33, 0.18, 'sine', 0.08, 880);
    },
    playTriangulate() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 0.32, 'sine', 0.07), i * 70);
      });
    },
    playEmp() {
      this.playTone(180, 0.45, 'sawtooth', 0.07, 55);
    },
    playError() {
      this.playTone(160, 0.15, 'square', 0.04, 110);
    },
    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }
  };

  muteBtn.addEventListener('click', () => {
    const muted = SoundEngine.toggleMute();
    muteBtn.textContent = muted ? '🔇' : '🔊';
  });

  const feedbackToast = document.getElementById('feedbackToast');
  let feedbackTimeout = null;

  function showFeedback(message) {
    feedbackToast.textContent = message;
    feedbackToast.classList.remove('hidden');
    clearTimeout(feedbackTimeout);
    feedbackTimeout = setTimeout(() => {
      feedbackToast.classList.add('hidden');
    }, 2400);
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  let currentScreen = 'menu';
  let selectedLevel = { id: '1', name: 'Spore Awakening' };
  let triangulationsCompleted = 0;
  const triangulationsTarget = 3;
  let constellationSolved = false;
  let lastUsedSwitch = null;
  let empNextTime = 0;
  let empWaveAlpha = 0;
  let levelTimeRemaining = 90;
  let lastFrameTime = performance.now();

  function formatTime(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const mins = String(Math.floor(s / 60)).padStart(2, '0');
    const secs = String(s % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  // --- Interactive Game Object Classes ---

  class StarMarker {
    constructor({ id, angle, radiusRatio, color = '#5eead4', label = '' }) {
      this.id = id;
      this.angle = angle;
      this.radiusRatio = radiusRatio;
      this.color = color;
      this.label = label;
      this.x = 0;
      this.y = 0;
      this.radius = 9;
      this.hovered = false;
      this.aligned = false;
      this.pulsePhase = id * 1.3;
    }

    updatePosition(cx, cy, baseRadius) {
      const r = baseRadius * this.radiusRatio;
      this.x = cx + Math.cos(this.angle) * r;
      this.y = cy + Math.sin(this.angle) * r;
    }

    contains(px, py) {
      return Math.hypot(px - this.x, py - this.y) <= this.radius + 8;
    }

    draw(ctx, time) {
      const pulse = 0.85 + 0.15 * Math.sin(time * 0.004 + this.pulsePhase);
      const glowR = (this.aligned ? 28 : this.hovered ? 22 : 16) * pulse;

      const glow = ctx.createRadialGradient(this.x, this.y, 1, this.x, this.y, glowR);
      glow.addColorStop(0, this.aligned ? 'rgba(251, 191, 36, 0.75)' : 'rgba(94, 234, 212, 0.55)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(this.x, this.y, glowR, 0, Math.PI * 2);
      ctx.fill();

      // 4-point star shape
      const outer = (this.hovered ? 10 : 8) * pulse;
      const inner = outer * 0.38;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.fillStyle = this.aligned ? '#fde68a' : this.color;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? outer : inner;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  class FungalNetworkPath {
    constructor(fromMarker, toMarker, isTriangulationEdge = true) {
      this.from = fromMarker;
      this.to = toMarker;
      this.isTriangulationEdge = isTriangulationEdge;
      this.active = false;
      this.partial = false;
    }

    update() {
      const fromAligned = Boolean(this.from.aligned);
      const toAligned = Boolean(this.to.aligned);
      this.active = fromAligned && toAligned;
      this.partial = !this.active && (fromAligned || toAligned);
    }

    draw(ctx, cx, cy, time) {
      const midX = (this.from.x + this.to.x) * 0.5;
      const midY = (this.from.y + this.to.y) * 0.5;
      const pull = this.isTriangulationEdge ? 0.25 : -0.18;
      const cpX = midX + (cx - midX) * pull;
      const cpY = midY + (cy - midY) * pull;

      ctx.save();
      ctx.lineCap = 'round';

      // Main hyphae strand
      ctx.beginPath();
      ctx.moveTo(this.from.x, this.from.y);
      ctx.quadraticCurveTo(cpX, cpY, this.to.x, this.to.y);

      if (this.active) {
        const pulse = 0.65 + 0.35 * Math.sin(time * 0.005);
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.6 + pulse * 0.35})`;
        ctx.lineWidth = this.isTriangulationEdge ? 3.2 : 2.4;
        ctx.shadowColor = 'rgba(251, 191, 36, 0.65)';
        ctx.shadowBlur = 12;
      } else if (this.partial) {
        ctx.strokeStyle = 'rgba(94, 234, 212, 0.55)';
        ctx.lineWidth = 2.2;
        ctx.shadowColor = 'rgba(94, 234, 212, 0.35)';
        ctx.shadowBlur = 6;
      } else {
        ctx.strokeStyle = 'rgba(94, 234, 212, 0.24)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 6]);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;

      // Traveling bioluminescent pulse along active paths
      if (this.active) {
        const t = (time * 0.0007) % 1;
        const inv = 1 - t;
        const px = inv * inv * this.from.x + 2 * inv * t * cpX + t * t * this.to.x;
        const py = inv * inv * this.from.y + 2 * inv * t * cpY + t * t * this.to.y;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  class AltitudeRing {
    constructor({ index, radiusRatio, stepCount = 8, startStep = 0, targetStep = 0, color = '#2dd4bf' }) {
      this.index = index;
      this.radiusRatio = radiusRatio;
      this.stepCount = stepCount;
      this.stepAngle = (Math.PI * 2) / stepCount;
      this.currentStep = startStep;
      this.targetStep = targetStep;
      this.angle = startStep * this.stepAngle;
      this.targetRotation = this.angle;
      this.targetAngle = targetStep * this.stepAngle;
      this.color = color;
      this.hovered = false;
      this.selected = false;
    }

    stepBy(deltaSteps) {
      const wasAligned = this.isAligned();
      this.currentStep = (this.currentStep + deltaSteps + this.stepCount) % this.stepCount;
      this.targetRotation += deltaSteps * this.stepAngle;
      SoundEngine.playRotate();
      if (!wasAligned && this.currentStep === this.targetStep) {
        SoundEngine.playAlign();
      }
    }

    update() {
      // Smoothly interpolate toward targetRotation
      const diff = this.targetRotation - this.angle;
      if (Math.abs(diff) < 0.002) {
        this.angle = this.targetRotation;
      } else {
        this.angle += diff * 0.18;
      }
    }

    isAligned(tolerance = 0.08) {
      const diff = Math.atan2(
        Math.sin(this.angle - this.targetAngle),
        Math.cos(this.angle - this.targetAngle)
      );
      return Math.abs(diff) <= tolerance;
    }

    draw(ctx, cx, cy, baseRadius) {
      const r = baseRadius * this.radiusRatio;
      const aligned = this.isAligned();

      ctx.save();
      ctx.translate(cx, cy);

      // Fixed alignment position detents on the ring track
      for (let i = 0; i < this.stepCount; i++) {
        const a = i * this.stepAngle;
        const isTarget = i === this.targetStep;
        ctx.fillStyle = isTarget
          ? 'rgba(251, 191, 36, 0.55)'
          : 'rgba(148, 163, 184, 0.25)';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r, Math.sin(a) * r, isTarget ? 3.5 : 2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.rotate(this.angle);

      // Selection halo
      if (this.selected) {
        ctx.strokeStyle = 'rgba(94, 234, 212, 0.22)';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Main ring circle
      ctx.strokeStyle = aligned
        ? 'rgba(251, 191, 36, 0.88)'
        : this.selected || this.hovered
          ? 'rgba(125, 249, 255, 0.85)'
          : 'rgba(45, 212, 191, 0.45)';
      ctx.lineWidth = aligned || this.selected ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      // Degree ticks
      const tickCount = 24;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      for (let i = 0; i < tickCount; i++) {
        const a = (i / tickCount) * Math.PI * 2;
        const inner = r - (i % 6 === 0 ? 8 : 4);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
      }

      // Alignment notch marker on the ring
      ctx.fillStyle = aligned ? '#fbbf24' : '#5eead4';
      ctx.beginPath();
      ctx.arc(r, 0, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  class AlignmentSwitch {
    constructor({ id, ringIndex, angle, label }) {
      this.id = id;
      this.ringIndex = ringIndex;
      this.angle = angle;
      this.label = label;
      this.x = 0;
      this.y = 0;
      this.radius = 15;
      this.hovered = false;
      this.activeFlash = 0;
      this.lockedUntil = 0;
    }

    isLocked(time) {
      return time < this.lockedUntil;
    }

    updatePosition(cx, cy, baseRadius) {
      const r = baseRadius * 1.18;
      this.x = cx + Math.cos(this.angle) * r;
      this.y = cy + Math.sin(this.angle) * r;
    }

    contains(px, py) {
      return Math.hypot(px - this.x, py - this.y) <= this.radius + 4;
    }

    trigger(astrolabe) {
      if (this.isLocked(performance.now())) {
        SoundEngine.playError();
        showFeedback(`Switch ${this.label} is temporarily locked by EMP.`);
        return;
      }
      astrolabe.selectRing(this.ringIndex);
      astrolabe.rotateSelectedRing(1);
      this.activeFlash = 1;
      lastUsedSwitch = this;
    }

    draw(ctx, time = performance.now()) {
      if (this.activeFlash > 0) this.activeFlash = Math.max(0, this.activeFlash - 0.06);
      const locked = this.isLocked(time);

      ctx.save();
      ctx.fillStyle = locked
        ? 'rgba(76, 29, 49, 0.85)'
        : this.hovered
          ? 'rgba(20, 83, 89, 0.9)'
          : 'rgba(13, 22, 34, 0.85)';
      ctx.strokeStyle = locked
        ? '#f43f5e'
        : this.activeFlash > 0
          ? '#fbbf24'
          : this.hovered
            ? '#5eead4'
            : 'rgba(45, 212, 191, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = locked ? '#fda4af' : '#e2e8f0';
      ctx.font = '600 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(locked ? 'LOCK' : this.label, this.x, this.y);
      ctx.restore();
    }
  }

  class AstrolabeDevice {
    constructor(centerXRatio = 0.5, centerYRatio = 0.53, scaleRatio = 0.3) {
      this.centerXRatio = centerXRatio;
      this.centerYRatio = centerYRatio;
      this.scaleRatio = scaleRatio;
      this.rings = [
        new AltitudeRing({ index: 0, radiusRatio: 0.42, stepCount: 8, startStep: 2, targetStep: 0 }),
        new AltitudeRing({ index: 1, radiusRatio: 0.66, stepCount: 8, startStep: 5, targetStep: 2 }),
        new AltitudeRing({ index: 2, radiusRatio: 0.9, stepCount: 8, startStep: 1, targetStep: 4 })
      ];
      this.selectedRingIndex = 0;
      this.rings[0].selected = true;
      this.allAligned = false;

      this.switches = [
        new AlignmentSwitch({ id: 0, ringIndex: 0, angle: -Math.PI * 0.75, label: 'R1' }),
        new AlignmentSwitch({ id: 1, ringIndex: 1, angle: -Math.PI * 0.25, label: 'R2' }),
        new AlignmentSwitch({ id: 2, ringIndex: 2, angle: Math.PI * 0.5, label: 'R3' })
      ];

      this.markers = [
        new StarMarker({ id: 0, angle: 0, radiusRatio: 0.42, label: 'Alpha' }),
        new StarMarker({ id: 1, angle: Math.PI * 0.5, radiusRatio: 0.66, label: 'Beta' }),
        new StarMarker({ id: 2, angle: Math.PI, radiusRatio: 0.9, label: 'Gamma' })
      ];

      this.paths = [
        new FungalNetworkPath(this.markers[0], this.markers[1], true),
        new FungalNetworkPath(this.markers[1], this.markers[2], true),
        new FungalNetworkPath(this.markers[2], this.markers[0], true)
      ];

      // Outward branching hyphae connecting star markers to peripheral grove stations
      this.groveStations = [
        { angle: -Math.PI * 0.15, radiusRatio: 1.38, x: 0, y: 0, aligned: true },
        { angle: Math.PI * 0.65, radiusRatio: 1.38, x: 0, y: 0, aligned: true },
        { angle: Math.PI * 1.15, radiusRatio: 1.38, x: 0, y: 0, aligned: true }
      ];
      this.branchPaths = [
        new FungalNetworkPath(this.markers[0], this.groveStations[0], false),
        new FungalNetworkPath(this.markers[1], this.groveStations[1], false),
        new FungalNetworkPath(this.markers[2], this.groveStations[2], false)
      ];

      // Dormant spore dead-end nodes (activated after tutorial stage 1)
      this.deadEndNodes = [
        { angle: Math.PI * 0.28, radiusRatio: 1.32, x: 0, y: 0, warnFlash: 0, hovered: false },
        { angle: Math.PI * 0.88, radiusRatio: 1.32, x: 0, y: 0, warnFlash: 0, hovered: false },
        { angle: -Math.PI * 0.48, radiusRatio: 1.32, x: 0, y: 0, warnFlash: 0, hovered: false }
      ];
    }

    getGeometry(w, h) {
      return {
        cx: w * this.centerXRatio,
        cy: h * this.centerYRatio,
        baseRadius: Math.min(w, h) * this.scaleRatio
      };
    }

    selectRing(index) {
      if (index < 0 || index >= this.rings.length) return;
      this.selectedRingIndex = index;
      this.rings.forEach((r, i) => {
        r.selected = i === index;
      });
    }

    rotateSelectedRing(deltaSteps) {
      const ring = this.rings[this.selectedRingIndex];
      if (ring) ring.stepBy(deltaSteps);
    }

    update(w, h) {
      const { cx, cy, baseRadius } = this.getGeometry(w, h);
      this.rings.forEach((r) => r.update());
      this.markers.forEach((m, idx) => {
        m.updatePosition(cx, cy, baseRadius);
        m.aligned = this.rings[idx] ? this.rings[idx].isAligned() : false;
      });
      this.switches.forEach((sw) => sw.updatePosition(cx, cy, baseRadius));
      this.groveStations.forEach((st) => {
        const r = baseRadius * st.radiusRatio;
        st.x = cx + Math.cos(st.angle) * r;
        st.y = cy + Math.sin(st.angle) * r;
      });
      this.deadEndNodes.forEach((dn) => {
        const r = baseRadius * dn.radiusRatio;
        dn.x = cx + Math.cos(dn.angle) * r;
        dn.y = cy + Math.sin(dn.angle) * r;
        if (dn.warnFlash > 0) dn.warnFlash = Math.max(0, dn.warnFlash - 0.04);
      });
      this.paths.forEach((p) => p.update());
      this.branchPaths.forEach((p) => p.update());
      this.allAligned = this.rings.every((r) => r.isAligned());
    }

    handlePointerMove(px, py) {
      let overInteractive = false;
      for (const sw of this.switches) {
        sw.hovered = sw.contains(px, py);
        if (sw.hovered) overInteractive = true;
      }
      for (const m of this.markers) {
        m.hovered = m.contains(px, py);
        if (m.hovered) overInteractive = true;
      }
      if (selectedLevel.id === '1' && triangulationsCompleted >= 1) {
        for (const dn of this.deadEndNodes) {
          dn.hovered = Math.hypot(px - dn.x, py - dn.y) <= 16;
          if (dn.hovered) overInteractive = true;
        }
      }
      const { cx, cy, baseRadius } = this.getGeometry(width, height);
      const dist = Math.hypot(px - cx, py - cy);
      for (const r of this.rings) {
        const ringR = baseRadius * r.radiusRatio;
        r.hovered = Math.abs(dist - ringR) <= 14;
        if (r.hovered) overInteractive = true;
      }
      return overInteractive;
    }

    handlePointerDown(px, py) {
      for (const sw of this.switches) {
        if (sw.contains(px, py)) {
          sw.trigger(this);
          return true;
        }
      }
      if (selectedLevel.id === '1' && triangulationsCompleted >= 1) {
        for (let i = 0; i < this.deadEndNodes.length; i++) {
          const dn = this.deadEndNodes[i];
          const from = this.markers[i % this.markers.length];
          const hitNode = Math.hypot(px - dn.x, py - dn.y) <= 16;
          const hitPath = distToSegment(px, py, from.x, from.y, dn.x, dn.y) <= 10;
          if (hitNode || hitPath) {
            dn.warnFlash = 1;
            SoundEngine.playError();
            showFeedback('Blocked Pathway: Dormant spore dead-end cannot carry the signal.');
            return true;
          }
        }
      }
      const { cx, cy, baseRadius } = this.getGeometry(width, height);
      const dist = Math.hypot(px - cx, py - cy);
      for (const r of this.rings) {
        const ringR = baseRadius * r.radiusRatio;
        if (Math.abs(dist - ringR) <= 14) {
          this.selectRing(r.index);
          const dir = px >= cx ? 1 : -1;
          r.stepBy(dir);
          return true;
        }
      }
      return false;
    }

    drawBearings(ctx, cx, cy, baseRadius) {
      const outerR = baseRadius * 1.04;

      // Outer bearing compass circle
      ctx.save();
      ctx.strokeStyle = this.allAligned
        ? 'rgba(251, 191, 36, 0.45)'
        : 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.stroke();

      // Target star bearing indicators & sightlines
      this.markers.forEach((m, idx) => {
        const bx = cx + Math.cos(m.angle) * outerR;
        const by = cy + Math.sin(m.angle) * outerR;
        const deg = Math.round(((m.angle * 180) / Math.PI + 360) % 360);

        // Faint radial sightline from outer bearing to star marker
        ctx.strokeStyle = m.aligned
          ? 'rgba(251, 191, 36, 0.45)'
          : 'rgba(94, 234, 212, 0.18)';
        ctx.lineWidth = m.aligned ? 1.5 : 1;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.setLineDash([]);

        // Bearing diamond indicator
        ctx.fillStyle = m.aligned ? '#fbbf24' : '#5eead4';
        ctx.beginPath();
        ctx.arc(bx, by, m.aligned ? 4.5 : 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Bearing degree label
        const lx = cx + Math.cos(m.angle) * (outerR + 18);
        const ly = cy + Math.sin(m.angle) * (outerR + 18);
        ctx.fillStyle = m.aligned ? '#fde68a' : 'rgba(148, 163, 184, 0.8)';
        ctx.font = '600 11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`R${idx + 1} · ${deg}°`, lx, ly);
      });
      ctx.restore();
    }

    loadConstellation(seedOffset = 0) {
      const presets = [
        [0, 2, 4],
        [1, 5, 7],
        [3, 6, 0]
      ];
      const targets = presets[seedOffset % presets.length];
      this.rings.forEach((ring, i) => {
        ring.targetStep = targets[i];
        ring.targetAngle = targets[i] * ring.stepAngle;
        ring.currentStep = (targets[i] + 2 + i) % ring.stepCount;
        ring.angle = ring.currentStep * ring.stepAngle;
        ring.targetRotation = ring.angle;
      });
      this.markers.forEach((m, i) => {
        m.angle = this.rings[i].targetAngle;
      });
      this.allAligned = false;
    }

    drawTriangulationField(ctx, time) {
      if (!this.allAligned || this.markers.length < 3) return;
      const pulse = 0.08 + 0.05 * Math.sin(time * 0.004);
      ctx.save();
      ctx.fillStyle = `rgba(251, 191, 36, ${pulse})`;
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.markers[0].x, this.markers[0].y);
      for (let i = 1; i < this.markers.length; i++) {
        ctx.lineTo(this.markers[i].x, this.markers[i].y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    draw(ctx, w, h, time) {
      const { cx, cy, baseRadius } = this.getGeometry(w, h);

      // Central astrolabe hub
      ctx.save();
      ctx.fillStyle = this.allAligned ? 'rgba(251, 191, 36, 0.28)' : 'rgba(20, 83, 89, 0.35)';
      ctx.strokeStyle = this.allAligned ? '#fbbf24' : 'rgba(45, 212, 191, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      this.drawBearings(ctx, cx, cy, baseRadius);
      this.drawTriangulationField(ctx, time);
      for (const path of this.branchPaths) path.draw(ctx, cx, cy, time);
      for (const path of this.paths) path.draw(ctx, cx, cy, time);
      for (const st of this.groveStations) {
        ctx.save();
        ctx.fillStyle = this.allAligned ? '#fbbf24' : 'rgba(94, 234, 212, 0.55)';
        ctx.beginPath();
        ctx.arc(st.x, st.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (selectedLevel.id === '1' && triangulationsCompleted >= 1) {
        this.deadEndNodes.forEach((dn, idx) => {
          const from = this.markers[idx % this.markers.length];
          ctx.save();
          ctx.strokeStyle = dn.warnFlash > 0
            ? `rgba(244, 63, 94, ${0.45 + dn.warnFlash * 0.5})`
            : 'rgba(148, 163, 184, 0.25)';
          ctx.lineWidth = dn.warnFlash > 0 ? 2.5 : 1.5;
          ctx.setLineDash([3, 6]);
          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.lineTo(dn.x, dn.y);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = dn.warnFlash > 0 ? '#f43f5e' : 'rgba(100, 116, 139, 0.55)';
          ctx.strokeStyle = dn.hovered ? '#fda4af' : 'rgba(148, 163, 184, 0.4)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(dn.x, dn.y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });
      }
      for (const ring of this.rings) ring.draw(ctx, cx, cy, baseRadius);
      for (const marker of this.markers) marker.draw(ctx, time);
      for (const sw of this.switches) sw.draw(ctx, time);

      // Tutorial highlight on the next unaligned switch in Level 1
      if (selectedLevel.id === '1' && triangulationsCompleted === 0 && !this.allAligned) {
        const nextRingIdx = this.rings.findIndex((r) => !r.isAligned());
        const targetSw = this.switches[nextRingIdx];
        if (targetSw) {
          const pulseR = targetSw.radius + 6 + 3 * Math.sin(time * 0.006);
          ctx.save();
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(targetSw.x, targetSw.y, pulseR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  const astrolabe = new AstrolabeDevice(0.5, 0.53, 0.3);
  const leftAstrolabe = new AstrolabeDevice(0.3, 0.54, 0.21);
  const rightAstrolabe = new AstrolabeDevice(0.7, 0.54, 0.21);
  let activeKeyboardAstrolabe = astrolabe;

  function getActiveDevices() {
    return selectedLevel.id === '2' ? [leftAstrolabe, rightAstrolabe] : [astrolabe];
  }

  function showScreen(name) {
    currentScreen = name;
    Object.entries(screens).forEach(([key, el]) => {
      el.classList.toggle('active', key === name);
    });
  }

  levelCards.forEach((card) => {
    card.addEventListener('click', () => {
      levelCards.forEach((c) => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedLevel = {
        id: card.dataset.level,
        name: card.dataset.name
      };
    });
  });

  function startLevel() {
    hudLevelNum.textContent = selectedLevel.id.padStart(2, '0');
    hudLevelName.textContent = selectedLevel.name;
    triangulationsCompleted = 0;
    constellationSolved = false;
    hudObjective.textContent = `Triangulations: 0 / ${triangulationsTarget}`;
    nextConstellationBtn.classList.add('hidden');
    tutorialBanner.classList.toggle('hidden', selectedLevel.id !== '1');
    tutorialText.innerHTML =
      'Click <b>R1–R3</b> or use <b>Arrow Keys</b> (↑/↓ select ring, ←/→ rotate) to align each ring\'s notch with its golden star target.';
    astrolabe.loadConstellation(0);
    leftAstrolabe.loadConstellation(0);
    rightAstrolabe.loadConstellation(1);
    activeKeyboardAstrolabe = selectedLevel.id === '2' ? leftAstrolabe : astrolabe;
    lastUsedSwitch = null;
    empNextTime = performance.now() + 9000;
    empWaveAlpha = 0;
    levelTimeRemaining = selectedLevel.id === '2' ? 60 : 90;
    hudTimer.textContent = formatTime(levelTimeRemaining);
    hudTimer.classList.remove('urgent');
    lastFrameTime = performance.now();
    showScreen('game');
  }

  startGameBtn.addEventListener('click', startLevel);
  retryLevelBtn.addEventListener('click', startLevel);
  loseToMenuBtn.addEventListener('click', () => showScreen('menu'));
  winRestartBtn.addEventListener('click', startLevel);
  winToMenuBtn.addEventListener('click', () => showScreen('menu'));

  nextConstellationBtn.addEventListener('click', () => {
    constellationSolved = false;
    nextConstellationBtn.classList.add('hidden');
    astrolabe.loadConstellation(triangulationsCompleted);
    leftAstrolabe.loadConstellation(triangulationsCompleted);
    rightAstrolabe.loadConstellation(triangulationsCompleted + 1);
  });

  instructionsBtn.addEventListener('click', () => showScreen('instructions'));
  backFromInstructionsBtn.addEventListener('click', () => showScreen('menu'));
  backToMenuBtn.addEventListener('click', () => showScreen('menu'));

  canvas.addEventListener('pointermove', (e) => {
    if (currentScreen !== 'game') {
      canvas.style.cursor = 'default';
      return;
    }
    const over = getActiveDevices().some((dev) => dev.handlePointerMove(e.clientX, e.clientY));
    canvas.style.cursor = over ? 'pointer' : 'default';
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (currentScreen !== 'game') return;
    for (const dev of getActiveDevices()) {
      if (dev.handlePointerDown(e.clientX, e.clientY)) {
        activeKeyboardAstrolabe = dev;
        break;
      }
    }
  });

  window.addEventListener('keydown', (e) => {
    if (currentScreen !== 'game') return;
    if (e.key === 'Tab' && selectedLevel.id === '2') {
      e.preventDefault();
      activeKeyboardAstrolabe =
        activeKeyboardAstrolabe === leftAstrolabe ? rightAstrolabe : leftAstrolabe;
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      activeKeyboardAstrolabe.rotateSelectedRing(-1);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      activeKeyboardAstrolabe.rotateSelectedRing(1);
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      activeKeyboardAstrolabe.selectRing(
        (activeKeyboardAstrolabe.selectedRingIndex + 1) % activeKeyboardAstrolabe.rings.length
      );
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      activeKeyboardAstrolabe.selectRing(
        (activeKeyboardAstrolabe.selectedRingIndex + activeKeyboardAstrolabe.rings.length - 1) %
          activeKeyboardAstrolabe.rings.length
      );
    } else if (e.key === '1' || e.key === '2' || e.key === '3') {
      activeKeyboardAstrolabe.selectRing(Number(e.key) - 1);
    }
  });

  function render(time) {
    const dt = Math.min(0.1, (time - lastFrameTime) / 1000);
    lastFrameTime = time;

    drawBackground();
    drawCavernSilhouettes();
    drawMyceliumRoots(time);
    drawMushrooms(time);
    updateAndDrawSpores(time);

    if (currentScreen === 'game') {
      if (triangulationsCompleted < triangulationsTarget) {
        levelTimeRemaining = Math.max(0, levelTimeRemaining - dt);
        hudTimer.textContent = formatTime(levelTimeRemaining);
        hudTimer.classList.toggle('urgent', levelTimeRemaining <= 15);
        if (levelTimeRemaining <= 0) {
          showScreen('lose');
        }
      }
      const devices = getActiveDevices();
      if (selectedLevel.id === '2') {
        // Split-lane ambient divider & bridging hyphae
        ctx.save();
        ctx.strokeStyle = 'rgba(167, 139, 250, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.moveTo(width * 0.5, height * 0.16);
        ctx.lineTo(width * 0.5, height * 0.86);
        ctx.stroke();
        ctx.setLineDash([]);

        // Periodic EMP pulse system
        const timeUntilEmp = empNextTime - time;
        if (timeUntilEmp <= 2500 && timeUntilEmp > 0) {
          ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
          ctx.font = '600 13px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('⚠ EMP Surge Incoming…', width * 0.5, height * 0.13);
        } else if (timeUntilEmp <= 0) {
          empNextTime = time + 10000;
          empWaveAlpha = 0.8;
          SoundEngine.playEmp();
          if (lastUsedSwitch) {
            lastUsedSwitch.lockedUntil = time + 4000;
          }
        }

        if (empWaveAlpha > 0) {
          empWaveAlpha = Math.max(0, empWaveAlpha - 0.02);
          const waveR = (1 - empWaveAlpha / 0.8) * Math.max(width, height) * 0.45;
          ctx.strokeStyle = `rgba(244, 63, 94, ${empWaveAlpha})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(width * 0.5, height * 0.54, waveR, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      devices.forEach((dev) => {
        dev.update(width, height);
        dev.draw(ctx, width, height, time);
      });

      // Update HUD ring/switch pills for the active keyboard astrolabe
      hudPills.forEach((pill, idx) => {
        const ring = activeKeyboardAstrolabe.rings[idx];
        const sw = activeKeyboardAstrolabe.switches[idx];
        const locked = sw ? sw.isLocked(time) : false;
        const aligned = ring ? ring.isAligned() : false;
        pill.classList.toggle('locked', locked);
        pill.classList.toggle('aligned', !locked && aligned);
        pill.textContent = locked ? `R${idx + 1} LOCK` : aligned ? `R${idx + 1} ✓` : `R${idx + 1}`;
      });

      const allDevicesAligned = devices.every((dev) => dev.allAligned);
      if (allDevicesAligned) {
        if (!constellationSolved) {
          constellationSolved = true;
          SoundEngine.playTriangulate();
          triangulationsCompleted = Math.min(triangulationsTarget, triangulationsCompleted + 1);
          hudObjective.textContent = `Triangulations: ${triangulationsCompleted} / ${triangulationsTarget}`;
          if (triangulationsCompleted < triangulationsTarget) {
            nextConstellationBtn.classList.remove('hidden');
            if (selectedLevel.id === '1') {
              tutorialText.innerHTML =
                'Great! All three star bearings are aligned. Click <b>Next Constellation</b> above to practice the next pattern.';
            }
          } else {
            if (selectedLevel.id === '1') {
              tutorialText.innerHTML =
                'Tutorial complete! You have harmonized all constellations in <b>Spore Awakening</b>.';
            }
            winSummary.textContent = `You completed all ${triangulationsTarget} star triangulations in ${selectedLevel.name} with ${formatTime(levelTimeRemaining)} remaining.`;
            setTimeout(() => {
              if (currentScreen === 'game' && triangulationsCompleted >= triangulationsTarget) {
                showScreen('win');
              }
            }, 900);
          }
        }
        hudAlignmentStatus.textContent =
          triangulationsCompleted >= triangulationsTarget
            ? 'Sector Harmonized!'
            : 'Triangulation Complete!';
        hudAlignmentStatus.classList.add('aligned');
      } else {
        if (selectedLevel.id === '2') {
          const leftAligned = leftAstrolabe.rings.filter((r) => r.isAligned()).length;
          const rightAligned = rightAstrolabe.rings.filter((r) => r.isAligned()).length;
          const leftTag = leftAstrolabe.allAligned ? 'L ✓' : `L ${leftAligned}/3`;
          const rightTag = rightAstrolabe.allAligned ? 'R ✓' : `R ${rightAligned}/3`;
          hudAlignmentStatus.textContent = `${leftTag}  |  ${rightTag}`;
        } else {
          const totalRings = devices.reduce((sum, d) => sum + d.rings.length, 0);
          const alignedCount = devices.reduce(
            (sum, d) => sum + d.rings.filter((r) => r.isAligned()).length,
            0
          );
          hudAlignmentStatus.textContent = `Bearings: ${alignedCount} / ${totalRings}`;
        }
        hudAlignmentStatus.classList.remove('aligned');

        if (selectedLevel.id === '1' && triangulationsCompleted === 0) {
          const nextIdx = astrolabe.rings.findIndex((r) => !r.isAligned());
          if (nextIdx >= 0) {
            const deg = Math.round(((astrolabe.rings[nextIdx].targetAngle * 180) / Math.PI + 360) % 360);
            tutorialText.innerHTML =
              `Step ${nextIdx + 1} of 3: Click <b>R${nextIdx + 1}</b> (or use <b>Arrow Keys</b>) to align Ring ${nextIdx + 1} to <b>${deg}°</b>.`;
          }
        }
      }
    }

    requestAnimationFrame(render);
  }

  window.addEventListener('resize', resizeCanvas);

  resizeCanvas();
  requestAnimationFrame(render);
})();
