/**
 * Interactive Modules:
 * - Alpha Terminal & Orbit Desktop real screenshot switchers with loading spinners
 * - Touch-safe horizontal swipe gestures (never triggers browser back/forward)
 * - Lightbox Gallery with Prev/Next keyboard + swipe navigation
 * - Filterable Tech Stack Matrix
 * - Interactive CachyOS Terminal Emulator (safe textContent rendering)
 * - Cmd+K / Ctrl+K Command Palette & Mobile Drawer
 */

const ALPHA_ORDER = ['terminal', 'portfolio', 'futures', 'dashboard', 'journal'];
const ALPHA_VIEWS = {
  terminal: {
    src: 'assets/alpha/terminal.png',
    title: 'Alpha Terminal — Trading Terminal',
    alt: 'Alpha Terminal live trading workspace with candlestick chart, watchlist, and server-validated order preview',
    url: 'alpha-terminal / terminal',
    caption: 'Interactive candlesticks with EMA overlays, six spot order types, bracket exits, and server-validated previews.'
  },
  portfolio: {
    src: 'assets/alpha/portfolio.png',
    title: 'Alpha Terminal — Portfolio Analytics',
    alt: 'Alpha Terminal portfolio analytics showing equity history, allocation breakdown, win rate, and open positions',
    url: 'alpha-terminal / portfolio',
    caption: 'Mark-to-market equity history, drawdown tracking, allocation bars, closing-fill outcomes, and CSV exports.'
  },
  futures: {
    src: 'assets/alpha/futures.png',
    title: 'Alpha Terminal — Futures Lab',
    alt: 'Alpha Terminal isolated perpetual futures simulator with BTC-PERP, ETH-PERP, SOL-PERP and leverage controls',
    url: 'alpha-terminal / futures',
    caption: 'Isolated-margin perpetual simulation with leverage controls, synthetic funding, and recorded liquidations.'
  },
  dashboard: {
    src: 'assets/alpha/dashboard.png',
    title: 'Alpha Terminal — Account Overview',
    alt: 'Alpha Terminal multi-account overview workspace',
    url: 'alpha-terminal / overview',
    caption: 'URL-scoped accounts separating main balances from trading challenges with live quote state.'
  },
  journal: {
    src: 'assets/alpha/journal.png',
    title: 'Alpha Terminal — Trade Journal',
    alt: 'Alpha Terminal trade journal linking entries to executed orders and instruments',
    url: 'alpha-terminal / journal',
    caption: 'Structured trade journal capturing reasoning, tags, emotional state, and linked order audits.'
  }
};

const ORBIT_ORDER = ['studio', 'dashboard'];
const ORBIT_VIEWS = {
  studio: {
    src: 'assets/orbit/studio.png',
    title: 'Orbit Desktop — Orbit Studio',
    alt: 'Orbit Studio local browser configuration interface with curated themes and layout preview',
    caption: 'Orbit Studio: local browser UI with 6 curated themes, card controls, automatic backups, and diagnostics.'
  },
  dashboard: {
    src: 'assets/orbit/dashboard.png',
    title: 'Orbit Desktop — Desktop Surface',
    alt: 'Orbit Desktop live EWW widget surface on Linux desktop',
    caption: 'Orbit Surface: responsive EWW dashboard with clock, Open-Meteo weather, MPRIS/MPD music, and system cards.'
  }
};

export function initInteractive() {
  const toast = createToastController();
  const lightbox = initLightbox();

  initAlphaSwitcher(lightbox);
  initOrbitSwitcher(lightbox);
  initStackFilter();
  initTerminalEmulator();
  initCopyButtons(toast);
  initMobileDrawer();
  initCommandPalette(toast);
}

function createToastController() {
  const el = document.getElementById('toast-pill');
  let timer = null;
  return function showToast(message) {
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-shown');
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      el.classList.remove('is-shown');
    }, 2400);
  };
}

