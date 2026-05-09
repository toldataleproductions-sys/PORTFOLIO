/* orbit.js — vertical Ferris-wheel orbit
   PERF: 30fps cap, page-visibility pause, will-change GPU hints, no iframes on mobile */

(function () {
  const isMobile = window.innerWidth < 768 || ('ontouchstart' in window);

  const items = Array.from(document.querySelectorAll('.orbit-media'));
  const N     = items.length;
  const SPEED = 0.000088;           // rad/ms → ~71 s per lap (cinematic)
  const STEP  = (2 * Math.PI) / N;

  let W, H, OX, OY, RX, RY;

  function resize() {
    W  = window.innerWidth;
    H  = window.innerHeight;
    OX = W * 0.50;
    OY = H * 0.50;
    if (W < 768) {
      RX = Math.max(W * 0.45, 180);
      RY = Math.max(H * 0.45, 250);
    } else {
      RX = W * 0.285;
      RY = H * 0.405;
    }
  }
  resize();

  const toScale   = c => (W < 768) ? 0.3 + (c + 1) * 0.15 : 0.55 + (c + 1) * 0.35;
  const toOpacity = c => (W < 768) ? 0.02 + (c + 1) * 0.15 : 0.06 + (c + 1) * 0.47;
  const toZ       = c => Math.round((c + 1) * 48);

  items.forEach(el => {
    el.dataset.rot = ((Math.random() - 0.5) * 6).toFixed(1);
    // PERF: GPU compositing hint — prevents repaint on every transform
    el.style.willChange = 'transform, opacity';
    setTimeout(() => el.classList.add('loaded'), 200);
  });

  /* ── YouTube helpers ── */
  function ytSrc(vid, ctrl = false, hq = false) {
    const vq   = hq ? 'hd1080' : 'small';
    const auto = hq ? 1 : 0;
    return `https://www.youtube.com/embed/${vid}?autoplay=${auto}&mute=1&loop=1`
         + `&playlist=${vid}&modestbranding=1&rel=0&enablejsapi=1&vq=${vq}&controls=${ctrl ? 1 : 0}`;
  }

  /* Wire video orbit items — skip loading iframes on mobile (saves ~10 network requests) */
  document.querySelectorAll('.orbit-media[data-type="video"]').forEach(w => {
    const vid = w.dataset.vid;
    const ifr = w.querySelector('.yt-embed');
    const ph  = w.querySelector('.yt-placeholder');
    if (!vid || vid.startsWith('PASTE')) return;

    if (isMobile) {
      // Mobile: show YouTube thumbnail, no iframe
      if (ph) {
        ph.style.backgroundImage = `url('https://img.youtube.com/vi/${vid}/mqdefault.jpg')`;
        ph.style.backgroundSize = 'cover';
        ph.style.backgroundPosition = 'center';
      }
      if (ifr) ifr.remove();
    } else {
      if (!ifr) return;
      ifr.src = ytSrc(vid, false, false);
      ifr.dataset.playing = 'false';
      ifr.addEventListener('load', () => {
        ifr.dataset.ready = 'true';
        ifr.style.opacity = '0';
        setTimeout(() => {
          ifr.classList.add('active');
          ifr.style.opacity = '1';
          if (ph) ph.style.opacity = '0';
        }, 5000);
      }, { once: true });
    }

    w.addEventListener('click', () => modal('video', vid, w.dataset.vertical === 'true'));
  });

  document.querySelectorAll('.orbit-media[data-type="image"]').forEach(w => {
    const img = w.querySelector('.orbit-img');
    if (!img || !img.src || img.src.endsWith('data:')) return;
    w.addEventListener('click', () => modal('image', img.src));
  });

  /* ── Modal ── */
  function modal(type, src, vert = false) {
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.85);'
                     + 'display:flex;align-items:center;justify-content:center;cursor:pointer;';
    const box = document.createElement('div');
    const dim = vert
      ? 'width:40vh;height:75vh;max-width:450px;max-height:800px;'
      : 'width:78vw;height:52vh;max-width:920px;max-height:620px;';
    box.style.cssText = dim + 'background:#000;border-radius:10px;overflow:hidden;cursor:default;';

    if (type === 'video') {
      const f = document.createElement('iframe');
      f.src = ytSrc(src, true, true);
      f.style.cssText = 'width:100%;height:100%;border:none;';
      f.allow = 'autoplay;encrypted-media;fullscreen';
      f.allowFullscreen = true;
      box.appendChild(f);
    } else {
      const i = document.createElement('img');
      i.src = src;
      i.style.cssText = 'width:100%;height:100%;object-fit:contain;';
      box.appendChild(i);
    }
    ov.appendChild(box);
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
    box.addEventListener('click', e => e.stopPropagation());
  }

  /* ── Animation loop ── */
  // PERF: Stop all animation when tab is hidden
  let paused = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      paused = true;
    } else {
      paused = false;
      lastFrameTime = 0;
      requestAnimationFrame(tick);
    }
  });

  // PERF: Cap at 30fps — visually identical to 60fps for slow animation, uses half the CPU
  const FRAME_MS = 1000 / 30;
  let lastFrameTime = 0;

  function tick(ts = 0) {
    if (paused) return;
    requestAnimationFrame(tick);

    const delta = ts - lastFrameTime;
    if (delta < FRAME_MS) return;
    lastFrameTime = ts - (delta % FRAME_MS);

    items.forEach((el, i) => {
      const θ = ts * SPEED + i * STEP;
      const c = Math.cos(θ);
      const s = Math.sin(θ);

      const sx = OX + c * RX;
      const sy = OY + s * RY;

      const fw = el.querySelector('.media-frame')?.offsetWidth  || 190;
      const fh = el.querySelector('.media-frame')?.offsetHeight || 145;

      const tx  = sx - fw / 2;
      const ty  = sy - fh / 2;
      const sc  = toScale(c);
      const rot = parseFloat(el.dataset.rot) || 0;

      el.style.transform = `translate(${tx}px,${ty}px) scale(${sc}) rotate(${rot}deg)`;
      el.style.opacity   = String(toOpacity(c));
      el.style.zIndex    = String(toZ(c));

      /* Smart Depth Playback — desktop only */
      if (!isMobile && el.dataset.type === 'video') {
        const ifr = el.querySelector('.yt-embed');
        if (ifr && ifr.contentWindow && ifr.dataset.ready === 'true') {
          const shouldPlay = c > 0.15;
          const isPlaying  = ifr.dataset.playing === 'true';
          if (shouldPlay && !isPlaying) {
            ifr.contentWindow.postMessage('{"event":"command","func":"playVideo","args":""}', '*');
            ifr.dataset.playing = 'true';
          } else if (!shouldPlay && isPlaying) {
            ifr.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', '*');
            ifr.dataset.playing = 'false';
          }
        }
      }
    });
  }

  requestAnimationFrame(tick);
  window.addEventListener('resize', resize);
})();
