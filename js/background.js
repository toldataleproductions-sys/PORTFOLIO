/* background.js — interactive graph paper grid & custom cursor */
(function () {
  /* ── Custom Cursor ── */
  const cursor = document.createElement('div');
  cursor.id = 'customCursor';
  document.body.appendChild(cursor);

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let cursorX = mouseX;
  let cursorY = mouseY;

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  function updateCursor() {
    cursorX += (mouseX - cursorX) * 0.2;
    cursorY += (mouseY - cursorY) * 0.2;
    cursor.style.transform = `translate(${cursorX}px, ${cursorY}px)`;
    requestAnimationFrame(updateCursor);
  }
  updateCursor();

  document.addEventListener('mousedown', () => cursor.classList.add('active'));
  document.addEventListener('mouseup', () => cursor.classList.remove('active'));

  // Add hover state for links and buttons
  const interactables = document.querySelectorAll('a, button, .orbit-media, .scatter-item, .node');
  interactables.forEach(el => {
    el.addEventListener('mouseenter', () => {
      cursor.classList.add('hover');
      
      // Determine what text to show inside the cursor
      let text = '';
      if (el.classList.contains('orbit-media') || el.classList.contains('scatter-item')) {
        text = el.dataset.type === 'video' ? 'PLAY' : 'VIEW';
      } else if (el.classList.contains('node') || el.closest('.node')) {
        text = 'OPEN';
      }
      cursor.textContent = text;
    });
    
    el.addEventListener('mouseleave', () => {
      cursor.classList.remove('hover');
      cursor.textContent = '';
    });
  });

  /* ── Interactive Canvas Grid ── */
  const canvas = document.createElement('canvas');
  canvas.id = 'artCanvas';
  document.body.insertBefore(canvas, document.body.firstChild);
  const ctx = canvas.getContext('2d');

  let W, H;
  const SPACING = 45; // Graph paper square size
  let cols, rows;
  let points = [];

  class Point {
    constructor(x, y) {
      this.baseX = x;
      this.baseY = y;
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
    }

    update() {
      // Bounding box check (fast)
      const dx = mouseX - this.baseX;
      const dy = mouseY - this.baseY;
      
      // If node is far from mouse and barely moving, sleep it
      if (Math.abs(dx) > 160 || Math.abs(dy) > 160) {
        if (Math.abs(this.vx) < 0.01 && Math.abs(this.vy) < 0.01) {
          this.x = this.baseX;
          this.y = this.baseY;
          this.vx = 0;
          this.vy = 0;
          return;
        }
      }

      // Mouse repulsion physics
      const realDx = mouseX - this.x;
      const realDy = mouseY - this.y;
      const distSq = realDx * realDx + realDy * realDy;
      
      const mouseRadius = 140; 
      if (distSq < mouseRadius * mouseRadius) {
        const dist = Math.sqrt(distSq);
        const force = (mouseRadius - dist) / mouseRadius;
        const pushX = (realDx / dist) * force * -6;
        const pushY = (realDy / dist) * force * -6;
        this.vx += pushX;
        this.vy += pushY;
      }

      // Spring physics (pulls it back to its original spot)
      const spring = 0.08;
      const friction = 0.75;
      
      this.vx += (this.baseX - this.x) * spring;
      this.vy += (this.baseY - this.y) * spring;
      
      this.vx *= friction;
      this.vy *= friction;
      
      this.x += this.vx;
      this.y += this.vy;
    }
  }

  function initGrid() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;
    
    // Add extra padding so grid covers the whole screen even when pushed
    cols = Math.ceil(W / SPACING) + 4;
    rows = Math.ceil(H / SPACING) + 4;
    
    points = [];
    for (let i = 0; i < cols; i++) {
      points[i] = [];
      for (let j = 0; j < rows; j++) {
        const px = (i - 2) * SPACING;
        const py = (j - 2) * SPACING;
        points[i][j] = new Point(px, py);
      }
    }
  }

  window.addEventListener('resize', initGrid);
  initGrid();

  function drawGrid() {
    ctx.clearRect(0, 0, W, H);
    
    // Update all points first
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        points[i][j].update();
      }
    }
    
    // Light graph paper blue/grey ink
    ctx.strokeStyle = 'rgba(100, 120, 140, 0.18)';
    ctx.lineWidth = 1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // Draw continuous vertical lines
    ctx.beginPath();
    for (let i = 0; i < cols; i++) {
      ctx.moveTo(points[i][0].x, points[i][0].y);
      for (let j = 1; j < rows; j++) {
        // Curve through points for a smooth, fluid bend
        const xc = (points[i][j].x + points[i][j-1].x) / 2;
        const yc = (points[i][j].y + points[i][j-1].y) / 2;
        ctx.quadraticCurveTo(points[i][j-1].x, points[i][j-1].y, xc, yc);
      }
      ctx.lineTo(points[i][rows-1].x, points[i][rows-1].y);
    }
    ctx.stroke();

    // Draw continuous horizontal lines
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
    
    requestAnimationFrame(drawGrid);
  }
  
  drawGrid();
})();
