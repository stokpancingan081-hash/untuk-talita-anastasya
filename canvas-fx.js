/**
 * ============================================================
 *  CANVAS FX ENGINE — Langit Bintang, Kelopak, Konfeti,
 *  Kembang Api Fisika & Lentera Harapan
 * ============================================================
 */
class BirthdayCanvasFX {
  constructor(skyCanvas, fxCanvas) {
    this.skyCanvas = skyCanvas;
    this.fxCanvas = fxCanvas;
    this.skyCtx = skyCanvas.getContext("2d");
    this.fxCtx = fxCanvas.getContext("2d");

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.stars = [];
    this.shootingStars = [];
    this.petals = [];
    this.particles = [];
    this.confetti = [];
    this.rockets = [];
    this.lanterns = [];

    this.palette = ["#f4d9b0", "#e8b4a0", "#f2c6ce", "#fff4e6", "#d98ca0", "#ffd59a"];

    this.resize();
    this.seedAmbient();

    window.addEventListener("resize", () => this.resize());
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    [this.skyCanvas, this.fxCanvas].forEach((c) => {
      c.width = Math.floor(this.width * this.dpr);
      c.height = Math.floor(this.height * this.dpr);
      c.style.width = `${this.width}px`;
      c.style.height = `${this.height}px`;
    });

    this.skyCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.fxCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  seedAmbient() {
    const starCount = Math.min(130, Math.floor((this.width * this.height) / 11000));
    this.stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      r: 0.6 + Math.random() * 1.6,
      alpha: 0.25 + Math.random() * 0.7,
      speed: 0.5 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2
    }));

    this.petals = Array.from({ length: 18 }, () => this.makePetal(true));
  }

  makePetal(randomY = false) {
    return {
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : -20,
      size: 4 + Math.random() * 6,
      vx: -0.25 + Math.random() * 0.5,
      vy: 0.35 + Math.random() * 0.55,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.025,
      sway: Math.random() * Math.PI * 2,
      color: Math.random() > 0.45 ? "rgba(242,198,206,0.34)" : "rgba(244,217,176,0.28)"
    };
  }

  spawnShootingStar() {
    const startX = Math.random() * this.width * 0.8;
    const startY = Math.random() * this.height * 0.4;
    this.shootingStars.push({
      x: startX,
      y: startY,
      vx: 7 + Math.random() * 5,
      vy: 3.2 + Math.random() * 2.4,
      life: 1,
      len: 90 + Math.random() * 60
    });
  }

  // Celebratory metallic confetti burst
  burstConfetti(originX = this.width / 2, originY = this.height * 0.34, count = 90) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 9.5;
      this.confetti.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4.2,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.22,
        tilt: Math.random() * Math.PI,
        vtilt: 0.06 + Math.random() * 0.12,
        color: this.palette[i % this.palette.length],
        life: 1,
        decay: 0.0045 + Math.random() * 0.004
      });
    }
  }

  // Launch firework rocket toward target point
  launchFirework(targetX, targetY) {
    const tx = targetX ?? (this.width * (0.16 + Math.random() * 0.68));
    const ty = targetY ?? (this.height * (0.14 + Math.random() * 0.38));
    this.rockets.push({
      x: tx + (Math.random() - 0.5) * 90,
      y: this.height + 12,
      tx,
      ty,
      vx: 0,
      vy: 0,
      color: this.palette[Math.floor(Math.random() * this.palette.length)],
      trail: []
    });
  }

  explode(x, y, color) {
    const count = 48 + Math.floor(Math.random() * 28);
    const secondColor = this.palette[Math.floor(Math.random() * this.palette.length)];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
      const speed = 1.8 + Math.random() * 4.8;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 1.5 + Math.random() * 2.2,
        color: i % 3 === 0 ? secondColor : color,
        life: 1,
        decay: 0.011 + Math.random() * 0.011,
        gravity: 0.048
      });
    }
  }

  // Grand multi-burst fireworks show
  fireworkShow(rounds = 6) {
    for (let i = 0; i < rounds; i++) {
      setTimeout(() => {
        this.launchFirework();
      }, i * 380);
    }
  }

  // Release a glowing floating sky lantern with short label
  releaseLantern(text = "") {
    this.lanterns.push({
      x: this.width * (0.28 + Math.random() * 0.44),
      y: this.height * 0.86,
      vx: (Math.random() - 0.5) * 0.5,
      vy: -(1.15 + Math.random() * 0.55),
      sway: Math.random() * Math.PI * 2,
      scale: 0.9 + Math.random() * 0.25,
      label: text.slice(0, 26),
      life: 1
    });
  }

  // Subtle mouse sparkle
  sprinkle(x, y) {
    for (let i = 0; i < 2; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 0.9,
        vy: -0.5 - Math.random() * 0.9,
        r: 0.9 + Math.random() * 1.4,
        color: Math.random() > 0.5 ? "#f4d9b0" : "#f2c6ce",
        life: 0.9,
        decay: 0.025,
        gravity: 0.01
      });
    }
  }

  loop(now) {
    const dt = Math.min((now - this.lastTime) / 16.67, 2.2);
    this.lastTime = now;

    this.drawSky(now, dt);
    this.drawFX(dt);

    requestAnimationFrame((t) => this.loop(t));
  }

  drawSky(now, dt) {
    const ctx = this.skyCtx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Twinkling stars
    for (const s of this.stars) {
      const twinkle = 0.5 + 0.5 * Math.sin(now * 0.0014 * s.speed + s.phase);
      ctx.globalAlpha = s.alpha * (0.45 + 0.55 * twinkle);
      ctx.fillStyle = "#fff5e9";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Occasional shooting stars
    if (Math.random() < 0.0032 && this.shootingStars.length < 2) {
      this.spawnShootingStar();
    }
    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const st = this.shootingStars[i];
      st.x += st.vx * dt;
      st.y += st.vy * dt;
      st.life -= 0.02 * dt;
      if (st.life <= 0) {
        this.shootingStars.splice(i, 1);
        continue;
      }
      const grad = ctx.createLinearGradient(st.x, st.y, st.x - st.len, st.y - st.len * 0.45);
      grad.addColorStop(0, `rgba(255, 240, 215, ${st.life})`);
      grad.addColorStop(1, "rgba(255, 240, 215, 0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(st.x - st.len, st.y - st.len * 0.45);
      ctx.stroke();
    }

    // Gentle floating petals
    for (let i = 0; i < this.petals.length; i++) {
      const p = this.petals[i];
      p.sway += 0.015 * dt;
      p.x += (p.vx + Math.sin(p.sway) * 0.35) * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      if (p.y > this.height + 24) {
        this.petals[i] = this.makePetal(false);
        continue;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawFX(dt) {
    const ctx = this.fxCtx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Firework rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      const dx = r.tx - r.x;
      const dy = r.ty - r.y;
      const dist = Math.hypot(dx, dy);
      const step = Math.min(dist, 11.5 * dt);

      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 9) r.trail.shift();

      if (dist < 14) {
        this.explode(r.x, r.y, r.color);
        this.rockets.splice(i, 1);
        continue;
      }

      r.x += (dx / dist) * step;
      r.y += (dy / dist) * step;

      for (let t = 0; t < r.trail.length; t++) {
        const pt = r.trail[t];
        ctx.globalAlpha = (t / r.trail.length) * 0.7;
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Firework & sparkle particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.vx *= 0.985;
      p.life -= p.decay * dt;

      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Confetti ribbons
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 0.16 * dt;
      c.vx *= 0.985;
      c.rot += c.vrot * dt;
      c.tilt += c.vtilt * dt;
      c.life -= c.decay * dt;

      if (c.life <= 0 || c.y > this.height + 30) {
        this.confetti.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.scale(1, Math.cos(c.tilt));
      ctx.globalAlpha = Math.min(1, c.life * 1.4);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }

    // Floating wish lanterns
    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const l = this.lanterns[i];
      l.sway += 0.025 * dt;
      l.x += (l.vx + Math.sin(l.sway) * 0.45) * dt;
      l.y += l.vy * dt;

      if (l.y < -120) {
        this.lanterns.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.scale(l.scale, l.scale);

      // Soft warm glow halo
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 48);
      glow.addColorStop(0, "rgba(255, 226, 168, 0.7)");
      glow.addColorStop(0.5, "rgba(240, 164, 118, 0.2)");
      glow.addColorStop(1, "rgba(240, 164, 118, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.fill();

      // Lantern body
      const bodyGrad = ctx.createLinearGradient(0, -18, 0, 18);
      bodyGrad.addColorStop(0, "#fff2cf");
      bodyGrad.addColorStop(1, "#e8986b");
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.roundRect(-14, -18, 28, 34, 8);
      ctx.fill();

      // Flame base rim
      ctx.fillStyle = "#5c2732";
      ctx.fillRect(-7, 14, 14, 3);

      // Wish label underneath
      if (l.label) {
        ctx.font = "11px 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(250, 240, 225, 0.9)";
        ctx.fillText(l.label, 0, 34);
      }

      ctx.restore();
    }

    ctx.globalAlpha = 1;
  }
}

window.BirthdayCanvasFX = BirthdayCanvasFX;
