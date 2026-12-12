const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function rotatePoint([x, y, z], rx, ry) {
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  return [x1, y2, z2];
}

function buildIcosahedron() {
  const phi = (1 + Math.sqrt(5)) / 2;
  const raw = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ];
  const vertices = raw.map(([x, y, z]) => {
    const len = Math.hypot(x, y, z);
    return [x / len * 1.45, y / len * 1.45, z / len * 1.45];
  });

  const edges = [];
  for (let i = 0; i < vertices.length; i++) {
    for (let j = i + 1; j < vertices.length; j++) {
      const d = Math.hypot(
        vertices[i][0] - vertices[j][0],
        vertices[i][1] - vertices[j][1],
        vertices[i][2] - vertices[j][2]
      );
      if (d < 1.6) edges.push([i, j]);
    }
  }
  return { vertices, edges };
}

function buildTorusKnot() {
  const vertices = [];
  const edges = [];
  const steps = 140;
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const p = 2;
    const q = 3;
    const r = Math.cos(q * t) + 2;
    const x = r * Math.cos(p * t) * 0.52;
    const y = r * Math.sin(p * t) * 0.52;
    const z = -Math.sin(q * t) * 0.72;
    vertices.push([x, y, z]);
    edges.push([i, (i + 1) % steps]);
  }
  return { vertices, edges };
}

function buildCubeMatrix() {
  const vertices = [];
  const edges = [];
  const coords = [-0.95, 0, 0.95];
  for (const x of coords) {
    for (const y of coords) {
      for (const z of coords) {
        vertices.push([x, y, z]);
      }
    }
  }
  for (let i = 0; i < vertices.length; i++) {
    for (let j = i + 1; j < vertices.length; j++) {
      const d = Math.hypot(
        vertices[i][0] - vertices[j][0],
        vertices[i][1] - vertices[j][1],
        vertices[i][2] - vertices[j][2]
      );
      if (Math.abs(d - 0.95) < 0.05) edges.push([i, j]);
    }
  }
  return { vertices, edges };
}

const SHAPES = {
  icosahedron: buildIcosahedron(),
  torus: buildTorusKnot(),
  cubes: buildCubeMatrix(),
};

export function initHeroScene(canvas) {
  if (!canvas) return { setShape() {} };
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    const size = Math.min(canvas.clientWidth || 480, 520);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  let shape = SHAPES.icosahedron;
  let rotX = 0.4;
  let rotY = 0.6;
  let velX = 0.0025;
  let velY = 0.0055;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  const orbiters = Array.from({ length: 42 }, (_, i) => ({
    angle: (i / 42) * Math.PI * 2,
    radius: 1.7 + (i % 3) * 0.28,
    height: Math.sin(i * 1.7) * 0.85,
    speed: 0.003 + (i % 5) * 0.001,
    size: 1.4 + (i % 3) * 0.8,
  }));

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    rotY += dx * 0.008;
    rotX += dy * 0.008;
    velY = dx * 0.0012;
    velX = dy * 0.0012;
  });

  const endDrag = () => {
    dragging = false;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  function project([x, y, z], w, h) {
    const fov = Math.min(w, h) * 0.92;
    const dist = 4.4;
    const scale = fov / (dist + z);
    return { x: w / 2 + x * scale, y: h / 2 + y * scale, z, scale };
  }

  function frame() {
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    ctx.clearRect(0, 0, w, h);

    if (!dragging && !prefersReducedMotion) {
      rotX += velX;
      rotY += velY;
      velX *= 0.985;
      velY = velY * 0.985 + 0.00008;
    }

    const projected = shape.vertices.map((v) => project(rotatePoint(v, rotX, rotY), w, h));

    // Edges
    ctx.lineCap = 'round';
    for (const [a, b] of shape.edges) {
      const pa = projected[a];
      const pb = projected[b];
      const depth = (pa.z + pb.z) / 2;
      const alpha = Math.max(0.12, Math.min(0.9, 0.55 - depth * 0.22));
      const grad = ctx.createLinearGradient(pa.x, pa.y, pb.x, pb.y);
      grad.addColorStop(0, `rgba(56, 189, 248, ${alpha})`);
      grad.addColorStop(1, `rgba(167, 139, 250, ${alpha})`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(0.9, 2.1 - depth * 0.4);
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    }

    // Orbiting particles
    for (const orb of orbiters) {
      if (!prefersReducedMotion) orb.angle += orb.speed;
      const p3 = [
        Math.cos(orb.angle) * orb.radius,
        orb.height * Math.sin(orb.angle * 0.6),
        Math.sin(orb.angle) * orb.radius,
      ];
      const p = project(rotatePoint(p3, rotX * 0.5, rotY * 0.35), w, h);
      const alpha = Math.max(0.15, Math.min(0.85, 0.5 - p.z * 0.2));
      ctx.fillStyle = `rgba(167, 139, 250, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, orb.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Vertices (depth-sorted)
    const sorted = [...projected].sort((a, b) => b.z - a.z);
    for (const p of sorted) {
      const r = Math.max(2, 4.4 - p.z * 0.9);
      const alpha = Math.max(0.25, Math.min(1, 0.72 - p.z * 0.2));
      ctx.fillStyle = `rgba(224, 242, 254, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!prefersReducedMotion) requestAnimationFrame(frame);
  }

  frame();

  return {
    setShape(name) {
      if (SHAPES[name]) {
        shape = SHAPES[name];
        if (prefersReducedMotion) frame();
      }
    },
  };
}

export function initStarfield(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let stars = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const count = Math.min(90, Math.floor((canvas.width * canvas.height) / 18000));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.4 + 0.3,
      a: Math.random() * 0.5 + 0.15,
      vy: Math.random() * 0.18 + 0.04,
    }));
  }

  resize();
  window.addEventListener('resize', resize);

  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const s of stars) {
      if (!prefersReducedMotion) {
        s.y -= s.vy;
        if (s.y < -4) {
          s.y = canvas.height + 4;
          s.x = Math.random() * canvas.width;
        }
      }
      ctx.fillStyle = `rgba(186, 230, 253, ${s.a})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!prefersReducedMotion) requestAnimationFrame(tick);
  }

  tick();
}
