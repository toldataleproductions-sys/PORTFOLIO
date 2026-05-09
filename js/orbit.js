/* orbit.js — vertical Ferris-wheel orbit
   cosθ = depth: +1 → front/right (large, opaque)
                 -1 → back/left  (small, ghosted, passes behind photo)
   sinθ = vertical position on the oval
   The ring forms a tall oval frame; hero name floats in its hollow center. */

(function () {
  const items = Array.from(document.querySelectorAll('.orbit-media'));
  const N     = items.length;
  const SPEED = 0.000088;            // rad/ms → ~71 s per lap (cinematic)
  const STEP  = (2 * Math.PI) / N;  // even spacing

  let W, H, OX, OY, RX, RY;

  function resize() {
    W  = window.innerWidth;
    H  = window.innerHeight;
    OX = W * 0.50;    // moved orbit centre X even more to the left (dead center)
    OY = H * 0.500;   // orbit centre Y (vertically centred)
    RX = W * 0.285;   // horizontal semi-axis: back tiles reach ~38% W
    RY = H * 0.405;   // vertical semi-axis: tiles reach near top/bottom
  }
  resize();

  /* depth (cosθ) [-1,+1] → visual properties */
  const toScale   = c => 0.55 + (c + 1) * 0.35;   // 0.55 → 1.25 (larger focus tiles)
  const toOpacity = c => 0.06 + (c + 1) * 0.47;   // 0.06 → 1.00
  const toZ       = c => Math.round((c + 1) * 48); // 0 → 96

  /* tiny personality tilt on each card */
  items.forEach(el => {
    el.dataset.rot = ((Math.random() - 0.5) * 6).toFixed(1);
    setTimeout(() => el.classList.add('loaded'), 200);
  });

  /* ── YouTube helpers ─────────────────────────────────────── */
  function ytSrc(vid, ctrl = false, hq = false) {
    // Set vq=hd1080 for modal, vq=small for tiles to drastically cut bandwidth
    const vq = hq ? 'hd1080' : 'small';
    // autoplay=0 for tiles so they don't blast CPU on load; tick loop will play them smartly
    const auto = hq ? 1 : 0;
    return `https://www.youtube.com/embed/${vid}?autoplay=${auto}&mute=1&loop=1`
         + `&playlist=${vid}&modestbranding=1&rel=0&enablejsapi=1&vq=${vq}&controls=${ctrl ? 1 : 0}`;
  }

  /* wire video orbit items */
  document.querySelectorAll('.orbit-media[data-type="video"]').forEach(w => {
    const vid = w.dataset.vid;
    const ifr = w.querySelector('.yt-embed');
    const ph  = w.querySelector('.yt-placeholder');
    if (!ifr || !vid || vid.startsWith('PASTE')) return;

    ifr.src = ytSrc(vid, false, false);
    ifr.dataset.playing = "false"; // Track playback state

    ifr.addEventListener('load', () => {
      ifr.dataset.ready = "true";
      ifr.style.opacity = '0';
      setTimeout(() => {
        ifr.classList.add('active'); ifr.style.opacity = '1';
        if (ph) ph.style.opacity = '0';
      }, 5000);
    }, { once: true });

    w.addEventListener('click', () => modal('video', vid, w.dataset.vertical === 'true'));
  });

  /* wire image orbit items */
  document.querySelectorAll('.orbit-media[data-type="image"]').forEach(w => {
    const img = w.querySelector('.orbit-img');
    if (!img || !img.src || img.src.endsWith('data:')) return;
    w.addEventListener('click', () => modal('image', img.src));
  });

  /* ── Modal ───────────────────────────────────────────────── */
  function modal(type, src, vert = false) {
    const ov  = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.85);'
                     + 'display:flex;align-items:center;justify-content:center;cursor:pointer;';
    const box = document.createElement('div');
    const dim = vert
      ? 'width:40vh;height:75vh;max-width:450px;max-height:800px;'
      : 'width:78vw;height:52vh;max-width:920px;max-height:620px;';
    box.style.cssText = dim + 'background:#000;border-radius:10px;overflow:hidden;cursor:default;';

    if (type === 'video') {
      const f = document.createElement('iframe');
      f.src = ytSrc(src, true, true); // true = Show controls, true = HQ 1080p
      f.style.cssText = 'width:100%;height:100%;border:none;';
      f.allow = 'autoplay;encrypted-media;fullscreen';
      f.allowFullscreen = true;
      box.appendChild(f);
    } else {
      const i = document.createElement('img');
      i.src = src; i.style.cssText = 'width:100%;height:100%;object-fit:contain;';
      box.appendChild(i);
    }
    ov.appendChild(box);
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
    box.addEventListener('click', e => e.stopPropagation());
  }

  /* ── Animation loop ──────────────────────────────────────── */
  function tick(ts) {
    items.forEach((el, i) => {
      const θ = ts * SPEED + i * STEP;
      const c = Math.cos(θ);   // depth: +1=front/right, -1=back/left
      const s = Math.sin(θ);   // vertical: +1=bottom, -1=top

      const sx = OX + c * RX;
      const sy = OY + s * RY;

      /* centre tile on computed point */
      const fw = el.querySelector('.media-frame')?.offsetWidth  || 190;
      const fh = el.querySelector('.media-frame')?.offsetHeight || 145;
      const tx = sx - fw / 2;
      const ty = sy - fh / 2;

      const sc  = toScale(c);
      const rot = parseFloat(el.dataset.rot) || 0;

      el.style.transform = `translate(${tx}px,${ty}px) scale(${sc}) rotate(${rot}deg)`;
      el.style.opacity   = toOpacity(c);
      el.style.zIndex    = toZ(c);

      /* ── Smart Depth Playback ── */
      // Only play the 4-5 videos in the front (depth c > 0.15) to save massive CPU/RAM
      if (el.dataset.type === 'video') {
        const ifr = el.querySelector('.yt-embed');
        if (ifr && ifr.contentWindow && ifr.dataset.ready === "true") {
          const shouldPlay = c > 0.15;
          const isPlaying = ifr.dataset.playing === "true";
          
          if (shouldPlay && !isPlaying) {
            ifr.contentWindow.postMessage('{"event":"command","func":"playVideo","args":""}', '*');
            ifr.dataset.playing = "true";
          } else if (!shouldPlay && isPlaying) {
            ifr.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', '*');
            ifr.dataset.playing = "false";
          }
        }
      }
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  window.addEventListener('resize', resize);
})();
