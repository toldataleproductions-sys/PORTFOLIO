/* strings.js — draws wobbly hand-drawn lines from photo to each node */

(function () {
  const svg     = document.getElementById('stringSvg');
  const photo   = document.getElementById('photoFrame');
  const nodes   = {
    video:  document.getElementById('nodeVideo'),
    design: document.getElementById('nodeDesign'),
    photo:  document.getElementById('nodePhoto'),
    film:   document.getElementById('nodeFilm'),
  };

  // Colors matching domain accents
  const colors = {
    video:  '#c0392b',
    design: '#1a6b4a',
    photo:  '#1d4e89',
    film:   '#6c3483',
  };

  let lines = {};

  function getBounds(el) {
    return el.getBoundingClientRect();
  }

  function midpoint(r) {
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  // Generate a wobbly cubic bezier path between two points
  function wobblyPath(x1, y1, x2, y2, wobble) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy);
    const nx = -dy / len, ny = dx / len; // normal

    // Control points offset from midpoint
    const w = wobble * (0.5 + Math.random() * 0.5);
    const cx1 = x1 + dx * 0.35 + nx * w;
    const cy1 = y1 + dy * 0.35 + ny * w;
    const cx2 = x1 + dx * 0.65 - nx * w * 0.6;
    const cy2 = y1 + dy * 0.65 - ny * w * 0.6;

    return `M${x1},${y1} C${cx1},${cy1} ${cx2},${cy2} ${x2},${y2}`;
  }

  function drawLines() {
    // Clear existing
    while (svg.lastChild) svg.removeChild(svg.lastChild);

    const photoB = getBounds(photo);
    const origin = midpoint(photoB);

    Object.entries(nodes).forEach(([key, node]) => {
      if (!node) return;
      const nb  = getBounds(node);
      const end = midpoint(nb);

      // Main string
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', wobblyPath(origin.x, origin.y, end.x, end.y, 30));
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', colors[key]);
      path.setAttribute('stroke-width', '1.8');
      path.setAttribute('stroke-dasharray', '5 4');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('opacity', '0.6');

      // Slight shadow string (offset slightly)
      const shadow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      shadow.setAttribute('d', wobblyPath(origin.x + 1.5, origin.y + 1.5, end.x + 1.5, end.y + 1.5, 28));
      shadow.setAttribute('fill', 'none');
      shadow.setAttribute('stroke', 'rgba(28,20,16,0.15)');
      shadow.setAttribute('stroke-width', '2.5');
      shadow.setAttribute('stroke-dasharray', '5 4');
      shadow.setAttribute('stroke-linecap', 'round');

      svg.appendChild(shadow);
      svg.appendChild(path);

      // Small circle at node end
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('cx', end.x);
      dot.setAttribute('cy', end.y);
      dot.setAttribute('r', '4');
      dot.setAttribute('fill', colors[key]);
      dot.setAttribute('opacity', '0.7');
      svg.appendChild(dot);

      lines[key] = path;
    });
  }

  // Redraw on resize with debounce
  let resizeTimer;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(drawLines, 120);
  }

  // Initial draw after layout settles
  setTimeout(drawLines, 200);
  window.addEventListener('resize', onResize);

  // Animate line opacity on hover
  Object.entries(nodes).forEach(([key, node]) => {
    if (!node) return;
    node.addEventListener('mouseenter', () => {
      if (lines[key]) lines[key].setAttribute('opacity', '1');
    });
    node.addEventListener('mouseleave', () => {
      if (lines[key]) lines[key].setAttribute('opacity', '0.6');
    });
  });

  // Expose redraw for SPA-style navigation
  window._redrawStrings = drawLines;
})();
