'use strict';

// ==========================================
// BALA: PROYECTIL CON ESTELA LUMINOSA
// ==========================================

class Bullet {
    constructor(x, y, angle, damage) {
        this.x = x;
        this.y = y;
        this.prevX = x;
        this.prevY = y;
        this.speed = 11.5;
        this.vx = Math.cos(angle) * this.speed;
        this.vy = Math.sin(angle) * this.speed;
        this.angle = angle;
        this.radius = 3.5;
        this.damage = damage;
    }

    update(dt) {
        this.prevX = this.x;
        this.prevY = this.y;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
    }

    get dead() {
        return this.x < -20 || this.x > WORLD.width + 20 || this.y < -20 || this.y > WORLD.height + 20;
    }

    draw(ctx, camX, camY) {
        const sx = this.x - camX;
        const sy = this.y - camY;

        // Estela: línea desde la posición previa
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(this.prevX - camX, this.prevY - camY);
        ctx.lineTo(sx, sy);
        ctx.stroke();

        // Cabeza luminosa
        ctx.save();
        ctx.shadowBlur = 10;
        ctx.shadowColor = COLORS.bullet;
        ctx.fillStyle = '#dffbff';
        ctx.beginPath();
        ctx.arc(sx, sy, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}