function loadWithSpinner(img, loader, src, alt) {
  if (!img) return;
  const token = String((Number(img.dataset.loadToken) || 0) + 1);
  img.dataset.loadToken = token;

  if (loader) loader.classList.add('is-loading');
  img.style.opacity = '0.25';

  const nextImg = new Image();
  nextImg.onload = () => {
    if (img.dataset.loadToken !== token) return;
    img.src = src;
    img.alt = alt;
    requestAnimationFrame(() => {
      if (img.dataset.loadToken !== token) return;
      img.style.opacity = '1';
      if (loader) loader.classList.remove('is-loading');
    });
  };
  nextImg.onerror = () => {
    if (img.dataset.loadToken !== token) return;
    img.src = src;
    img.alt = alt;
    img.style.opacity = '1';
    if (loader) loader.classList.remove('is-loading');
  };
  nextImg.src = src;
}

function attachHorizontalSwipe(element, onPrev, onNext) {
  if (!element) return;
  let startX = 0;
  let startY = 0;
  let tracking = false;

  element.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    startX = e.clientX;
    startY = e.clientY;
    tracking = true;
  }, { passive: true });

  element.addEventListener('pointerup', (e) => {
    if (!tracking) return;
    tracking = false;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx < 0) onNext();
      else onPrev();
    }
  }, { passive: true });

  element.addEventListener('pointercancel', () => {
    tracking = false;
  }, { passive: true });
}

function initLightbox() {
  const modal = document.getElementById('lightbox-modal');
  const img = document.getElementById('lightbox-img');
  const loader = document.getElementById('lightbox-loader');
  const titleEl = document.getElementById('lightbox-title');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');
  const closeBtn = document.getElementById('lightbox-close');
  const bodyEl = document.getElementById('lightbox-body');
  if (!modal || !img || !titleEl) return { openGallery: () => {} };

  let lastFocus = null;
  let items = [];
  let index = 0;

  function showIndex(nextIdx) {
    if (!items.length) return;
    index = (nextIdx + items.length) % items.length;
    const item = items[index];
    titleEl.textContent = `${item.title} (${index + 1}/${items.length})`;
    loadWithSpinner(img, loader, item.src, item.alt);
  }

  function close() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  function openGallery(galleryItems, startIndex) {
    lastFocus = document.activeElement;
    items = galleryItems;
    showIndex(startIndex);
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    if (closeBtn) closeBtn.focus();
  }

  if (prevBtn) prevBtn.addEventListener('click', () => showIndex(index - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => showIndex(index + 1));
  if (closeBtn) closeBtn.addEventListener('click', close);

  attachHorizontalSwipe(bodyEl, () => showIndex(index - 1), () => showIndex(index + 1));

  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') showIndex(index - 1);
    else if (e.key === 'ArrowRight') showIndex(index + 1);
  });

  return { openGallery };
}

function initAlphaSwitcher(lightbox) {
  const buttons = Array.from(document.querySelectorAll('[data-alpha-view]'));
  const dots = Array.from(document.querySelectorAll('[data-alpha-dot]'));
  const prevBtn = document.getElementById('alpha-prev-btn');
  const nextBtn = document.getElementById('alpha-next-btn');
  const viewport = document.getElementById('alpha-viewport');
  const img = document.getElementById('alpha-preview-img');
  const loader = document.getElementById('alpha-loader');
  const urlEl = document.getElementById('alpha-preview-url');
  const captionEl = document.getElementById('alpha-preview-caption');
  const zoomBtn = document.getElementById('alpha-zoom-btn');
  if (!buttons.length || !img) return;

  let currentIdx = 0;

  function selectIndex(idx) {
    currentIdx = (idx + ALPHA_ORDER.length) % ALPHA_ORDER.length;
    const key = ALPHA_ORDER[currentIdx];
    const view = ALPHA_VIEWS[key];
    if (!view) return;

    buttons.forEach((b) => {
      const active = b.dataset.alphaView === key;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    dots.forEach((d, i) => {
      d.classList.toggle('is-active', i === currentIdx);
    });

    loadWithSpinner(img, loader, view.src, view.alt);
    if (urlEl) urlEl.textContent = view.url;
    if (captionEl) captionEl.textContent = view.caption;
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = ALPHA_ORDER.indexOf(btn.dataset.alphaView);
      if (idx !== -1) selectIndex(idx);
    });
  });

  dots.forEach((dot, idx) => {
    dot.addEventListener('click', () => selectIndex(idx));
  });

  if (prevBtn) prevBtn.addEventListener('click', () => selectIndex(currentIdx - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => selectIndex(currentIdx + 1));
  attachHorizontalSwipe(viewport, () => selectIndex(currentIdx - 1), () => selectIndex(currentIdx + 1));

  if (zoomBtn) {
    zoomBtn.addEventListener('click', () => {
      const gallery = ALPHA_ORDER.map((k) => ALPHA_VIEWS[k]);
      lightbox.openGallery(gallery, currentIdx);
    });
  }
}

