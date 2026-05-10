'use strict';

// ═══════════════════════════════════════════════
// ReplitBlocker — remove "Made with Replit" badge
// ═══════════════════════════════════════════════
(function blockReplitBadge() {
  const SELECTORS = [
    '[id*="replit"]', '[class*="replit"]',
    'iframe[src*="replit.com"]', 'iframe[src*="repl.it"]',
    'script[src*="replit.com/public/js/replit-badge"]',
  ];
  function nuke(node) {
    if (!node || node.nodeType !== 1) return;
    const id = (node.id || '').toLowerCase();
    const cls = (typeof node.className === 'string' ? node.className : '').toLowerCase();
    const src = (node.src || node.href || '').toLowerCase();
    const tag = (node.tagName || '').toLowerCase();
    const isReplit = id.includes('replit') || cls.includes('replit') ||
      src.includes('replit-badge') ||
      (tag === 'iframe' && (src.includes('replit.com') || src.includes('repl.it')));
    if (isReplit) { node.remove(); return; }
    if (tag === 'script' && src.includes('replit-badge')) node.remove();
  }
  const obs = new MutationObserver(records => {
    records.forEach(r => r.addedNodes.forEach(n => {
      nuke(n);
      if (n.querySelectorAll) SELECTORS.forEach(s => n.querySelectorAll(s).forEach(el => el.remove()));
    }));
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => {
    SELECTORS.forEach(s => document.querySelectorAll(s).forEach(el => el.remove()));
  });
})();

// ═══════════════════════════════════════════════
// ProgressBar
// ═══════════════════════════════════════════════
class ProgressBar {
  constructor(el) {
    this.el = el;
    this._raf = null;
    this._ticking = false;
    window.addEventListener('scroll', () => {
      if (!this._ticking) {
        this._raf = requestAnimationFrame(() => { this.update(); this._ticking = false; });
        this._ticking = true;
      }
    }, { passive: true });
    this.update();
  }
  update() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    this.el.style.width = pct + '%';
  }
}

