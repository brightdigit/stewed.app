// The home hero's scroll walkthrough (WEBSITE.md §10.2), ported from mistico.dev.
// As the visitor scrolls through the sticky hero stage, a cursor glides to each
// frame's target, clicks with a ripple, and swaps to the next screenshot. Scrolling
// back up reverses it. With prefers-reduced-motion: reduce it stays off: frame 0 and
// the static pins and sheet, with no sticky runway. `.is-started` marks progress past
// the first few percent so the CSS can fade the static annotations.

const seq = document.querySelector<HTMLElement>('[data-hero-seq]');
const stage = seq?.querySelector<HTMLElement>('.hero-seq-stage') ?? null;
const frames = seq ? [...seq.querySelectorAll<HTMLElement>('[data-frame]')] : [];
const cursor = seq?.querySelector<HTMLElement>('[data-hero-cursor]') ?? null;
const ripple = seq?.querySelector<HTMLElement>('[data-hero-ripple]') ?? null;
const motionOk = window.matchMedia('(prefers-reduced-motion: no-preference)');

if (seq && stage && frames.length > 1) {
  // One segment per frame target: glide, click, then swap to the next frame. The
  // last frame's click (Delete) has no frame after it, so it just holds.
  const lastFrame = frames.length - 1;
  const transitions = frames.length;
  const startX = Number(seq.dataset.startX ?? 52);
  const startY = Number(seq.dataset.startY ?? 22);

  const waypoints = frames.map((f) => ({
    x: f.dataset.targetX !== undefined ? Number(f.dataset.targetX) : null,
    y: f.dataset.targetY !== undefined ? Number(f.dataset.targetY) : null,
  }));

  const ACTIVE_END = 0.88; // Final 12% holds the last frame cleanly before unpinning.
  const MOVE_START = 0.06;
  const MOVE_END = 0.72;
  const CLICK_AT = 0.84;
  const SWAP_AT = 0.94;

  let enabled = false;
  let preloaded = false;
  let stickyTop = 24;
  let activeFrame = 0;
  let lastClickSeg = -1;
  let rafId = 0;

  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const showFrame = (index: number) => {
    if (index === activeFrame && frames[index]?.classList.contains('is-active')) return;
    activeFrame = index;
    frames.forEach((f, i) => f.classList.toggle('is-active', i === index));
  };

  const setCursorPos = (x: number, y: number) => {
    if (!cursor) return;
    cursor.style.setProperty('--cx', `${x}%`);
    cursor.style.setProperty('--cy', `${y}%`);
  };

  const fireRipple = () => {
    if (!cursor) return;
    cursor.classList.remove('is-rippling');
    if (ripple) void ripple.offsetWidth;
    cursor.classList.add('is-rippling');
  };

  const preloadFrames = () => {
    if (preloaded) return;
    preloaded = true;
    frames.forEach((f) => {
      const img = f.querySelector<HTMLImageElement>('img');
      if (img) img.loading = 'eager';
    });
  };

  const measure = () => {
    if (!enabled) return;
    const stageH = stage.getBoundingClientRect().height;
    if (stageH <= 0) return;

    stickyTop = Math.max(24, Math.round((window.innerHeight - stageH) / 2));
    const perStep =
      window.innerWidth <= 860
        ? Math.min(window.innerHeight * 0.45, 360)
        : Math.min(window.innerHeight * 0.62, 560);
    const runway = Math.round(transitions * perStep);

    seq.style.setProperty('--hero-stage-h', `${Math.round(stageH)}px`);
    seq.style.setProperty('--hero-sticky-top', `${stickyTop}px`);
    seq.style.setProperty('--hero-runway', `${runway}px`);
  };

  const render = () => {
    rafId = 0;
    if (!enabled) return;

    const seqRect = seq.getBoundingClientRect();
    const stageH = stage.getBoundingClientRect().height;
    const travel = Math.max(1, seqRect.height - stageH);
    const progress = clamp((stickyTop - seqRect.top) / travel, 0, 1);

    if (progress > 0.005) preloadFrames();
    seq.classList.toggle('is-started', progress > 0.03);

    // Before pinning starts: frame 0 static, cursor hidden.
    if (progress <= 0.005) {
      showFrame(0);
      lastClickSeg = -1;
      cursor?.classList.remove('is-visible', 'is-clicking');
      setCursorPos(startX, startY);
      return;
    }

    // Final hold window: show last frame cleanly and fade cursor out near the end.
    if (progress >= ACTIVE_END) {
      showFrame(lastFrame);
      const lastTarget = waypoints[lastFrame];
      if (cursor && lastTarget.x !== null && lastTarget.y !== null) {
        setCursorPos(lastTarget.x, lastTarget.y);
        cursor.classList.remove('is-clicking');
        cursor.classList.toggle('is-visible', progress < 0.93);
      }
      return;
    }

    const scaled = (progress / ACTIVE_END) * transitions;
    const seg = Math.min(Math.floor(scaled), transitions - 1);
    const u = scaled - seg;

    const from =
      seg === 0
        ? { x: startX, y: startY }
        : { x: waypoints[seg - 1].x ?? startX, y: waypoints[seg - 1].y ?? startY };
    const to = waypoints[seg];

    if (cursor && to.x !== null && to.y !== null) {
      const moveT = clamp((u - MOVE_START) / (MOVE_END - MOVE_START), 0, 1);
      const eased = easeInOutCubic(moveT);
      const cx = from.x + (to.x - from.x) * eased;
      const cy = from.y + (to.y - from.y) * eased;
      setCursorPos(cx, cy);
      cursor.classList.add('is-visible');

      const clicking = u >= CLICK_AT && u < SWAP_AT;
      cursor.classList.toggle('is-clicking', clicking);

      if (u >= CLICK_AT && lastClickSeg !== seg) {
        lastClickSeg = seg;
        fireRipple();
      } else if (u < CLICK_AT - 0.05 && lastClickSeg >= seg) {
        lastClickSeg = seg - 1;
      }

      showFrame(Math.min(u >= SWAP_AT ? seg + 1 : seg, lastFrame));
    } else {
      cursor?.classList.remove('is-visible', 'is-clicking');
      showFrame(Math.min(Math.round(scaled), lastFrame));
    }
  };

  const scheduleRender = () => {
    if (!rafId) rafId = window.requestAnimationFrame(render);
  };

  const enable = () => {
    if (enabled) return;
    enabled = true;
    seq.classList.add('is-playing');
    frames[0]?.classList.add('is-active');
    measure();
    render();
    window.addEventListener('scroll', scheduleRender, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
  };

  const disable = () => {
    enabled = false;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    window.removeEventListener('scroll', scheduleRender);
    window.removeEventListener('resize', onResize);
    seq.classList.remove('is-playing', 'is-started');
    seq.style.removeProperty('--hero-stage-h');
    seq.style.removeProperty('--hero-sticky-top');
    seq.style.removeProperty('--hero-runway');
    cursor?.classList.remove('is-visible', 'is-clicking', 'is-rippling');
    lastClickSeg = -1;
    showFrame(0);
  };

  const onResize = () => {
    measure();
    scheduleRender();
  };

  const sync = () => {
    if (motionOk.matches) enable();
    else disable();
  };

  // Re-measure once the first frame finishes decoding in case height changed.
  const firstImg = frames[0]?.querySelector<HTMLImageElement>('img');
  if (firstImg && !firstImg.complete) {
    firstImg.addEventListener('load', onResize, { once: true });
  }

  motionOk.addEventListener('change', sync);
  sync();
}

export {};