function initOrbitSwitcher(lightbox) {
  const buttons = Array.from(document.querySelectorAll('[data-orbit-view]'));
  const viewport = document.getElementById('orbit-viewport');
  const img = document.getElementById('orbit-preview-img');
  const loader = document.getElementById('orbit-loader');
  const captionEl = document.getElementById('orbit-preview-caption');
  const zoomBtn = document.getElementById('orbit-zoom-btn');
  if (!buttons.length || !img) return;

  let currentIdx = 0;

  function selectOrbit(idx) {
    currentIdx = (idx + ORBIT_ORDER.length) % ORBIT_ORDER.length;
    const key = ORBIT_ORDER[currentIdx];
    const view = ORBIT_VIEWS[key];
    if (!view) return;

    buttons.forEach((b) => {
      const active = b.dataset.orbitView === key;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });

    loadWithSpinner(img, loader, view.src, view.alt);
    if (captionEl) captionEl.textContent = view.caption;
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = ORBIT_ORDER.indexOf(btn.dataset.orbitView);
      if (idx !== -1) selectOrbit(idx);
    });
  });

  attachHorizontalSwipe(viewport, () => selectOrbit(currentIdx - 1), () => selectOrbit(currentIdx + 1));

  if (zoomBtn) {
    zoomBtn.addEventListener('click', () => {
      const gallery = ORBIT_ORDER.map((k) => ORBIT_VIEWS[k]);
      lightbox.openGallery(gallery, currentIdx);
    });
  }
}

function initStackFilter() {
  const filterBtns = Array.from(document.querySelectorAll('[data-stack-filter]'));
  const nodes = Array.from(document.querySelectorAll('.stack-node[data-category]'));
  const countEl = document.getElementById('stack-visible-count');
  if (!filterBtns.length || !nodes.length) return;

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.stackFilter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });

      let visibleCount = 0;
      nodes.forEach((node) => {
        const show = cat === 'all' || node.dataset.category === cat;
        node.classList.toggle('is-hidden', !show);
        if (show) visibleCount += 1;
      });
      if (countEl) countEl.textContent = `${visibleCount} items`;
    });
  });
}

