import React, { useEffect, useRef } from 'react';

/* ── Star animation: same engine as acmStarCanvas.js, adapted for Stellar ──
   - no pointer / hover interaction (animation never reacts to the mouse)
   - white / blue-white shooting stars instead of pink
   - plus a slowly rotating spiral galaxy                                  */
const STAR_COLOR = '#fff';
const STAR_SIZE = 1.5;
const STAR_MIN_SCALE = 0.2;
const OVERFLOW_THRESHOLD = 50;
const SHOOTING_STAR_PERIOD = 420;
const MIN_ACTIVE_SHOOTING_STARS = 2;
const MAX_ACTIVE_SHOOTING_STARS = 5;

/* ── Galaxy layer ─────────────────────────────────────────────── */

// Pre-renders a spiral galaxy once onto an offscreen canvas (cheap to rotate).
function buildGalaxySprite() {
  const S = 700;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d');
  if (!g) return c;

  const cx = S / 2;
  const R = (S / 2) * 0.96;
  g.globalCompositeOperation = 'lighter';

  const halo = g.createRadialGradient(cx, cx, 0, cx, cx, R);
  halo.addColorStop(0, 'rgba(255, 235, 190, 0.55)');
  halo.addColorStop(0.12, 'rgba(255, 215, 150, 0.26)');
  halo.addColorStop(0.45, 'rgba(110, 160, 255, 0.09)');
  halo.addColorStop(1, 'rgba(60, 100, 200, 0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, S, S);

  const ARMS = 3;
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

  // spiral arms
  for (let i = 0; i < 9000; i++) {
    const r = R * Math.pow(Math.random(), 0.65);
    const t = r / R;
    const arm = Math.floor(Math.random() * ARMS);
    const theta = (arm / ARMS) * Math.PI * 2 + t * 6.5 + gauss() * (0.12 + t * 0.35);
    const x = cx + r * Math.cos(theta);
    const y = cx + r * Math.sin(theta);
    const red = Math.round(255 - 105 * t);
    const green = Math.round(225 - 35 * t);
    const blue = Math.round(170 + 85 * t);
    const alpha = (0.25 + 0.6 * Math.random()) * (1 - 0.5 * t);
    const size = Math.random() < 0.025 ? 2.2 : 0.6 + Math.random() * 1.2;
    g.fillStyle = `rgba(${red}, ${green}, ${blue}, ${alpha})`;
    g.fillRect(x, y, size, size);
  }

  // bright core bulge
  for (let i = 0; i < 1500; i++) {
    const r = R * 0.16 * Math.abs(gauss());
    const theta = Math.random() * Math.PI * 2;
    g.fillStyle = `rgba(255, 232, 185, ${0.25 + 0.5 * Math.random()})`;
    g.fillRect(cx + r * Math.cos(theta), cx + r * Math.sin(theta), 1.4, 1.4);
  }

  return c;
}


function initStarCanvas(canvas, host) {
  const context = canvas.getContext('2d');
  if (!context || !host) return () => {};

  let scale = 1;
  let width = 0;
  let height = 0;
  let rafId = 0;
  let lastFrameTime = 0;
  let lastShooterAt = 0;
  let isVisible = false;

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isReducedMotion = motionQuery.matches;

  const velocity = { x: 0, y: 0, tx: -0.65, ty: 0.24, z: 0.0005 };
  const stars = [];
  const shootingStars = [];

  // galaxy state
  const galaxySprite = buildGalaxySprite();
  let galaxyAngle = Math.random() * Math.PI * 2;
  let clock = 0;

  const getStarCount = () => {
    const viewportWidth = window.innerWidth;
    const densityMultiplier =
      viewportWidth <= 640 ? 1.2 : viewportWidth <= 1024 ? 1.1 : 1;
    const base = Math.max(
      90,
      Math.min(260, Math.round((width + height) / (8 * scale))),
    );
    return Math.round(base * densityMultiplier);
  };

  const placeStar = (star) => {
    star.x = Math.random() * width;
    star.y = Math.random() * height;
  };

  const generateStars = () => {
    const nextCount = getStarCount();
    while (stars.length < nextCount) {
      const star = {
        x: 0,
        y: 0,
        z: STAR_MIN_SCALE + Math.random() * (1 - STAR_MIN_SCALE),
      };
      placeStar(star);
      stars.push(star);
    }
    if (stars.length > nextCount) stars.length = nextCount;
  };

  const recycleStar = (star) => {
    let direction = 'z';
    const vx = Math.abs(velocity.x);
    const vy = Math.abs(velocity.y);

    if (vx > 1 || vy > 1) {
      const axis =
        vx > vy
          ? Math.random() < vx / (vx + vy) ? 'h' : 'v'
          : Math.random() < vy / (vx + vy) ? 'v' : 'h';

      if (axis === 'h') {
        direction = velocity.x > 0 ? 'l' : 'r';
      } else {
        direction = velocity.y > 0 ? 't' : 'b';
      }
    }

    star.z = STAR_MIN_SCALE + Math.random() * (1 - STAR_MIN_SCALE);

    if (direction === 'z') {
      star.z = 0.1;
      star.x = Math.random() * width;
      star.y = Math.random() * height;
    } else if (direction === 'l') {
      star.x = -OVERFLOW_THRESHOLD;
      star.y = height * Math.random();
    } else if (direction === 'r') {
      star.x = width + OVERFLOW_THRESHOLD;
      star.y = height * Math.random();
    } else if (direction === 't') {
      star.x = width * Math.random();
      star.y = -OVERFLOW_THRESHOLD;
    } else if (direction === 'b') {
      star.x = width * Math.random();
      star.y = height + OVERFLOW_THRESHOLD;
    }
  };

  const resize = () => {
    const rect = host.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    scale = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.round(rect.width * scale);
    height = Math.round(rect.height * scale);
    canvas.width = width;
    canvas.height = height;

    generateStars();
    stars.forEach(placeStar);
  };

  const getShootingDirection = () => {
    const speed = Math.hypot(velocity.x, velocity.y);
    if (speed > 0.35) {
      return { x: velocity.x / speed, y: velocity.y / speed };
    }
    return { x: -0.92, y: 0.38 };
  };

  const spawnShootingStar = () => {
    if (!width || !height || shootingStars.length >= MAX_ACTIVE_SHOOTING_STARS) return;

    const direction = getShootingDirection();
    const speed = (16 + Math.random() * 8) * scale;
    const fromHorizontalEdge = Math.abs(direction.x) >= Math.abs(direction.y);
    let x = 0;
    let y = 0;

    if (fromHorizontalEdge) {
      x = direction.x > 0
        ? -OVERFLOW_THRESHOLD * scale
        : width + OVERFLOW_THRESHOLD * scale;
      y = height * (0.08 + Math.random() * 0.34);
    } else {
      x = width * (0.45 + Math.random() * 0.45);
      y = direction.y > 0
        ? -OVERFLOW_THRESHOLD * scale
        : height + OVERFLOW_THRESHOLD * scale;
    }

    shootingStars.push({
      x,
      y,
      vx: direction.x * speed,
      vy: direction.y * speed,
      life: 0,
      ttl: 980 + Math.random() * 520,
      length: (140 + Math.random() * 130) * scale,
      width: (1.4 + Math.random() * 1.4) * scale,
    });
  };

  const updateCosmos = (deltaMs) => {
    clock += deltaMs;
    galaxyAngle += deltaMs * 0.00004;
  };

  const drawGalaxy = () => {
    if (!width || !height) return;
    const size = Math.max(Math.min(width, height) * 0.8, width * 0.3);
    const cx = width * (width > height ? 0.78 : 0.65) + Math.sin(clock / 20000) * width * 0.02;
    const cy = height * 0.27 + Math.cos(clock / 26000) * height * 0.02;
    context.save();
    context.globalCompositeOperation = 'lighter';
    context.globalAlpha = 0.55;
    context.translate(cx, cy);
    context.rotate(-0.5);
    context.scale(1, 0.45);
    context.rotate(galaxyAngle);
    context.drawImage(galaxySprite, -size / 2, -size / 2, size, size);
    context.restore();
  };

  const update = (deltaMs, now) => {
    updateCosmos(deltaMs);
    velocity.tx *= 0.96;
    velocity.ty *= 0.96;
    velocity.x += (velocity.tx - velocity.x) * 0.8;
    velocity.y += (velocity.ty - velocity.y) * 0.8;

    stars.forEach((star) => {
      star.x += velocity.x * star.z;
      star.y += velocity.y * star.z;
      star.x += (star.x - width / 2) * velocity.z * star.z;
      star.y += (star.y - height / 2) * velocity.z * star.z;
      star.z += velocity.z;

      if (
        star.x < -OVERFLOW_THRESHOLD ||
        star.x > width + OVERFLOW_THRESHOLD ||
        star.y < -OVERFLOW_THRESHOLD ||
        star.y > height + OVERFLOW_THRESHOLD
      ) {
        recycleStar(star);
      }
    });

    if (
      now - lastShooterAt > SHOOTING_STAR_PERIOD ||
      shootingStars.length < MIN_ACTIVE_SHOOTING_STARS
    ) {
      spawnShootingStar();
      lastShooterAt = now;
    }

    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const shooter = shootingStars[i];
      shooter.life += deltaMs;
      shooter.x += shooter.vx * (deltaMs / 16.67);
      shooter.y += shooter.vy * (deltaMs / 16.67);

      if (
        shooter.life > shooter.ttl ||
        shooter.x < -shooter.length ||
        shooter.x > width + shooter.length ||
        shooter.y < -shooter.length ||
        shooter.y > height + shooter.length
      ) {
        shootingStars.splice(i, 1);
      }
    }
  };

  const render = () => {
    context.clearRect(0, 0, width, height);
    drawGalaxy();
    context.save();
    context.globalCompositeOperation = 'lighter';

    stars.forEach((star) => {
      context.beginPath();
      context.lineCap = 'round';
      context.lineWidth = STAR_SIZE * star.z * scale;
      context.globalAlpha = 0.35 + 0.65 * Math.random();
      context.strokeStyle = STAR_COLOR;
      context.moveTo(star.x, star.y);

      let tailX = velocity.x * 2;
      let tailY = velocity.y * 2;
      if (Math.abs(tailX) < 0.1) tailX = 0.5;
      if (Math.abs(tailY) < 0.1) tailY = 0.5;
      context.lineTo(star.x + tailX, star.y + tailY);
      context.stroke();
    });

    shootingStars.forEach((shooter) => {
      const progress = Math.min(shooter.life / shooter.ttl, 1);
      const fade = Math.sin(progress * Math.PI);
      const angle = Math.atan2(shooter.vy, shooter.vx);
      const tailX = Math.cos(angle) * shooter.length;
      const tailY = Math.sin(angle) * shooter.length;
      const gradient = context.createLinearGradient(
        shooter.x - tailX,
        shooter.y - tailY,
        shooter.x,
        shooter.y,
      );

      // white / blue-white (no pink)
      gradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
      gradient.addColorStop(0.55, `rgba(200, 220, 255, ${0.42 * fade})`);
      gradient.addColorStop(1, `rgba(255, 255, 255, ${fade})`);

      context.beginPath();
      context.lineCap = 'round';
      context.lineWidth = shooter.width;
      context.globalAlpha = 1;
      context.strokeStyle = gradient;
      context.moveTo(shooter.x - tailX, shooter.y - tailY);
      context.lineTo(shooter.x, shooter.y);
      context.stroke();
    });

    context.restore();
  };

  const step = (now) => {
    if (!isVisible || isReducedMotion) {
      rafId = 0;
      return;
    }
    const deltaMs = lastFrameTime ? Math.min(now - lastFrameTime, 48) : 16.67;
    lastFrameTime = now;
    update(deltaMs, now);
    render();
    rafId = requestAnimationFrame(step);
  };

  const start = () => {
    if (rafId || isReducedMotion) return;
    lastFrameTime = 0;
    lastShooterAt = 0;
    spawnShootingStar();
    spawnShootingStar();
    rafId = requestAnimationFrame(step);
  };

  const stop = () => {
    if (!rafId) return;
    cancelAnimationFrame(rafId);
    rafId = 0;
  };

  const onResize = () => {
    resize();
    render();
  };

  const onMotionChange = () => {
    isReducedMotion = motionQuery.matches;
    if (isReducedMotion) {
      stop();
      context.clearRect(0, 0, width, height);
    } else if (isVisible) {
      start();
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      isVisible = entries.some((entry) => entry.isIntersecting);
      if (isVisible) {
        resize();
        start();
      } else {
        stop();
      }
    },
    { rootMargin: '120px 0px', threshold: 0.01 },
  );

  resize();
  render();
  observer.observe(host);
  window.addEventListener('resize', onResize, { passive: true });
  motionQuery.addEventListener('change', onMotionChange);

  return () => {
    stop();
    observer.disconnect();
    window.removeEventListener('resize', onResize);
    motionQuery.removeEventListener('change', onMotionChange);
  };
}

const HOST_STYLE: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 0,
  pointerEvents: 'none',
  overflow: 'hidden',
  background: '#000',
};

const CANVAS_STYLE: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
};

function StarField() {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || !hostRef.current) return undefined;
    return initStarCanvas(canvasRef.current, hostRef.current);
  }, []);

  return (
    <div className="tg-starfield" aria-hidden="true" ref={hostRef} style={HOST_STYLE}>
      <canvas ref={canvasRef} className="tg-star-canvas" style={CANVAS_STYLE} />
    </div>
  );
}

export default StarField;