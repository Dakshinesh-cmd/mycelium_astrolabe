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
    game: document.getElementById('gameScreen')
  };

  const startGameBtn = document.getElementById('startGameBtn');
  const instructionsBtn = document.getElementById('instructionsBtn');
  const backFromInstructionsBtn = document.getElementById('backFromInstructionsBtn');
  const backToMenuBtn = document.getElementById('backToMenuBtn');
  const levelCards = document.querySelectorAll('.level-card');
  const hudLevelNum = document.getElementById('hudLevelNum');
  const hudLevelName = document.getElementById('hudLevelName');

  let currentScreen = 'menu';
  let selectedLevel = { id: '1', name: 'Spore Awakening' };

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

  startGameBtn.addEventListener('click', () => {
    hudLevelNum.textContent = selectedLevel.id.padStart(2, '0');
    hudLevelName.textContent = selectedLevel.name;
    showScreen('game');
  });

  instructionsBtn.addEventListener('click', () => showScreen('instructions'));
  backFromInstructionsBtn.addEventListener('click', () => showScreen('menu'));
  backToMenuBtn.addEventListener('click', () => showScreen('menu'));

  function render(time) {
    drawBackground();
    drawCavernSilhouettes();
    drawMyceliumRoots(time);
    drawMushrooms(time);
    updateAndDrawSpores(time);

    if (currentScreen === 'game') {
      // Placeholder subtle indicator for active gameplay canvas
      ctx.save();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.font = '400 15px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Sector ${selectedLevel.id.padStart(2, '0')}: ${selectedLevel.name}`, width / 2, height * 0.5);
      ctx.restore();
    }

    requestAnimationFrame(render);
  }

  window.addEventListener('resize', resizeCanvas);

  resizeCanvas();
  requestAnimationFrame(render);
})();
