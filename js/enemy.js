'use strict';

// ==========================================
// ENEMIGO: 3 TIPOS CON ROLES DISTINTOS
// grunt (equilibrado) · runner (rápido) · tank (blindado)
// ==========================================

class Enemy {
    constructor(x, y, mapLevel, typeKey = 'grunt') {
        const type = ENEMY_TYPES[typeKey];
        this.type = type;
        this.typeKey = typeKey;
        this.x = x;
        this.y = y;
        this.width = type.size;
        this.height = type.size;

        // Escalado por distrito: más vida, velocidad y recompensa
        this.maxHealth = Math.round((60 + mapLevel * 22) * type.hpMul);
        this.health = this.maxHealth;
        this.baseSpeed = rand(1.1, 1.9) * type.speedMul * (1 + mapLevel * 0.03);
        this.attackPower = (6 + mapLevel * 1.5) * type.dmgMul;

        // Fotograma aleatorio del spritesheet (4 columnas × 3 filas)
        this.col = randInt(0, 3);
        this.row = randInt(0, 2);
        this.spriteW = 80;
        this.spriteH = 80;

        this.flash = 0;                       // destello blanco al recibir daño
        this.wobblePhase = rand(0, Math.PI * 2);
        this.knockX = 0;                      // retroceso por impacto
        this.knockY = 0;
    }

    update(dt, playerX, playerY, time) {
        const c = { x: this.x + this.width / 2, y: this.y + this.height / 2 };
        const baseAngle = Math.atan2(playerY - c.y, playerX - c.x);

        // Los velocitarios zigzaguean para ser harder de acertar
        const wobble = this.typeKey === 'runner' ? Math.sin(time * 0.08 + this.wobblePhase) * 0.35 : 0;
        const angle = baseAngle + wobble;

        this.x += (Math.cos(angle) * this.baseSpeed + this.knockX) * dt;
        this.y += (Math.sin(angle) * this.baseSpeed + this.knockY) * dt;

        const drag = Math.pow(0.85, dt);
        this.knockX *= drag;
        this.knockY *= drag;

        if (this.flash > 0) this.flash -= dt;

        this.x = clamp(this.x, 0, WORLD.width - this.width);
        this.y = clamp(this.y, 0, WORLD.height - this.height);
    }

    onHit(damage, hitAngle) {
        this.health -= damage;
        this.flash = 6;
        this.knockX += Math.cos(hitAngle) * 2.4;
        this.knockY += Math.sin(hitAngle) * 2.4;
    }

    get dead() { return this.health <= 0; }

    draw(ctx, camX, camY) {
        const sx = this.x - camX;
        const sy = this.y - camY;

        // Descartar lo que queda fuera de la vista
        if (sx < -100 || sx > VIEW.width + 100 || sy < -100 || sy > VIEW.height + 100) return;

        // Barra de vida (solo si está dañado)
        if (this.health < this.maxHealth) {
            const pct = clamp(this.health / this.maxHealth, 0, 1);
            ctx.fillStyle = 'rgba(40, 8, 16, 0.9)';
            ctx.fillRect(sx, sy - 10, this.width, 5);
            ctx.fillStyle = pct > 0.4 ? COLORS.heal : COLORS.danger;
            ctx.fillRect(sx, sy - 10, this.width * pct, 5);
        }

        if (enemiesImg.complete && enemiesImg.naturalWidth > 0) {
            ctx.drawImage(
                enemiesImg,
                this.col * this.spriteW, this.row * this.spriteH, this.spriteW, this.spriteH,
                sx, sy, this.width, this.height
            );
            if (this.flash > 0) {
                ctx.globalAlpha = clamp(this.flash / 6, 0, 1) * 0.7;
                ctx.fillStyle = '#fff';
                ctx.fillRect(sx, sy, this.width, this.height);
                ctx.globalAlpha = 1;
            }
        } else {
            // Cuadrado de respaldo con borde luminoso
            ctx.save();
            ctx.shadowBlur = 10;
            ctx.shadowColor = this.type.color;
            ctx.fillStyle = this.type.color;
            ctx.fillRect(sx, sy, this.width, this.height);
            ctx.restore();
            if (this.flash > 0) {
                ctx.fillStyle = '#fff';
                ctx.fillRect(sx, sy, this.width, this.height);
            }
        }
    }
}
