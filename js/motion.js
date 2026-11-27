/**
 * Precision Motion Mechanics:
 * - mix-blend-difference dual cursor (desktop fine pointer only)
 * - Top scroll progress bar & telemetry rail sync (compositor scaleX / scaleY)
 * - 21st.dev Spotlight Card radial hover illumination
 * - Magnetic CTA buttons & 3D perspective showcase tilt
 * - IntersectionObserver staggered scroll reveals & pulse pause
 */
export function initMotion() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  initDualCursor(finePointer, prefersReducedMotion);
  initSpotlightCards();
  if (!prefersReducedMotion && finePointer) {
    initTiltFrames();
    initMagneticButtons();
  }
  initScrollReveals(prefersReducedMotion);
  initScrollProgressAndSpy();
  initPulsePause();
}

function initPulsePause() {
  const dots = Array.from(document.querySelectorAll('.pulse-dot'));
  if (!dots.length || !('IntersectionObserver' in window)) return;
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.classList.toggle('is-paused', !entry.isIntersecting);
    });
  }, { threshold: 0 });
  dots.forEach((d) => obs.observe(d));
}

function initDualCursor(finePointer, prefersReducedMotion) {
  const dot = document.getElementById('cursor-dot');
  const ring = document.getElementById('cursor-ring');
  if (!dot || !ring || !finePointer || prefersReducedMotion) return;

  let isTouch = false;
  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let ringX = mouseX;
  let ringY = mouseY;
  let ringScale = 1;
  let targetScale = 1;
  let visible = false;
  let rafId = null;

  function disableForTouch() {
    isTouch = true;
    document.body.classList.add('is-touch');
    document.body.classList.remove('custom-cursor-ready');
    if (rafId) cancelAnimationFrame(rafId);
  }

  document.addEventListener('touchstart', disableForTouch, { passive: true, once: true });
  document.body.classList.add('custom-cursor-ready');

  window.addEventListener('pointermove', (e) => {
    if (isTouch || e.pointerType === 'touch') return;
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
    if (!visible) {
      visible = true;
      ringX = mouseX;
      ringY = mouseY;
      dot.style.opacity = '1';
      ring.style.opacity = '1';
    }
  }, { passive: true });

  document.addEventListener('mouseleave', () => {
    visible = false;
    targetScale = 1;
    dot.style.opacity = '0';
    ring.style.opacity = '0';
  });

  window.addEventListener('blur', () => {
    targetScale = 1;
  });

  window.addEventListener('mousedown', () => { targetScale = 0.78; });
  window.addEventListener('mouseup', () => { targetScale = 1; });

  const interactiveSelector = 'a, button, [role="button"], input, .spotlight-card';
  document.addEventListener('pointerover', (e) => {
    if (e.target instanceof Element && e.target.closest(interactiveSelector)) {
      targetScale = 1.45;
    }
  });
  document.addEventListener('pointerout', (e) => {
    if (!(e.target instanceof Element) || !e.target.closest(interactiveSelector)) return;
    if (e.relatedTarget instanceof Element && e.relatedTarget.closest(interactiveSelector)) return;
    targetScale = 1;
  });

  function renderCursor() {
    if (isTouch || document.hidden) {
      rafId = null;
      return;
    }
    ringX += (mouseX - ringX) * 0.16;
    ringY += (mouseY - ringY) * 0.16;
    ringScale += (targetScale - ringScale) * 0.2;
    ring.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0) scale(${ringScale.toFixed(3)})`;
    rafId = requestAnimationFrame(renderCursor);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !isTouch && rafId === null) {
      rafId = requestAnimationFrame(renderCursor);
    } else if (document.hidden && rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  });

  rafId = requestAnimationFrame(renderCursor);
}

function initSpotlightCards() {
  const cards = document.querySelectorAll('.spotlight-card');
  cards.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
      card.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
    }, { passive: true });
  });
}

function initTiltFrames() {
  const frames = document.querySelectorAll('.tilt-frame');
  frames.forEach((frame) => {
    frame.addEventListener('pointermove', (e) => {
      const rect = frame.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
      const rx = (-ny * 3.8).toFixed(2);
      const ry = (nx * 3.8).toFixed(2);
      frame.style.transform = `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    }, { passive: true });

    frame.addEventListener('pointerleave', () => {
      frame.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg)';
    });
  });
}

function initMagneticButtons() {
  const targets = document.querySelectorAll('.btn-primary, .nav-icon-btn');
  targets.forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const rect = btn.getBoundingClientRect();
      const dx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 9;
      const dy = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 6;
      btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    }, { passive: true });

    btn.addEventListener('pointerleave', () => {
      btn.style.transform = '';
    });
  });
}

function initScrollReveals(prefersReducedMotion) {
  const nodes = Array.from(document.querySelectorAll('.reveal'));
  if (!nodes.length) return;

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    nodes.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.08,
    rootMargin: '0px 0px -40px 0px'
  });

  nodes.forEach((el) => observer.observe(el));
}

function initScrollProgressAndSpy() {
  const progressBar = document.getElementById('scroll-progress-bar');
  const railPct = document.getElementById('rail-pct');
  const sections = Array.from(document.querySelectorAll('main [id]')).filter((el) =>
    ['hero', 'alpha-terminal', 'orbit-systems', 'about', 'craft', 'contact'].includes(el.id)
  );
  const navLinks = Array.from(document.querySelectorAll('.nav-link[data-section]'));
  const railDots = Array.from(document.querySelectorAll('.rail-dot[data-section]'));

  let currentId = sections.length ? sections[0].id : '';
  let ticking = false;

  function setActive(id) {
    if (id === currentId && navLinks.some((l) => l.classList.contains('is-active'))) return;
    currentId = id;
    navLinks.forEach((link) => link.classList.toggle('is-active', link.dataset.section === id));
    railDots.forEach((dot) => dot.classList.toggle('is-active', dot.dataset.section === id));
  }

  function update() {
    ticking = false;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));

    if (progressBar) {
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
    if (railPct) {
      railPct.textContent = `${String(Math.round(ratio * 100)).padStart(2, '0')}%`;
    }

    if (!sections.length) return;
    const scrollBottom = window.scrollY + window.innerHeight;
    if (scrollBottom >= document.documentElement.scrollHeight - 48) {
      setActive(sections[sections.length - 1].id);
      return;
    }

    const focusY = window.innerHeight * 0.36;
    let bestId = sections[0].id;
    let bestDist = Infinity;

    for (const sec of sections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= focusY && rect.bottom >= focusY) {
        bestId = sec.id;
        break;
      }
      const dist = Math.min(Math.abs(rect.top - focusY), Math.abs(rect.bottom - focusY));
      if (dist < bestDist) {
        bestDist = dist;
        bestId = sec.id;
      }
    }
    setActive(bestId);
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();
}