// ═══════════════════════════════════════════════
// ThemeManager — dark / light / system
// ═══════════════════════════════════════════════
class ThemeManager {
  constructor() {
    this.order = ['dark', 'light', 'system'];
    this.icons = {
      dark:   `<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
      light:  `<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
      system: `<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
    };
    this.labels = { dark: 'Dark mode', light: 'Light mode', system: 'System default' };
    this.stored = localStorage.getItem('portfolio-theme') || 'dark';
    this.apply(this.stored);

    document.querySelectorAll('.theme-cycle-btn').forEach(btn => {
      btn.addEventListener('click', () => this.cycle());
    });

    window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
      if (this.stored === 'system') this.apply('system');
    });
  }

  cycle() {
    const idx = this.order.indexOf(this.stored);
    const next = this.order[(idx + 1) % this.order.length];
    this.setTheme(next);
  }

  resolve(val) {
    if (val === 'system') return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    return val;
  }

  apply(val) {
    const resolved = this.resolve(val);
    document.documentElement.setAttribute('data-theme', resolved);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = resolved === 'light' ? '#009e80' : '#00d4aa';
    document.querySelectorAll('.theme-cycle-btn').forEach(btn => {
      btn.innerHTML = this.icons[val];
      btn.title = `Current: ${this.labels[val]} — click to switch`;
      btn.setAttribute('aria-label', `Theme: ${this.labels[val]}`);
    });
  }

  setTheme(val) {
    this.stored = val;
    localStorage.setItem('portfolio-theme', val);
    this.apply(val);
  }
}

// ═══════════════════════════════════════════════
// ParticleSystem — performance-aware canvas particles
// ═══════════════════════════════════════════════
class Particle {
  constructor(canvas) { this.canvas = canvas; this.reset(); }
  reset() {
    this.x = Math.random() * this.canvas.width;
    this.y = Math.random() * this.canvas.height;
    this.size = Math.random() * 1.8 + 0.4;
    this.speedX = (Math.random() - 0.5) * 0.35;
    this.speedY = (Math.random() - 0.5) * 0.35;
    this.opacity = Math.random() * 0.45 + 0.1;
    this.pulse = Math.random() * Math.PI * 2;
    this.pulseSpeed = 0.018 + Math.random() * 0.018;
  }
  update() {
    this.x += this.speedX;
    this.y += this.speedY;
    this.pulse += this.pulseSpeed;
    if (this.x < 0 || this.x > this.canvas.width || this.y < 0 || this.y > this.canvas.height) this.reset();
  }
  draw(ctx, color) {
    const op = this.opacity * (0.8 + 0.2 * Math.sin(this.pulse));
    ctx.save();
    ctx.globalAlpha = op;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class ParticleSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.raf = null;
    this.paused = false;
    this.isMobile = window.innerWidth < 768;
    this.count = this.isMobile ? 35 : 70;
    this.maxDist = this.isMobile ? 90 : 120;
    this.resize();
    window.addEventListener('resize', () => this.onResize(), { passive: true });
    for (let i = 0; i < this.count; i++) this.particles.push(new Particle(canvas));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.paused = true; cancelAnimationFrame(this.raf); }
      else { this.paused = false; this.animate(); }
    });
    this.animate();
  }
  onResize() {
    this.isMobile = window.innerWidth < 768;
    this.count = this.isMobile ? 35 : 70;
    this.maxDist = this.isMobile ? 90 : 120;
    this.resize();
  }
  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }
  getColor() {
    return document.documentElement.getAttribute('data-theme') === 'light' ? '#009e80' : '#00d4aa';
  }
  drawConnections(color) {
    for (let i = 0; i < this.particles.length; i++) {
      for (let j = i + 1; j < this.particles.length; j++) {
        const dx = this.particles[i].x - this.particles[j].x;
        const dy = this.particles[i].y - this.particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < this.maxDist) {
          this.ctx.save();
          this.ctx.globalAlpha = (1 - dist / this.maxDist) * 0.13;
          this.ctx.strokeStyle = color;
          this.ctx.lineWidth = 0.5;
          this.ctx.beginPath();
          this.ctx.moveTo(this.particles[i].x, this.particles[i].y);
          this.ctx.lineTo(this.particles[j].x, this.particles[j].y);
          this.ctx.stroke();
          this.ctx.restore();
        }
      }
    }
  }
  animate() {
    if (this.paused) return;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const color = this.getColor();
    this.particles.forEach(p => { p.update(); p.draw(this.ctx, color); });
    if (!this.isMobile) this.drawConnections(color);
    this.raf = requestAnimationFrame(() => this.animate());
  }
}

// ═══════════════════════════════════════════════
// TiltEffect — 3D card tilt on hover (desktop only)
// ═══════════════════════════════════════════════
class TiltEffect {
  constructor(el) {
    if (window.matchMedia('(hover: none)').matches) return;
    this.el = el;
    this.MAX = 7;
    el.addEventListener('mousemove', e => this.onMove(e), { passive: true });
    el.addEventListener('mouseleave', () => this.onLeave());
  }
  onMove(e) {
    const rect = this.el.getBoundingClientRect();
    const dx = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
    const dy = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);
    this.el.style.transform = `perspective(800px) rotateX(${-dy * this.MAX}deg) rotateY(${dx * this.MAX}deg) scale3d(1.02,1.02,1.02)`;
    this.el.style.transition = 'transform 0.08s ease';
  }
  onLeave() {
    this.el.style.transform = 'perspective(800px) rotateX(0) rotateY(0) scale3d(1,1,1)';
    this.el.style.transition = 'transform 0.5s cubic-bezier(0.22,1,0.36,1)';
  }
}

// ═══════════════════════════════════════════════
// RippleEffect — click ripple
// ═══════════════════════════════════════════════
class RippleEffect {
  constructor(el) {
    el.addEventListener('click', e => this.trigger(e, el));
  }
  trigger(e, el) {
    const rect = el.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 2;
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - rect.left - size / 2}px;top:${e.clientY - rect.top - size / 2}px;`;
    el.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  }
}

// ═══════════════════════════════════════════════
// MagneticButton (desktop only)
// ═══════════════════════════════════════════════
class MagneticButton {
  constructor(el) {
    if (window.matchMedia('(hover: none)').matches) return;
    this.el = el;
    this.strength = 0.28;
    el.addEventListener('mousemove', e => this.onMove(e), { passive: true });
    el.addEventListener('mouseleave', () => this.onLeave());
  }
  onMove(e) {
    const rect = this.el.getBoundingClientRect();
    const dx = (e.clientX - rect.left - rect.width / 2) * this.strength;
    const dy = (e.clientY - rect.top - rect.height / 2) * this.strength;
    this.el.style.transform = `translate(${dx}px, ${dy}px)`;
    this.el.style.transition = 'transform 0.15s ease';
  }
  onLeave() {
    this.el.style.transform = 'translate(0,0)';
    this.el.style.transition = 'transform 0.4s cubic-bezier(0.22,1,0.36,1)';
  }
}

// ═══════════════════════════════════════════════
// TypeWriter — animated typing
// ═══════════════════════════════════════════════
class TypeWriter {
  constructor(el, words, opts = {}) {
    this.el = el;
    this.words = words;
    this.typeSpeed = opts.typeSpeed || 85;
    this.deleteSpeed = opts.deleteSpeed || 50;
    this.pauseTime = opts.pauseTime || 2200;
    this.wordIndex = 0;
    this.charIndex = 0;
    this.isDeleting = false;
    this.el.style.borderRight = '2px solid var(--teal)';
    this.el.style.paddingRight = '2px';
    if (!document.getElementById('tw-style')) {
      const s = document.createElement('style');
      s.id = 'tw-style';
      s.textContent = '@keyframes cursorBlink{0%,100%{border-color:var(--teal)}50%{border-color:transparent}}';
      document.head.appendChild(s);
    }
    this.el.style.animation = 'cursorBlink 0.7s step-end infinite';
    this.tick();
  }
  tick() {
    const word = this.words[this.wordIndex % this.words.length];
    if (this.isDeleting) {
      this.el.textContent = word.substring(0, --this.charIndex);
    } else {
      this.el.textContent = word.substring(0, ++this.charIndex);
    }
    let delay = this.isDeleting ? this.deleteSpeed : this.typeSpeed;
    if (!this.isDeleting && this.charIndex === word.length) {
      delay = this.pauseTime; this.isDeleting = true;
    } else if (this.isDeleting && this.charIndex === 0) {
      this.isDeleting = false; this.wordIndex++; delay = 300;
    }
    setTimeout(() => this.tick(), delay);
  }
}

// ═══════════════════════════════════════════════
// CursorGlow — desktop cursor spotlight
// ═══════════════════════════════════════════════
class CursorGlow {
  constructor() {
    if (window.matchMedia('(hover: none)').matches) return;
    this.el = document.createElement('div');
    this.el.className = 'cursor-glow';
    document.body.appendChild(this.el);
    this.x = -500; this.y = -500;
    this.tx = -500; this.ty = -500;
    window.addEventListener('mousemove', e => { this.tx = e.clientX; this.ty = e.clientY; }, { passive: true });
    window.addEventListener('mouseleave', () => { this.el.style.opacity = '0'; });
    window.addEventListener('mouseenter', () => { this.el.style.opacity = '1'; });
    this.animate();
  }
  animate() {
    this.x += (this.tx - this.x) * 0.07;
    this.y += (this.ty - this.y) * 0.07;
    this.el.style.transform = `translate(${this.x - 150}px, ${this.y - 150}px)`;
    requestAnimationFrame(() => this.animate());
  }
}

// ═══════════════════════════════════════════════
// ScrollReveal — fade/slide/scale on scroll
// ═══════════════════════════════════════════════
class ScrollReveal {
  constructor() {
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const delay = parseInt(el.dataset.delay || 0);
          setTimeout(() => el.classList.add('visible'), delay);
          this.observer.unobserve(el);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -48px 0px' });

    document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale, .reveal-fade').forEach(el => {
      this.observer.observe(el);
    });
  }
}

