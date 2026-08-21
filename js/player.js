'use strict';

// ==========================================
// JUGADOR: MOVIMIENTO, DASH, DISPARO Y REGEN
// ==========================================

class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = PLAYER_CFG.size;
        this.height = PLAYER_CFG.size;
        this.speed = PLAYER_CFG.speed;
        this.maxHp = PLAYER_CFG.maxHp;
        this.hp = this.maxHp;

        this.weapon = { name: STARTER_WEAPON.name, damage: STARTER_WEAPON.damage, fireRate: STARTER_WEAPON.fireRate };

        this.angle = 0;
        this.fireCooldown = 0;   // frames hasta el próximo disparo
        this.recoil = 0;         // retroceso visual del arma
        this.muzzle = 0;         // fogonazo en la boca del cañón

        this.lastHitTimer = 999; // frames desde el último daño recibido
        this.invuln = 0;         // frames de invulnerabilidad

        this.dashTimer = 0;
        this.dashCooldown = 0;
        this.dashVX = 0;
        this.dashVY = 0;
        this.ghosts = [];        // estelas del dash {x, y, angle, life}

        this.spriteW = 85;
        this.spriteH = 90;
    }

    get dashing() { return this.dashTimer > 0; }
    get center() { return { x: this.x + this.width / 2, y: this.y + this.height / 2 }; }

    update(dt, keys, mouse, camera, time) {
        // --- Movimiento con diagonal normalizada ---
        let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
        let dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
        const len = Math.hypot(dx, dy);
        if (len > 0) { dx /= len; dy /= len; }

        if (this.dashing) {
            this.x += this.dashVX * this.speed * PLAYER_CFG.dash.speedMul * dt;
            this.y += this.dashVY * this.speed * PLAYER_CFG.dash.speedMul * dt;
            this.ghosts.push({ x: this.x, y: this.y, angle: this.angle, life: 16, maxLife: 16 });
        } else if (len > 0) {
            this.x += dx * this.speed * dt;
            this.y += dy * this.speed * dt;
        }

        this.x = clamp(this.x, 0, WORLD.width - this.width);
        this.y = clamp(this.y, 0, WORLD.height - this.height);

        // --- Apuntado hacia el ratón (coordenadas de pantalla) ---
        const c = this.center;
        const screenCX = c.x - camera.x;
        const screenCY = c.y - camera.y;
        this.angle = Math.atan2(mouse.y - screenCY, mouse.x - screenCX);

        // --- Temporizadores ---
        if (this.fireCooldown > 0) this.fireCooldown -= dt;
        if (this.dashCooldown > 0) this.dashCooldown -= dt;
        if (this.dashTimer > 0) this.dashTimer -= dt;
        if (this.invuln > 0) this.invuln -= dt;
        this.recoil = Math.max(0, this.recoil - dt * 0.5);
        if (this.muzzle > 0) this.muzzle -= dt;

        for (let i = this.ghosts.length - 1; i >= 0; i--) {
            this.ghosts[i].life -= dt;
            if (this.ghosts[i].life <= 0) this.ghosts.splice(i, 1);
        }

        // --- Regeneración pasiva tras 3 s sin daño ---
        this.lastHitTimer += dt;
        if (this.lastHitTimer > PLAYER_CFG.regenDelay && this.hp < this.maxHp) {
            this.hp = Math.min(this.maxHp, this.hp + PLAYER_CFG.regenRate * dt);
        }
    }

    // Dash con dirección de entrada o hacia donde apunta
    attemptDash(inputDX, inputDY) {
        if (this.dashCooldown > 0 || this.dashing) return false;
        let dx = inputDX, dy = inputDY;
        if (!dx && !dy) { dx = Math.cos(this.angle); dy = Math.sin(this.angle); }
        const l = Math.hypot(dx, dy) || 1;
        this.dashVX = dx / l;
        this.dashVY = dy / l;
        this.dashTimer = PLAYER_CFG.dash.duration;
        this.dashCooldown = PLAYER_CFG.dash.cooldown;
        this.invuln = Math.max(this.invuln, PLAYER_CFG.dash.duration + 4);
        Sfx.dash();
        return true;
    }

    shoot(mouseX, mouseY, camera, bullets) {
        const c = this.center;
        const worldAngle = Math.atan2(
            mouseY - (c.y - camera.y),
            mouseX - (c.x - camera.x)
        );

        const tipX = c.x + Math.cos(worldAngle) * 26;
        const tipY = c.y + Math.sin(worldAngle) * 26;
        const damage = Math.round(this.weapon.damage * rand(0.92, 1.08));

        bullets.push(new Bullet(tipX, tipY, worldAngle, damage));
        this.fireCooldown = this.weapon.fireRate / (1000 / 60);
        this.recoil = 4;
        this.muzzle = 4;
        Sfx.shoot();
    }

    canFire() { return this.fireCooldown <= 0; }

    // Devuelve true si el impacto conecta (respeta invulnerabilidad y dash)
    takeDamage(amount, fromAngle) {
        if (this.invuln > 0 || this.dashing) return false;
        this.hp -= amount;
        this.lastHitTimer = 0;
        this.invuln = 36;

        // Retroceso al ser golpeado
        this.x = clamp(this.x + Math.cos(fromAngle) * 16, 0, WORLD.width - this.width);
        this.y = clamp(this.y + Math.sin(fromAngle) * 16, 0, WORLD.height - this.height);
        return true;
    }

    draw(ctx, camX, camY, time) {
        const c = this.center;
        const sx = c.x - camX;
        const sy = c.y - camY;

        // Estelas del dash
        for (const g of this.ghosts) {
            ctx.save();
            ctx.globalAlpha = (g.life / g.maxLife) * 0.35;
            ctx.translate(g.x - camX + this.width / 2, g.y - camY + this.height / 2);
            ctx.rotate(g.angle);
            ctx.strokeStyle = COLORS.bullet;
            ctx.lineWidth = 2;
            ctx.strokeRect(-this.width / 2, -this.height / 2, this.width, this.height);
            ctx.restore();
        }

        // Parpadeo durante invulnerabilidad
        if (this.invuln > 0 && !this.dashing && Math.floor(time / 4) % 2 === 0) {
            ctx.globalAlpha = 0.45;
        }

        ctx.save();
        ctx.translate(sx - Math.cos(this.angle) * this.recoil, sy - Math.sin(this.angle) * this.recoil);
        ctx.rotate(this.angle);

        if (playerImg.complete && playerImg.naturalWidth > 0) {
            ctx.drawImage(
                playerImg,
                0, 0, this.spriteW, this.spriteH,
                -this.width / 2, -this.height / 2, this.width, this.height
            );
        } else {
            // Nave de respaldo dibujada por código
            ctx.fillStyle = COLORS.bullet;
            ctx.beginPath();
            ctx.moveTo(this.width / 2, 0);
            ctx.lineTo(-this.width / 2, -this.height / 2);
            ctx.lineTo(-this.width / 4, 0);
            ctx.lineTo(-this.width / 2, this.height / 2);
            ctx.closePath();
            ctx.fill();
        }

        // Fogonazo al disparar
        if (this.muzzle > 0) {
            ctx.globalAlpha = clamp(this.muzzle / 4, 0, 1);
            ctx.fillStyle = '#fff7d6';
            ctx.shadowBlur = 14;
            ctx.shadowColor = COLORS.cash;
            ctx.beginPath();
            ctx.arc(this.width / 2 + 10, 0, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }

        ctx.restore();
        ctx.globalAlpha = 1;
    }
}
