/* domain.js — scatter moodboard layout, lazy iframes, see-all toggle */

/* ── Scatter layout ── */
function layoutScatter() {
  const board = document.getElementById('moodboard');
  if (!board) return;

  const items = board.querySelectorAll('.scatter-item');
  const cols = Math.max(3, Math.floor(board.offsetWidth / 220));
  const colW = board.offsetWidth / cols;
  const colH = new Array(cols).fill(40); // top padding per column

  items.forEach((el, i) => {
    const w = parseInt(el.dataset.w) || 220;
    const h = parseInt(el.dataset.h) || 160;
    const rot = (Math.random() - 0.5) * 12;

    // Pick least-filled column
    const col = colH.indexOf(Math.min(...colH));
    const x = col * colW + (Math.random() - 0.5) * (colW - w) * 0.5;
    const y = colH[col];

    el.style.width = w + 'px';
    el.style.height = h + 'px';
    el.style.left = Math.max(0, x) + 'px';
    el.style.top = y + 'px';
    el.style.setProperty('--base-rot', rot + 'deg');
    el.style.transform = `rotate(${rot}deg)`;

    colH[col] = y + h + 20 + (Math.random() * 30);
  });

  // Set moodboard height to tallest column
  board.style.height = Math.max(...colH) + 40 + 'px';
}