function initTerminalEmulator() {
  const output = document.getElementById('terminal-output');
  const input = document.getElementById('terminal-input');
  const chips = Array.from(document.querySelectorAll('[data-term-cmd]'));
  if (!output || !input) return;

  const history = [];
  let historyIdx = -1;

  const COMMANDS = {
    help: [
      'Available commands:',
      '  whoami     Identity and academic focus',
      '  neofetch   Workstation & compositor setup',
      '  projects   Public GitHub repositories',
      '  stack      Core languages and tools',
      '  socials    GitHub & LinkedIn links',
      '  clear      Clear terminal output'
    ],
    whoami: [
      'Ishaan Gupta (@DragonPlayz-1)',
      'Class 10 Student · Don Bosco School',
      'Focus: Linux system administration, Wayland desktop tooling, and full-stack apps.'
    ],
    neofetch: [
      'OS       CachyOS Linux (Arch-based)',
      'WM       Hyprland (Wayland)',
      'Storage  GRUB / BTRFS',
      'Surface  Orbit Desktop (EWW + Python + GTK)',
      'Editor   VS Code & Terminal'
    ],
    projects: [
      '1. alpha-terminal  TypeScript · Next.js · PostgreSQL · Prisma · Lightweight Charts',
      '   Paper-trading terminal, analytics, trade journal & isolated perpetuals.',
      '2. orbit-desktop   Python · Shell · EWW · GTK · Wayland/X11',
      '   Calm configurable EWW desktop surface and local customization studio.',
      '3. widgets         SCSS · Shell (Legacy universal-resolution EWW fork -> Orbit)'
    ],
    stack: [
      'Systems & Linux : CachyOS, Hyprland, EWW/GTK, GRUB/BTRFS, Bash',
      'Web & Backend   : TypeScript, Next.js, React, Python, JavaScript, SCSS, WebGL',
      'Data & Testing  : PostgreSQL, Prisma, Playwright, Vitest, Git'
    ],
    socials: [
      'GitHub   https://github.com/DragonPlayz-1',
      'LinkedIn https://www.linkedin.com/in/ishaan-gupta-dbs/?originalSubdomain=in'
    ]
  };

  function appendLine(text, className) {
    const div = document.createElement('div');
    if (className) div.className = className;
    div.textContent = text;
    output.appendChild(div);
  }

  function runCommand(raw) {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;

    history.unshift(cmd);
    historyIdx = -1;

    if (cmd === 'clear') {
      output.textContent = '';
      return;
    }

    appendLine(`ishaan@cachyos:~ $ ${cmd}`, 'term-cmd-line');
    const lines = COMMANDS[cmd];
    if (lines) {
      lines.forEach((line) => appendLine(line));
    } else {
      appendLine(`zsh: command not found: ${cmd}. Try 'help'.`, 'term-accent');
    }
    output.scrollTop = output.scrollHeight;
  }

  chips.forEach((chip) => {
    chip.addEventListener('click', () => runCommand(chip.dataset.termCmd));
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      runCommand(input.value);
      input.value = '';
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length && historyIdx < history.length - 1) {
        historyIdx += 1;
        input.value = history[historyIdx];
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx > 0) {
        historyIdx -= 1;
        input.value = history[historyIdx];
      } else {
        historyIdx = -1;
        input.value = '';
      }
    }
  });
}

function initCopyButtons(toast) {
  const buttons = Array.from(document.querySelectorAll('[data-copy-text]'));
  buttons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copyText;
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        toast(`Copied: ${text}`);
      } catch {
        toast('Copy unavailable in this context');
      }
    });
  });
}

function initMobileDrawer() {
  const toggle = document.getElementById('menu-toggle');
  const drawer = document.getElementById('mobile-drawer');
  const closeBtn = document.getElementById('mobile-drawer-close');
  if (!toggle || !drawer) return;

  const links = Array.from(drawer.querySelectorAll('a'));

  function setOpen(open, restoreFocus = true) {
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    toggle.setAttribute('aria-expanded', String(open));
    if (open && closeBtn) closeBtn.focus();
    if (!open && restoreFocus) toggle.focus({ preventScroll: true });
  }

  toggle.addEventListener('click', () => setOpen(true));
  if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));
  links.forEach((link) => link.addEventListener('click', () => setOpen(false, false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('is-open')) setOpen(false);
  });
}

