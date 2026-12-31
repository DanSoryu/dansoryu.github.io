(() => {
  "use strict";
  const canvas = document.getElementById("firework-canvas");
  const toggle = document.getElementById("firework-toggle");
  const label = document.getElementById("firework-label");
  const ctx = canvas.getContext("2d");
  if (!ctx) { toggle.hidden = true; return; }

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let enabled = !motion.matches;
  try {
    const saved = localStorage.getItem("fuegos-activos");
    if (saved !== null) enabled = saved === "true" && !motion.matches;
  } catch {}
  let width = 0, height = 0, frame = 0, previous = 0, nextLaunch = 0;
  let rockets = [], sparks = [];
  const colors = ["#ffd18a", "#ff9dc4", "#c7a5ff", "#91d9ff", "#f6e7b0", "#9ce5cb"];
  const random = (a, b) => a + Math.random() * (b - a);
  const pick = list => list[Math.floor(Math.random() * list.length)];

  function resize() {
    width = innerWidth;
    height = innerHeight;
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    rockets = [];
    sparks = [];
  }
  function launch() {
    const x = random(width * .08, width * .92);
    const targetY = random(height * .12, height * .48);
    rockets.push({x: x + random(-35, 35), y: height * .86, targetX: x,
      targetY, speed: random(310, 440), color: pick(colors), trail: []});
  }
  function burst(rocket) {
    const base = rocket.color;
    const second = pick(colors);
    const ring = Math.random() < .3;
    const count = width < 600 ? 62 : 90;
    const strength = Math.min(1, Math.max(.65, width / 800));
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + random(-.045, .045);
      const speed = random(ring ? 95 : 55, ring ? 110 : 155) * strength;
      sparks.push({x: rocket.x, y: rocket.y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: random(1.3, 2.35), age: 0, color: Math.random() < .78 ? base : second,
        size: random(1, 2.1), flicker: Math.random() * 10});
    }
  }
  function streak(x1, y1, x2, y2, color, alpha, lineWidth) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  function draw(timestamp) {
    if (!enabled || document.hidden) { frame = 0; previous = 0; return; }
    const dt = previous ? Math.min(.035, (timestamp - previous) / 1000) : 0;
    previous = timestamp;
    nextLaunch -= dt;
    if (nextLaunch <= 0) {
      if (rockets.length < 4 && sparks.length < 400) launch();
      nextLaunch = random(.9, 1.5);
    }
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    rockets = rockets.filter(r => {
      r.trail.push([r.x, r.y]);
      if (r.trail.length > 12) r.trail.shift();
      r.y -= r.speed * dt;
      r.x += (r.targetX - r.x) * Math.min(1, dt * 1.5);
      for (let i = 1; i < r.trail.length; i++) {
        const a = r.trail[i-1], b = r.trail[i];
        streak(a[0], a[1], b[0], b[1], r.color, .65 * i / r.trail.length, 2);
      }
      streak(r.x, r.y, r.x, r.y - 2, "#fff1c9", .95, 3);
      if (r.y <= r.targetY) { burst(r); return false; }
      return true;
    });
    sparks = sparks.filter(p => {
      p.age += dt;
      if (p.age >= p.life) return false;
      const ox = p.x, oy = p.y;
      const drag = Math.exp(-.75 * dt);
      p.vx *= drag;
      p.vy = p.vy * drag + 38 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const fade = Math.pow(1 - p.age / p.life, 1.15);
      const twinkle = .72 + .28 * Math.sin(p.age * 25 + p.flicker);
      const tx = ox - p.vx * .17, ty = oy - p.vy * .17;
      streak(tx, ty, p.x, p.y, p.color, .15 * fade, p.size * 3.5);
      streak(tx, ty, p.x, p.y, p.color, .9 * fade * twinkle, p.size);
      return true;
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    frame = requestAnimationFrame(draw);
  }
  function sync() {
    toggle.setAttribute("aria-pressed", String(!enabled));
    toggle.setAttribute("aria-label", enabled ? "Pausar fuegos artificiales" : "Activar fuegos artificiales");
    label.textContent = enabled ? "Pausar fuegos" : "Activar fuegos";
    if (enabled && !document.hidden) {
      if (!frame) { previous = 0; frame = requestAnimationFrame(draw); }
    } else {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      ctx.clearRect(0, 0, width, height);
    }
  }
  toggle.addEventListener("click", () => {
    enabled = !enabled;
    try { localStorage.setItem("fuegos-activos", String(enabled)); } catch {}
    sync();
  });
  motion.addEventListener("change", () => { enabled = !motion.matches; sync(); });
  document.addEventListener("visibilitychange", sync);
  addEventListener("resize", resize);
  resize();
  if (enabled && !document.hidden) {
    burst({x: width * .82, y: height * .19, color: "#ffd18a"});
    burst({x: width * .09, y: height * .38, color: "#ff9dc4"});
  }
  sync();
})();
