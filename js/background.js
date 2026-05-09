/* background.js — interactive graph paper grid & custom cursor
   PERF: Grid uses larger spacing, 30fps cap, and deep sleep for static points.
         Mobile skips the canvas entirely. */
(function () {

  /* ── Skip everything on mobile/touch ── */
  const isMobile = window.innerWidth < 768 || ('ontouchstart' in window);

  /* ── Custom Cursor (desktop only) ── */
  if (!isMobile) {
    const cursor = document.createElement('div');
    cursor.id = 'customCursor';
    document.body.appendChild(cursor);

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let cursorX = mouseX, cursorY = mouseY;

    window.addEventListener('mousemove', (e) => { mouseX = e.clientX; mouseY = e.clientY; });

    function updateCursor() {
      cursorX += (mouseX - cursorX) * 0.2;
      cursorY += (mouseY - cursorY) * 0.2;
      cursor.style.transform = `translate(${cursorX}px, ${cursorY}px)`;
      requestAnimationFrame(updateCursor);
    }
    updateCursor();

    document.addEventListener('mousedown', () => cursor.classList.add('active'));
    document.addEventListener('mouseup',   () => cursor.classList.remove('active'));

    const interactables = document.querySelectorAll('a, button, .orbit-media, .scatter-item, .node');
    interactables.forEach(el => {
      el.addEventListener('mouseenter', () => {
        cursor.classList.add('hover');
        let text = '';
        if (el.classList.contains('orbit-media') || el.classList.contains('scatter-item')) {
          text = el.dataset.type === 'video' ? 'PLAY' : 'VIEW';
        } else if (el.classList.contains('node') || el.closest('.node')) {
          text = 'OPEN';
        }
        cursor.textContent = text;
      });
      el.addEventListener('mouseleave', () => { cursor.classList.remove('hover'); cursor.textContent = ''; });
    });
  }

  /* ── Skip canvas on mobile entirely ── */
  if (isMobile) return;

  /* ── Interactive Canvas Grid ── */
  const canvas = document.createElement('canvas');
  canvas.id = 'artCanvas';
  document.body.insertBefore(canvas, document.body.firstChild);
  const ctx = canvas.getContext('2d');

  let W, H;
  const SPACING = 65; // PERF: Was 45 (720 pts). Now 65 → ~360 pts. Halves CPU.
  let cols, rows;
  let points = [];

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  window.addEventListener('mousemove', (e) => { mouseX = e.clientX; mouseY = e.clientY; });

  // PERF: Page-visibility API — stop ALL animation when tab is hidden
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) paused = true;
    else { paused = false; lastFrameTime = 0; requestAnimationFrame(drawGrid); }
  });
  let paused = false;

  class Point {
    constructor(x, y) {
      this.baseX = x; this.baseY = y;
      this.x = x; this.y = y;
      this.vx = 0; this.vy = 0;
      this.sleeping = true; // PERF: Start all points asleep
    }

    update() {
      const dx = mouseX - this.baseX;
      const dy = mouseY - this.baseY;

      // PERF: Tighter sleep radius (was 160, now 120)
      if (Math.abs(dx) > 120 || Math.abs(dy) > 120) {
        if (Math.abs(this.vx) < 0.01 && Math.abs(this.vy) < 0.01) {
          this.x = this.baseX; this.y = this.baseY;
          this.vx = 0; this.vy = 0;
          this.sleeping = true;
          return;
        }
      }

      this.sleeping = false;

      const realDx = mouseX - this.x;
      const realDy = mouseY - this.y;
      const distSq = realDx * realDx + realDy * realDy;
      const mouseRadius = 120; // PERF: Was 140

      if (distSq < mouseRadius * mouseRadius) {
        const dist = Math.sqrt(distSq);
        const force = (mouseRadius - dist) / mouseRadius;
        this.vx += (realDx / dist) * force * -5;
        this.vy += (realDy / dist) * force * -5;
      }

      const spring = 0.09; const friction = 0.72;
      this.vx += (this.baseX - this.x) * spring;
      this.vy += (this.baseY - this.y) * spring;
      this.vx *= friction; this.vy *= friction;
      this.x += this.vx; this.y += this.vy;
    }
  }

  function initGrid() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W; canvas.height = H;
    cols = Math.ceil(W / SPACING) + 3;
    rows = Math.ceil(H / SPACING) + 3;
    points = [];
    for (let i = 0; i < cols; i++) {
      points[i] = [];
      for (let j = 0; j < rows; j++) {
        points[i][j] = new Point((i - 1) * SPACING, (j - 1) * SPACING);
      }
    }
  }

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(initGrid, 150); // PERF: Debounce resize
  });
  initGrid();

  // PERF: Cap at 30fps — grid animation doesn't need 60fps
  const TARGET_FPS = 30;
  const FRAME_MS   = 1000 / TARGET_FPS;
  let lastFrameTime = 0;

  function drawGrid(ts = 0) {
    if (paused) return;
    requestAnimationFrame(drawGrid);

    const delta = ts - lastFrameTime;
    if (delta < FRAME_MS) return; // skip frame if too soon
    lastFrameTime = ts - (delta % FRAME_MS);

    ctx.clearRect(0, 0, W, H);

    // PERF: Only update/draw points that are awake or near mouse
    let anyAwake = false;
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        points[i][j].update();
        if (!points[i][j].sleeping) anyAwake = true;
      }

    ctx.strokeStyle = 'rgba(100, 120, 140, 0.18)';
    ctx.lineWidth = 1;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // Vertical lines
    ctx.beginPath();
    for (let i = 0; i < cols; i++) {
      ctx.moveTo(points[i][0].x, points[i][0].y);
      for (let j = 1; j < rows; j++) {
        const xc = (points[i][j].x + points[i][j-1].x) / 2;
        const yc = (points[i][j].y + points[i][j-1].y) / 2;
        ctx.quadraticCurveTo(points[i][j-1].x, points[i][j-1].y, xc, yc);
      }
      ctx.lineTo(points[i][rows-1].x, points[i][rows-1].y);
    }
    ctx.stroke();

    // Horizontal lines
    ctx.beginPath();
    for (let j = 0; j < rows; j++) {
      ctx.moveTo(points[0][j].x, points[0][j].y);
      for (let i = 1; i < cols; i++) {
        const xc = (points[i][j].x + points[i-1][j].x) / 2;
        const yc = (points[i][j].y + points[i-1][j].y) / 2;
        ctx.quadraticCurveTo(points[i-1][j].x, points[i-1][j].y, xc, yc);
      }
      ctx.lineTo(points[cols-1][j].x, points[cols-1][j].y);
    }
    ctx.stroke();
  }

  requestAnimationFrame(drawGrid);
})();
