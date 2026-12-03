// Pooled particle bursts: one pre-allocated array, never allocated in the loop, so fusion
// celebrations never trigger a garbage-collection stutter.
const MAX_PARTICLES = 240;

export class Particles {
  constructor() {
    this.pool = [];
    for (let i = 0; i < MAX_PARTICLES; i += 1) {
      this.pool.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 4, color: '#ffffff', gravity: 0 });
    }
  }

  burst(x, y, colors, count, speed) {
    let spawned = 0;
    for (let i = 0; i < this.pool.length && spawned < count; i += 1) {
      const p = this.pool[i];
      if (p.active) continue;
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v - 60;
      p.maxLife = 0.6 + Math.random() * 0.6;
      p.life = p.maxLife;
      p.size = 3 + Math.random() * 6;
      p.color = colors[Math.floor(Math.random() * colors.length)];
      p.gravity = 260;
      spawned += 1;
    }
  }

  update(dt) {
    for (const p of this.pool) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  draw(ctx) {
    for (const p of this.pool) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