// ═══════════════════════════════════════════════
// PageLoadFade — hero elements animate in on load
// ═══════════════════════════════════════════════
class PageLoadFade {
  constructor() {
    const els = document.querySelectorAll('.load-fade');
    els.forEach((el, i) => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(20px)';
      setTimeout(() => {
        el.style.transition = `opacity 0.7s ease ${i * 120}ms, transform 0.7s ease ${i * 120}ms`;
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
      }, 80 + i * 120);
    });
  }
}

// ═══════════════════════════════════════════════
// SkillBars — animate on scroll
// ═══════════════════════════════════════════════
class SkillBars {
  constructor() {
    this.observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const bar = entry.target;
          setTimeout(() => { bar.style.width = bar.getAttribute('data-width') + '%'; }, 250);
          this.observer.unobserve(bar);
        }
      });
    }, { threshold: 0.3 });
    document.querySelectorAll('.skill-bar-fill').forEach(b => this.observer.observe(b));
  }
}

// ═══════════════════════════════════════════════
// StatCounter — animated number counters
// ═══════════════════════════════════════════════
class StatCounter {
  constructor() {
    this.started = false;
    const heroStats = document.querySelector('.hero-stats');
    if (!heroStats) return;
    const obs = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !this.started) {
        this.started = true;
        document.querySelectorAll('.stat-num').forEach(el => this.animate(el));
      }
    }, { threshold: 0.5 });
    obs.observe(heroStats);
  }
  animate(el) {
    const original = el.textContent.trim();
    if (/^\d+(st|nd|rd|th)$/.test(original)) return;
    const isPlus = original.includes('+');
    const isX = original.includes('×');
    const target = parseInt(original);
    if (isNaN(target)) return;
    let current = 0;
    const step = Math.ceil(target / 24);
    const timer = setInterval(() => {
      current = Math.min(current + step, target);
      el.textContent = current + (isPlus ? '+' : isX ? '×' : '');
      if (current >= target) clearInterval(timer);
    }, 35);
  }
}

