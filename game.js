(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function render() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    // Background
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(0, 0, width, height);

    // Simple game title
    ctx.fillStyle = '#e6edf3';
    ctx.font = '600 48px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Mycelium Astrolabe', width / 2, height / 2);
  }

  function handleResize() {
    resizeCanvas();
    render();
  }

  window.addEventListener('resize', handleResize);

  resizeCanvas();
  render();
})();
