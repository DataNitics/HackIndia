import { initHeroScene, initStarfield } from './scene3d.js';

const heroScene = initHeroScene(document.getElementById('hero-3d'));
initStarfield(document.getElementById('bg-canvas'));

// Shape switcher
document.querySelectorAll('[data-shape]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-shape]').forEach((b) => b.classList.toggle('active', b === btn));
    heroScene.setShape(btn.dataset.shape);
  });
});

// Mobile navigation
const navToggle = document.getElementById('nav-toggle');
const navLinks = document.getElementById('nav-links');
navToggle?.addEventListener('click', () => {
  const open = navLinks.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(open));
});
navLinks?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    navToggle?.setAttribute('aria-expanded', 'false');
  });
});

// 3D tilt cards
const supportsTilt = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (supportsTilt) {
  document.querySelectorAll('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rx = (0.5 - py) * 10;
      const ry = (px - 0.5) * 12;
      card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(6px)`;
      card.style.setProperty('--gx', `${px * 100}%`);
      card.style.setProperty('--gy', `${py * 100}%`);
    });

    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });
}

// Project filters
const filterBtns = document.querySelectorAll('[data-filter]');
const projectCards = document.querySelectorAll('.project-card');
filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const filter = btn.dataset.filter;
    filterBtns.forEach((b) => b.classList.toggle('active', b === btn));
    projectCards.forEach((card) => {
      card.hidden = filter !== 'all' && card.dataset.category !== filter;
    });
  });
});

// Scroll reveal
const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.14 }
);
document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

// API health badge
async function checkApi() {
  const dot = document.getElementById('api-dot');
  const label = document.getElementById('api-label');
  try {
    const res = await fetch('/api/health');
    if (!res.ok) throw new Error();
    dot?.classList.remove('offline');
    if (label) label.textContent = 'Available for projects · API Online';
  } catch {
    dot?.classList.add('offline');
    if (label) label.textContent = 'Available for projects';
  }
}
checkApi();

// Contact form
const form = document.getElementById('contact-form');
const statusEl = document.getElementById('contact-status');
const submitBtn = document.getElementById('contact-submit');

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    name: document.getElementById('contact-name').value.trim(),
    email: document.getElementById('contact-email').value.trim(),
    message: document.getElementById('contact-message').value.trim(),
  };

  submitBtn.disabled = true;
  statusEl.className = 'form-status';
  statusEl.textContent = 'Sending...';

  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Could not send message.');

    statusEl.className = 'form-status ok';
    statusEl.textContent = 'Message sent! Thanks for reaching out.';
    form.reset();
  } catch (err) {
    statusEl.className = 'form-status err';
    statusEl.textContent = err.message;
  } finally {
    submitBtn.disabled = false;
  }
});