// ═══════════════════════════════════════════════
// NavManager — mobile menu with step-up animation
// ═══════════════════════════════════════════════
class NavManager {
  constructor() {
    this.hamburger = document.getElementById('hamburger');
    this.mobileMenu = document.getElementById('mobileMenu');
    this.navLinks = document.querySelectorAll('.nav-links a');
    this.sections = document.querySelectorAll('section[id]');
    this._scrollTicking = false;

    if (this.hamburger) {
      this.hamburger.addEventListener('click', () => this.toggleMenu());
      this.mobileMenu.querySelectorAll('a').forEach(a => {
        a.addEventListener('click', () => this.closeMenu());
      });
    }

    window.addEventListener('scroll', () => {
      if (!this._scrollTicking) {
        requestAnimationFrame(() => { this.highlightActive(); this._scrollTicking = false; });
        this._scrollTicking = true;
      }
    }, { passive: true });

    document.querySelectorAll('a[href^="#"]').forEach(a => {
      a.addEventListener('click', e => this.smoothScroll(e, a));
    });

    this.staggerMobileLinks();
  }

  staggerMobileLinks() {
    if (!this.mobileMenu) return;
    this.mobileMenu.querySelectorAll('.mobile-link').forEach((link, i) => {
      link.style.setProperty('--step-delay', `${i * 60}ms`);
    });
  }

  toggleMenu() {
    const isOpen = this.mobileMenu.classList.toggle('open');
    this.hamburger.classList.toggle('open');
    if (isOpen) {
      this.mobileMenu.querySelectorAll('.mobile-link').forEach((link, i) => {
        link.classList.remove('step-in');
        void link.offsetWidth;
        setTimeout(() => link.classList.add('step-in'), i * 65);
      });
    } else {
      this.mobileMenu.querySelectorAll('.mobile-link').forEach(link => link.classList.remove('step-in'));
    }
  }