function initCommandPalette(toast) {
  const trigger = document.getElementById('cmd-trigger');
  const mobileTrigger = document.getElementById('mobile-cmd-trigger');
  const modal = document.getElementById('cmd-modal');
  const input = document.getElementById('cmd-input');
  const list = document.getElementById('cmd-list');
  if (!modal || !input || !list) return;

  const ACTIONS = [
    { label: 'Jump to Hero Stage', hint: '#hero', run: () => jumpTo('#hero') },
    { label: 'Inspect Alpha Terminal', hint: '#alpha-terminal', run: () => jumpTo('#alpha-terminal') },
    { label: 'Inspect Orbit Desktop & Systems', hint: '#orbit-systems', run: () => jumpTo('#orbit-systems') },
    { label: 'About Ishaan & Tech Stack', hint: '#about', run: () => jumpTo('#about') },
    { label: 'Interactive Terminal & Interests', hint: '#craft', run: () => jumpTo('#craft') },
    { label: 'Connect & Social Links', hint: '#contact', run: () => jumpTo('#contact') },
    { label: 'Open GitHub (@DragonPlayz-1)', hint: 'External', run: () => window.open('https://github.com/DragonPlayz-1', '_blank', 'noopener,noreferrer') },
    { label: 'Open LinkedIn Profile', hint: 'External', run: () => window.open('https://www.linkedin.com/in/ishaan-gupta-dbs/?originalSubdomain=in', '_blank', 'noopener,noreferrer') },
    { label: 'Copy LinkedIn URL', hint: 'Clipboard', run: () => copyWithFeedback('https://www.linkedin.com/in/ishaan-gupta-dbs/?originalSubdomain=in', toast) },
    { label: 'Copy GitHub URL', hint: 'Clipboard', run: () => copyWithFeedback('https://github.com/DragonPlayz-1', toast) }
  ];

  let filtered = ACTIONS.slice();
  let selectedIdx = 0;
  let lastFocus = null;

  function jumpTo(selector) {
    const target = document.querySelector(selector);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (history.replaceState) history.replaceState(null, '', selector);
    }
  }

  function render() {
    list.textContent = '';
    filtered.forEach((act, idx) => {
      const li = document.createElement('li');
      li.className = 'cmd-item';
      const btn = document.createElement('button');
      btn.type = 'button';
      if (idx === selectedIdx) btn.classList.add('is-selected');

      const spanLabel = document.createElement('span');
      spanLabel.textContent = act.label;
      const spanHint = document.createElement('span');
      spanHint.className = 'cmd-item-hint';
      spanHint.textContent = act.hint;

      btn.appendChild(spanLabel);
      btn.appendChild(spanHint);
      btn.addEventListener('click', () => {
        close(false);
        act.run();
      });
      li.appendChild(btn);
      list.appendChild(li);
    });
    const selectedBtn = list.querySelector('.is-selected');
    if (selectedBtn && typeof selectedBtn.scrollIntoView === 'function') {
      selectedBtn.scrollIntoView({ block: 'nearest' });
    }
  }

  function open() {
    lastFocus = document.activeElement;
    input.value = '';
    filtered = ACTIONS.slice();
    selectedIdx = 0;
    render();
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    input.focus();
  }

  function close(restoreFocus = true) {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (restoreFocus && lastFocus && typeof lastFocus.focus === 'function') {
      lastFocus.focus();
    }
  }

  if (trigger) trigger.addEventListener('click', open);
  if (mobileTrigger) mobileTrigger.addEventListener('click', () => {
    const drawer = document.getElementById('mobile-drawer');
    const menuToggle = document.getElementById('menu-toggle');
    if (drawer) {
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
    }
    if (menuToggle) {
      menuToggle.setAttribute('aria-expanded', 'false');
    }
    open();
  });
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    filtered = ACTIONS.filter((a) => a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q));
    selectedIdx = 0;
    render();
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length) selectedIdx = (selectedIdx + 1) % filtered.length;
      render();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length) selectedIdx = (selectedIdx - 1 + filtered.length) % filtered.length;
      render();
    } else if (e.key === 'Enter' && filtered[selectedIdx]) {
      e.preventDefault();
      const act = filtered[selectedIdx];
      close(false);
      act.run();
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (modal.classList.contains('is-open')) close();
      else open();
    } else if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      close();
    }
  });
}

async function copyWithFeedback(text, toast) {
  try {
    await navigator.clipboard.writeText(text);
    toast(`Copied: ${text}`);
  } catch {
    toast('Copy unavailable in this context');
  }
}
