/**
 * Festive Canvas Effects: Ambient Snowfall + Celebratory Confetti Burst
 * Zero external dependencies, honors prefers-reduced-motion.
 */
(function (global) {
  'use strict';

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------
   * Ambient Snowfall
   * ------------------------------------------------------------------ */
  function initSnowfall(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || prefersReducedMotion()) return;

    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let flakes = [];
    let rafId = null;

    function resize() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      const targetCount = Math.min(70, Math.max(28, Math.floor(width / 22)));
      flakes = Array.from({ length: targetCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.4 + 0.9,
        speedY: Math.random() * 0.65 + 0.25,
        drift: Math.random() * 0.5 - 0.25,
        phase: Math.random() * Math.PI * 2,
        opacity: Math.random() * 0.45 + 0.2
      }));
    }

    function tick() {
      if (document.visibilityState === 'hidden') {
        rafId = null;
        return;
      }
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speedY;
        f.phase += 0.012;
        f.x += Math.sin(f.phase) * 0.35 + f.drift;

        if (f.y > height + 5) {
          f.y = -5;
          f.x = Math.random() * width;
        }
        if (f.x > width + 5) f.x = -5;
        if (f.x < -5) f.x = width + 5;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 250, 240, ${f.opacity})`;
        ctx.fill();
      }
      rafId = requestAnimationFrame(tick);
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    tick();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }

  /* ------------------------------------------------------------------
   * Celebratory Christmas Confetti Burst
   * ------------------------------------------------------------------ */
  let confettiActive = false;
  let confettiParticles = [];

  function launchConfetti(canvasId, originEl) {
    if (prefersReducedMotion()) return;
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    let originX = canvas.width * 0.5;
    let originY = canvas.height * 0.42;

    if (originEl) {
      const rect = originEl.getBoundingClientRect();
      originX = rect.left + rect.width / 2;
      originY = rect.top + rect.height / 2;
    }

    const palette = [
      '#d4af37', // Gold
      '#f7e08a', // Light Gold
      '#c81d25', // Crimson
      '#e63946', // Festive Red
      '#1b6b46', // Holly Green
      '#ffffff', // Snow White
      '#ffbe0b'  // Starlight
    ];

    const shapes = ['rect', 'circle', 'ribbon'];
    const count = 135;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const velocity = 4 + Math.random() * 11;
      confettiParticles.push({
        x: originX + (Math.random() - 0.5) * 30,
        y: originY + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 4.5,
        size: 5 + Math.random() * 6,
        color: palette[Math.floor(Math.random() * palette.length)],
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.25,
        gravity: 0.22 + Math.random() * 0.08,
        drag: 0.985,
        opacity: 1,
        life: 0,
        maxLife: 110 + Math.random() * 55
      });
    }

    if (confettiActive) return;
    confettiActive = true;

    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = confettiParticles.length - 1; i >= 0; i--) {
        const p = confettiParticles[i];
        p.life++;
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotSpeed;

        if (p.life > p.maxLife * 0.7) {
          p.opacity = Math.max(0, 1 - (p.life - p.maxLife * 0.7) / (p.maxLife * 0.3));
        }

        if (p.life >= p.maxLife || p.y > canvas.height + 40) {
          confettiParticles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;

        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'ribbon') {
          ctx.fillRect(-p.size * 0.8, -p.size * 0.22, p.size * 1.6, p.size * 0.44);
        } else {
          ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
        }

        ctx.restore();
      }

      if (confettiParticles.length > 0) {
        requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        confettiActive = false;
      }
    }

    requestAnimationFrame(animate);
  }

  global.BunutanEffects = {
    initSnowfall,
    launchConfetti
  };
})(window);
