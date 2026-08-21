'use strict';

// ==========================================
// UTILIDADES MATEMÁTICAS
// ==========================================

const rand = (min, max) => Math.random() * (max - min) + min;
const randInt = (min, max) => Math.floor(rand(min, max + 1));
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
const formatMoney = n => '$' + Math.floor(n).toLocaleString('es-ES');

// ==========================================
// PARTÍCULAS (EXPLOSIONES, CHISPAS, ESTELAS)
// ==========================================

class Particle {
    constructor(x, y, color, opts = {}) {
        this.x = x;
        this.y = y;
        this.color = color;
        const speed = opts.speed ?? rand(1, 4.5);
        const angle = opts.angle ?? rand(0, Math.PI * 2);
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.size = opts.size ?? rand(1.5, 4);
        this.maxLife = opts.life ?? rand(20, 45);
        this.life = this.maxLife;
    }

    update(dt) {
        const drag = Math.pow(0.95, dt);
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.vx *= drag;
        this.vy *= drag;
        this.life -= dt;
    }

    get dead() { return this.life <= 0; }

    draw(ctx, camX, camY) {
        const alpha = clamp(this.life / this.maxLife, 0, 1);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x - camX, this.y - camY, this.size * alpha + 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}

// Explosión radial de partículas (target = array contenedor)
function burst(target, x, y, colors, count = 14, power = 4.5) {
    for (let i = 0; i < count; i++) {
        target.push(new Particle(x, y, colors[randInt(0, colors.length - 1)], { speed: rand(1, power) }));
    }
}

// ==========================================
// TEXTOS FLOTANTES (DAÑO, CRÉDITOS, CURACIÓN)
// ==========================================

class FloatingText {
    constructor(x, y, text, color, size = 14) {
        this.x = x;
        this.y = y;
        this.text = text;
        this.color = color;
        this.size = size;
        this.maxLife = 55;
        this.life = this.maxLife;
        this.vy = -0.9;
    }

    update(dt) {
        this.y += this.vy * dt;
        this.life -= dt;
    }

    get dead() { return this.life <= 0; }

    draw(ctx, camX, camY) {
        const alpha = clamp(this.life / this.maxLife * 1.6, 0, 1);
        ctx.globalAlpha = alpha;
        ctx.font = `bold ${this.size}px Consolas, monospace`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(0,0,0,0.8)';
        ctx.strokeText(this.text, this.x - camX, this.y - camY);
        ctx.fillStyle = this.color;
        ctx.fillText(this.text, this.x - camX, this.y - camY);
        ctx.globalAlpha = 1;
    }
}