  closeMenu() {
    this.hamburger.classList.remove('open');
    this.mobileMenu.classList.remove('open');
    this.mobileMenu.querySelectorAll('.mobile-link').forEach(link => link.classList.remove('step-in'));
  }

  highlightActive() {
    let current = '';
    this.sections.forEach(s => {
      if (window.scrollY >= s.offsetTop - 120) current = s.id;
    });
    this.navLinks.forEach(a => {
      a.classList.toggle('active', a.getAttribute('href') === '#' + current);
    });
  }

  smoothScroll(e, a) {
    const href = a.getAttribute('href');
    if (!href.startsWith('#')) return;
    const target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();
    const navbar = document.getElementById('navbar');
    const offset = target.getBoundingClientRect().top + window.scrollY - (navbar ? navbar.offsetHeight : 0);
    window.scrollTo({ top: offset, behavior: 'smooth' });
  }
}

// ═══════════════════════════════════════════════
// LazyImages — native lazy load + observer fallback
// ═══════════════════════════════════════════════
class LazyImages {
  constructor() {
    const imgs = document.querySelectorAll('img[data-src]');
    if (!imgs.length) return;
    const obs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.dataset.src;
          img.removeAttribute('data-src');
          obs.unobserve(img);
        }
      });
    }, { rootMargin: '200px' });
    imgs.forEach(img => obs.observe(img));
  }
}

// ═══════════════════════════════════════════════
// PWAInstallPrompt — install banner
// ═══════════════════════════════════════════════
class PWAInstallPrompt {
  constructor() {
    this.deferredPrompt = null;
    this.banner = document.getElementById('pwaInstallBanner');
    this.installBtn = document.getElementById('pwaInstallBtn');
    this.dismissBtn = document.getElementById('pwaInstallDismiss');
    if (!this.banner) return;

    if (localStorage.getItem('pwa-dismissed') === '1') return;

    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      this.deferredPrompt = e;
      setTimeout(() => this.show(), 3500);
    });

    window.addEventListener('appinstalled', () => {
      this.hide();
      localStorage.setItem('pwa-dismissed', '1');
    });

    if (this.installBtn) {
      this.installBtn.addEventListener('click', () => this.install());
    }
    if (this.dismissBtn) {
      this.dismissBtn.addEventListener('click', () => {
        this.hide();
        localStorage.setItem('pwa-dismissed', '1');
      });
    }
  }

  show() {
    if (!this.banner || !this.deferredPrompt) return;
    this.banner.classList.add('visible');
  }

  hide() {
    if (!this.banner) return;
    this.banner.classList.remove('visible');
  }

  async install() {
    if (!this.deferredPrompt) return;
    this.deferredPrompt.prompt();
    const { outcome } = await this.deferredPrompt.userChoice;
    if (outcome === 'accepted') localStorage.setItem('pwa-dismissed', '1');
    this.deferredPrompt = null;
    this.hide();
  }
}

// ═══════════════════════════════════════════════
// PWA Service Worker registration
// ═══════════════════════════════════════════════
function registerSW() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
}

// ═══════════════════════════════════════════════
// Bootstrap
// ═══════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  new ProgressBar(document.getElementById('progressBar'));
  new ThemeManager();
  new PageLoadFade();
  new ParticleSystem(document.getElementById('particleCanvas'));
  new ScrollReveal();
  new SkillBars();
  new StatCounter();
  new NavManager();
  new LazyImages();
  new PWAInstallPrompt();

  if (window.matchMedia('(hover: none)').matches === false) {
    new CursorGlow();
  }

  const typeTarget = document.getElementById('typeTarget');
  if (typeTarget) {
    new TypeWriter(typeTarget, ['Choudhury', 'Engineer', 'Developer', 'Builder', 'Innovator'], { pauseTime: 2000 });
  }

  document.querySelectorAll('.tilt-card').forEach(el => new TiltEffect(el));
  document.querySelectorAll('.ripple-btn').forEach(el => new RippleEffect(el));
  document.querySelectorAll('.magnetic').forEach(el => new MagneticButton(el));

  registerSW();
});