/* ── See all toggle ── */
function showAll() {
  const section = document.getElementById('everythingSection');
  const btn = document.getElementById('toggleAll');
  if (!section) return;

  section.classList.add('visible');
  if (btn) btn.style.display = 'none';

  // Layout after visible (needs width)
  requestAnimationFrame(() => {
    layoutScatter();
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

/* ── Shared YouTube Logic ── */
function buildYouTubeSrc(vid, showControls = false, autoplay = true, muted = true) {
  const baseParams = `autoplay=${autoplay ? 1 : 0}&mute=${muted ? 1 : 0}&modestbranding=1&rel=0&vq=hd1080`;
  const loopParams = showControls ? '' : `&loop=1&playlist=${vid}`;
  const controlParam = showControls ? 'controls=1' : 'controls=0';
  return `https://www.youtube-nocookie.com/embed/${vid}?${baseParams}${loopParams}&${controlParam}`;
}

function openYouTubeModal(vid, isVertical, isDrive = false) {
  const modalContainer = document.createElement('div');
  modalContainer.style.cssText = `
    position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
    background: rgba(0, 0, 0, 0.8); z-index: 9999;
    display: flex; align-items: center; justify-content: center; cursor: pointer;
  `;

  const videoContainer = document.createElement('div');
  const containerStyle = isVertical
    ? `width: 90vw; max-width: calc(85vh * 9 / 16); aspect-ratio: 9/16;`
    : `width: 90vw; max-width: calc(85vh * 16 / 9); aspect-ratio: 16/9;`;

  videoContainer.style.cssText = `
    ${containerStyle}
    background: black; border-radius: 8px; overflow: hidden;
    cursor: default; position: relative;
  `;

  if (isDrive) {
    const videoEl = document.createElement('video');
    videoEl.src = `https://drive.google.com/uc?export=download&id=${vid}`;
    videoEl.style.cssText = `width: 100%; height: 100%; object-fit: contain; background: black; outline: none;`;
    videoEl.controls = true;
    videoEl.autoplay = true;

    videoEl.onerror = () => {
      videoEl.remove();
      const fallbackIframe = document.createElement('iframe');
      fallbackIframe.src = `https://drive.google.com/file/d/${vid}/preview`;
      fallbackIframe.style.cssText = `width: 100%; height: 100%; border: none;`;
      fallbackIframe.allow = 'autoplay; encrypted-media; fullscreen';
      fallbackIframe.allowFullscreen = true;
      fallbackIframe.referrerPolicy = 'strict-origin-when-cross-origin';
      videoContainer.appendChild(fallbackIframe);
    };

    videoContainer.appendChild(videoEl);
  } else {
    const modalIframe = document.createElement('iframe');
    modalIframe.src = buildYouTubeSrc(vid, true, true, false); // Controls on, Autoplay on, Unmuted
    modalIframe.style.cssText = `width: 100%; height: 100%; border: none;`;
    modalIframe.allow = 'autoplay; encrypted-media; fullscreen';
    modalIframe.allowFullscreen = true;
    modalIframe.referrerPolicy = 'strict-origin-when-cross-origin';
    videoContainer.appendChild(modalIframe);
  }
  modalContainer.appendChild(videoContainer);
  document.body.appendChild(modalContainer);

  modalContainer.addEventListener('click', (e) => {
    if (e.target === modalContainer) document.body.removeChild(modalContainer);
  });
  videoContainer.addEventListener('click', e => e.stopPropagation());
}

function openImageModal(src) {
  const modalContainer = document.createElement('div');
  modalContainer.style.cssText = `
    position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
    background: rgba(0, 0, 0, 0.9); z-index: 9999;
    display: flex; align-items: center; justify-content: center; cursor: pointer;
  `;

  const img = document.createElement('img');
  img.src = src;
  img.style.cssText = `
    max-width: 90vw; max-height: 90vh; object-fit: contain;
    border-radius: 4px; box-shadow: 0 0 20px rgba(0,0,0,0.5);
    cursor: default;
  `;

  modalContainer.appendChild(img);
  document.body.appendChild(modalContainer);

  modalContainer.addEventListener('click', () => {
    document.body.removeChild(modalContainer);
  });
  img.addEventListener('click', e => e.stopPropagation());
}

/* ── Lazy YouTube iframes (curated cards) ── */
function initLazyYT() {
  document.querySelectorAll('.work-card').forEach(card => {
    const iframe = card.querySelector('.lazy-yt');
    const placeholder = card.querySelector('.yt-placeholder');

    let vid = card.dataset.vid;
    const isDrive = card.dataset.source === 'drive';

    if (!vid && iframe && iframe.dataset.src) {
      if (isDrive) {
        const match = iframe.dataset.src.match(/drive\.google\.com\/file\/d\/([^/]+)/);
        if (match) vid = match[1];
      } else {
        const match = iframe.dataset.src.match(/youtube(?:-nocookie)?\.com\/embed\/([^?&/]+)/);
        if (match) vid = match[1];
      }
    }

    if (!vid || vid.startsWith('PASTE')) {
      // Check if it's an image card
      const img = card.querySelector('img');
      if (img) {
        card.style.cursor = 'pointer';
        card.addEventListener('click', () => {
          openImageModal(img.src);
        });
      }
      return;
    }

    // Setup preview (only if we have a lazy-yt iframe to manage)
    if (iframe) {
      if (isDrive) {
        // Drive doesn't easily autoplay muted in iframe, so we use a thumbnail
        if (placeholder) {
          const overlay = document.body.classList.contains('design-page') ? '' : 'linear-gradient(rgba(0,0,0,0.2), rgba(0,0,0,0.2)), ';
          placeholder.style.backgroundImage = `${overlay}url('https://drive.google.com/thumbnail?id=${vid}&sz=w1000')`;
          placeholder.style.backgroundSize = 'cover';
          placeholder.style.backgroundPosition = 'center';
        }
        iframe.style.display = 'none'; // Don't show the iframe in the tile for Drive
      } else {
        // YouTube autoplay muted preview
        iframe.src = buildYouTubeSrc(vid, false, true, true);
        iframe.style.pointerEvents = 'none';
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';

        iframe.addEventListener('load', () => {
          iframe.style.opacity = '0';
          setTimeout(() => {
            iframe.classList.add('active');
            iframe.style.opacity = '1';
            if (placeholder) placeholder.style.opacity = '0';
          }, 500);
        }, { once: true });
      }
    }

    card.style.cursor = 'pointer';
    card.addEventListener('click', () => {
      openYouTubeModal(vid, card.dataset.vertical === 'true', isDrive);
    });
  });
}

/* ── Scatter videos ── */
function initScatterVideos() {
  const isDesignPage = document.body.classList.contains('design-page');

  document.querySelectorAll('.scatter-item[data-type="video"]').forEach(item => {
    const vid = item.dataset.vid;
    const iframe = item.querySelector('iframe');
    const placeholder = item.querySelector('.yt-placeholder');
    const isDrive = item.dataset.source === 'drive';

    if (!vid || vid.startsWith('PASTE')) return;

    // On the design page, keep direct iframes visible for inline preview
    if (!isDesignPage) {
      if (iframe) iframe.remove();

      if (placeholder) {
        const overlay = 'linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.4)), ';
        if (isDrive) {
          placeholder.style.backgroundImage = `${overlay}url('https://drive.google.com/thumbnail?id=${vid}')`;
          placeholder.style.backgroundSize = 'cover';
          placeholder.style.backgroundPosition = 'center';
        } else {
          placeholder.style.backgroundImage = `${overlay}url('https://img.youtube.com/vi/${vid}/hqdefault.jpg')`;
          placeholder.style.backgroundSize = 'cover';
          placeholder.style.backgroundPosition = 'center';
        }
      }
    }

    item.style.cursor = 'pointer';
    item.addEventListener('click', () => {
      openYouTubeModal(vid, item.dataset.vertical === 'true', isDrive);
    });
  });
}

function initScatterImages() {
  document.querySelectorAll('.scatter-item:not([data-type="video"])').forEach(item => {
    const img = item.querySelector('img');
    if (!img) return;

    item.style.cursor = 'pointer';
    item.addEventListener('click', () => {
      openImageModal(img.src);
    });
  });
}

/* ── Behance embeds ── */
function openBehanceModal(embedUrl, projectUrl) {
  const modalContainer = document.createElement('div');
  modalContainer.style.cssText = `
    position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
    background: rgba(0, 0, 0, 0.9); z-index: 9999;
    display: flex; align-items: center; justify-content: center; cursor: pointer;
  `;

  const contentContainer = document.createElement('div');
  contentContainer.style.cssText = `
    width: 90vw; max-width: 900px; height: 85vh;
    background: white; border-radius: 8px; overflow: hidden;
    cursor: default; position: relative; display: flex; flex-direction: column;
  `;

  const iframe = document.createElement('iframe');
  iframe.src = embedUrl;
  iframe.style.cssText = `width: 100%; flex: 1; border: none;`;
  iframe.allowFullscreen = true;
  iframe.allow = 'clipboard-write';

  const openLink = document.createElement('a');
  openLink.href = projectUrl;
  openLink.target = '_blank';
  openLink.rel = 'noopener noreferrer';
  openLink.textContent = 'Open on Behance ↗';
  openLink.style.cssText = `
    display: block; text-align: center; padding: 10px;
    font-family: 'Caveat', cursive; font-size: 15px;
    color: #1769ff; text-decoration: none; background: #f5f5f5;
    border-top: 1px solid #eee;
  `;

  contentContainer.appendChild(iframe);
  contentContainer.appendChild(openLink);
  modalContainer.appendChild(contentContainer);
  document.body.appendChild(modalContainer);

  modalContainer.addEventListener('click', (e) => {
    if (e.target === modalContainer) document.body.removeChild(modalContainer);
  });
  contentContainer.addEventListener('click', e => e.stopPropagation());
}

function initBehanceItems() {
  document.querySelectorAll('.scatter-item[data-type="behance"]').forEach(item => {
    const iframe = item.querySelector('iframe');
    const projectUrl = item.dataset.url || '';
    const embedSrc = iframe ? iframe.src : '';

    if (!embedSrc) return;

    item.style.cursor = 'pointer';
    item.addEventListener('click', () => {
      openBehanceModal(embedSrc, projectUrl);
    });
  });
}

/* ── Node positions (landing page only) ── */
function positionNodes() {
  const W  = window.innerWidth;
  const H  = window.innerHeight;

  /* Photo centre is at left:22% — so photo left edge ≈ 22%W - 80px.
     Place node column so its right edge has ~20px gap from photo left. */
  const nodeW    = 110;                             // node element width (px)
  const photoLX  = W * 0.22 - 80;                  // photo left edge
  const colRight = photoLX - 20;                    // column right edge
  const colLeft  = Math.max(6, colRight - nodeW);   // column left edge

  /* 4 nodes, ~88px tall each, 10px gap → total ≈ 382px, centred on H/2 */
  const gap      = 10;
  const nodeH    = 88;
  const total    = 4 * nodeH + 3 * gap;
  const startY   = H / 2 - total / 2;

  const ids = ['nodeVideo', 'nodeDesign', 'nodePhoto', 'nodeFilm'];
  ids.forEach((id, i) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.left = colLeft + 'px';
    el.style.top  = (startY + i * (nodeH + gap)) + 'px';
  });

  if (window._redrawStrings) window._redrawStrings();
}

/* ── Init ── */
document.addEventListener('DOMContentLoaded', () => {
  initLazyYT();
  initScatterVideos();
  initScatterImages();
  initBehanceItems();

  // Landing page node layout
  if (document.getElementById('domainNodes')) {
    positionNodes();
    window.addEventListener('resize', () => {
      clearTimeout(window._nodeResizeTimer);
      window._nodeResizeTimer = setTimeout(positionNodes, 120);
    });
  }
});
