'use strict';

// ==========================================
// NÚCLEO: ESTADOS, BUCLE PRINCIPAL Y COLISIONES
// ==========================================

(function () {
    const canvas = document.getElementById('gameCanvas');
    canvas.width = VIEW.width;
    canvas.height = VIEW.height;
    const ctx = canvas.getContext('2d');

    // ---------- Estado global de la partida ----------
    const state = {
        mode: 'start',   // start | playing | paused | gameover
        time: 0,
        score: 0,
        kills: 0,
        cash: 0,
        currentMap: 1,
        comboCount: 0,
        comboTimer: 0,
        equippedId: 0
    };

    const cam = { x: 0, y: 0, shakeMag: 0 };
    const keys = {};
    const mouse = { x: VIEW.width / 2, y: VIEW.height / 2 };
    let firing = false;

    let player = new Player(WORLD.width / 2, WORLD.height / 2);
    let bullets = [];
    let enemies = [];
    let orbs = [];
    let particles = [];   // declarado en utils.js como global de escritura
    let floaters = [];
    let spawnTimer = 0;
    let spawnInterval = SPAWN_CFG.baseInterval;

    let bestScore = 0;
    let bestKills = 0;
    try {
        bestScore = +(localStorage.getItem(STORAGE_KEYS.bestScore) || 0);
        bestKills = +(localStorage.getItem(STORAGE_KEYS.bestKills) || 0);
    } catch (e) { /* sin almacenamiento */ }

    let lastShopCash = -1;

    // ---------- Ciclo de vida de la partida ----------
    function resetRun() {
        player = new Player(WORLD.width / 2, WORLD.height / 2);
        bullets = [];
        enemies = [];
        orbs = [];
        particles = [];
        floaters = [];

        state.score = 0;
        state.kills = 0;
        state.cash = 0;
        state.currentMap = 1;
        state.comboCount = 0;
        state.comboTimer = 0;
        state.equippedId = 0;

        spawnTimer = 0;
        spawnInterval = SPAWN_CFG.baseInterval;
        firing = false;

        WEAPONS.forEach(w => { w.purchased = false; });

        UI.resetHudCache();
        UI.setMap(1, MAPS[0].name);
        UI.setProgress(0);
        UI.setWeapon(player.weapon);
        UI.refreshShopStates(state.cash, state.equippedId);
    }

    function startRun() {
        Sfx.unlock();
        Sfx.click();
        resetRun();
        state.mode = 'playing';
        UI.screen(null);
    }

    function togglePause() {
        if (state.mode === 'playing') {
            state.mode = 'paused';
            firing = false;
            Object.keys(keys).forEach(k => { keys[k] = false; });
            UI.screen('screen-pause');
        } else if (state.mode === 'paused') {
            state.mode = 'playing';
            UI.screen(null);
        }
    }

    function doGameOver() {
        state.mode = 'gameover';
        firing = false;
        Sfx.gameover();

        const newRecord = state.score > bestScore && state.score > 0;
        if (state.score > bestScore) bestScore = state.score;
        if (state.kills > bestKills) bestKills = state.kills;
        try {
            localStorage.setItem(STORAGE_KEYS.bestScore, String(bestScore));
            localStorage.setItem(STORAGE_KEYS.bestKills, String(bestKills));
        } catch (e) { /* sin almacenamiento */ }

        UI.setStartBest(bestScore, bestKills);
        UI.gameOverStats({
            score: state.score,
            kills: state.kills,
            map: state.currentMap,
            best: bestScore,
            newRecord
        });
        UI.screen('screen-gameover');
    }

    // ---------- Compra de armas ----------
    function buyWeapon(w) {
        if (w.purchased || state.cash < w.price) return;
        state.cash -= w.price;
        WEAPONS.forEach(other => { other.purchased = false; });
        w.purchased = true;
        state.equippedId = w.id;

        player.weapon = { name: w.name, damage: w.damage, fireRate: w.fireRate };

        Sfx.buy();
        floaters.push(new FloatingText(player.x + 21, player.y - 14, `-${formatMoney(w.price).slice(1)} créditos`, COLORS.cash, 13));
        burst(particles, player.x + 21, player.y + 21, [COLORS.cash, '#fff'], 10, 3);

        UI.setWeapon(player.weapon);
        UI.refreshShopStates(state.cash, state.equippedId);
    }

    // ---------- Generación de enemigos ----------
    function pickEnemyType() {
        const roll = Math.random();
        if (state.currentMap >= 3 && roll < 0.15) return 'tank';
        if (state.currentMap >= 2 && roll < 0.42) return 'runner';
        return 'grunt';
    }

    function spawnEnemy() {
        if (enemies.length >= SPAWN_CFG.maxEnemies) return;

        // Aparecen lejos del jugador para no ser injustos
        for (let attempt = 0; attempt < 8; attempt++) {
            const ex = rand(30, WORLD.width - 30);
            const ey = rand(30, WORLD.height - 30);
            if (dist(ex, ey, player.x, player.y) > 320) {
                enemies.push(new Enemy(ex, ey, state.currentMap, pickEnemyType()));
                return;
            }
        }
    }

    function updateSpawning(dt) {
        spawnTimer += dt;
        if (spawnTimer < spawnInterval) return;
        spawnTimer = 0;

        let count = 1;
        if (state.currentMap >= 4 && Math.random() < 0.5) count++;
        if (state.currentMap >= 7 && Math.random() < 0.35) count++;
        for (let i = 0; i < count; i++) spawnEnemy();
    }

    // ---------- Recompensas y progresión ----------
    function comboMultiplier() {
        return Math.min(COMBO_CFG.multMax, 1 + state.comboCount * COMBO_CFG.multStep);
    }

    function registerKill(e) {
        state.kills++;
        state.comboCount++;
        state.comboTimer = COMBO_CFG.windowFrames;
        const mult = comboMultiplier();

        const cashGain = Math.max(1, Math.round((4 + state.currentMap * 2) * e.type.cashMul * mult));
        state.cash += cashGain;
        state.score += e.type.score * state.currentMap;

        const cx = e.x + e.width / 2;
        const cy = e.y + e.height / 2;
        floaters.push(new FloatingText(cx, cy - 12, `+${cashGain} créditos`, COLORS.cash, 13));

        burst(particles, cx, cy, [e.type.color, '#ffffff', MAPS[state.currentMap - 1].accent], e.typeKey === 'tank' ? 26 : 14, e.typeKey === 'tank' ? 6 : 4.5);
        if (e.typeKey === 'tank') addShake(5);
        Sfx.explode();

        if (Math.random() < SPAWN_CFG.orbChance) {
            orbs.push({ x: cx, y: cy, heal: SPAWN_CFG.orbHeal, phase: rand(0, Math.PI * 2) });
        }

        checkMapAdvance();
    }

    function checkMapAdvance() {
        const next = MAPS[state.currentMap];
        if (!next || state.kills < next.targetKills) return;

        state.currentMap++;
        spawnInterval = Math.max(SPAWN_CFG.minInterval, SPAWN_CFG.baseInterval - state.currentMap * 5);

        UI.showBanner(`DISTRITO ${state.currentMap}`, MAPS[state.currentMap - 1].name);
        UI.setMap(state.currentMap, MAPS[state.currentMap - 1].name);
        Sfx.levelup();
        burst(particles, player.x + 21, player.y + 21, [MAPS[state.currentMap - 1].accent, '#fff'], 24, 5);
    }

    function addShake(mag) {
        cam.shakeMag = Math.min(14, cam.shakeMag + mag);
    }

    function breakCombo() {
        state.comboCount = 0;
        state.comboTimer = 0;
    }

    // ---------- Daño al jugador ----------
    function handleContact(e) {
        const overlap =
            e.x < player.x + player.width - 4 &&
            e.x + e.width > player.x + 4 &&
            e.y < player.y + player.height - 4 &&
            e.y + e.height > player.y + 4;
        if (!overlap) return;

        const fromAngle = Math.atan2(player.y - e.y, player.x - e.x);
        if (player.takeDamage(e.attackPower, fromAngle)) {
            addShake(7);
            Sfx.hurt();
            breakCombo();
            UI.hurtFlash();
            floaters.push(new FloatingText(player.x + 21, player.y - 8, `-${Math.round(e.attackPower)}`, COLORS.danger, 15));

            // El enemigo rebota hacia atrás tras golpear
            e.knockX -= Math.cos(fromAngle) * 3;
            e.knockY -= Math.sin(fromAngle) * 3;

            if (player.hp <= 0) doGameOver();
        }
    }

    // ---------- Actualización por fotograma ----------
    function update(dt) {
        state.time += dt;

        player.update(dt, keys, mouse, cam, state.time);

        if (firing && player.canFire()) player.shoot(mouse.x, mouse.y, cam, bullets);

        updateSpawning(dt);

        // Balas
        for (let i = bullets.length - 1; i >= 0; i--) {
            bullets[i].update(dt);
            if (bullets[i].dead) bullets.splice(i, 1);
        }

        // Enemigos con separación básica entre ellos
        for (const e of enemies) e.update(dt, player.x, player.y, state.time);
        for (let i = 0; i < enemies.length; i++) {
            for (let j = i + 1; j < enemies.length; j++) {
                const a = enemies[i];
                const b = enemies[j];
                const dx = (b.x + b.width / 2) - (a.x + a.width / 2);
                const dy = (b.y + b.height / 2) - (a.y + a.height / 2);
                const d = Math.hypot(dx, dy);
                const minD = (a.width + b.width) / 2;
                if (d > 0 && d < minD) {
                    const push = (minD - d) / d * 0.5;
                    a.x -= dx * push; a.y -= dy * push;
                    b.x += dx * push; b.y += dy * push;
                }
            }
        }

        // Impactos de balas
        for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            for (let j = enemies.length - 1; j >= 0; j--) {
                const e = enemies[j];
                if (b.x > e.x && b.x < e.x + e.width && b.y > e.y && b.y < e.y + e.height) {
                    e.onHit(b.damage, b.angle);
                    bullets.splice(i, 1);
                    Sfx.hit();
                    floaters.push(new FloatingText(b.x, b.y - 6, `${b.damage}`, '#ffffff', 11));

                    if (e.dead) {
                        enemies.splice(j, 1);
                        registerKill(e);
                    }
                    break;
                }
            }
        }

        // Contacto enemigo-jugador
        for (const e of enemies) {
            handleContact(e);
            if (state.mode !== 'playing') return;
        }

        // Orbes de vida con imán suave
        for (let i = orbs.length - 1; i >= 0; i--) {
            const orb = orbs[i];
            const c = player.center;
            const d = dist(orb.x, orb.y, c.x, c.y);
            if (d < 90) {
                orb.x += (c.x - orb.x) / d * 3 * dt;
                orb.y += (c.y - orb.y) / d * 3 * dt;
            }
            if (d < 26) {
                player.hp = Math.min(player.maxHp, player.hp + orb.heal);
                Sfx.orb();
                floaters.push(new FloatingText(orb.x, orb.y - 10, `+${orb.heal} HP`, COLORS.heal, 13));
                burst(particles, orb.x, orb.y, [COLORS.heal, '#fff'], 8, 3);
                orbs.splice(i, 1);
            }
        }

        // Combo: se enfría con el tiempo
        if (state.comboTimer > 0) {
            state.comboTimer -= dt;
            if (state.comboTimer <= 0) breakCombo();
        }

        // Efectos
        for (let i = particles.length - 1; i >= 0; i--) {
            particles[i].update(dt);
            if (particles[i].dead) particles.splice(i, 1);
        }
        for (let i = floaters.length - 1; i >= 0; i--) {
            floaters[i].update(dt);
            if (floaters[i].dead) floaters.splice(i, 1);
        }

        // Cámara suavizada con límites del mundo
        const targetX = clamp(player.x + player.width / 2 - VIEW.width / 2, 0, WORLD.width - VIEW.width);
        const targetY = clamp(player.y + player.height / 2 - VIEW.height / 2, 0, WORLD.height - VIEW.height);
        const smooth = Math.min(1, 0.14 * dt);
        cam.x += (targetX - cam.x) * smooth;
        cam.y += (targetY - cam.y) * smooth;

        cam.shakeMag *= Math.pow(0.88, dt);

        // HUD
        UI.updateStats(state.score, state.cash, state.kills);
        UI.setHp(player.hp, player.maxHp);
        UI.setProgress(state.kills);
        UI.showCombo(comboMultiplier(), state.comboTimer > 0);

        // La tienda solo se refresca cuando cambian los créditos
        if (state.cash !== lastShopCash) {
            lastShopCash = state.cash;
            UI.refreshShopStates(state.cash, state.equippedId);
        }
    }

    // ---------- Renderizado ----------
    function drawGrid(mapData) {
        ctx.fillStyle = mapData.bg;
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);

        ctx.strokeStyle = mapData.grid;
        ctx.lineWidth = 1;
        const gridSize = 64;
        const startX = cam.x - (cam.x % gridSize);
        const startY = cam.y - (cam.y % gridSize);

        ctx.beginPath();
        for (let x = startX; x < startX + VIEW.width + gridSize; x += gridSize) {
            ctx.moveTo(x - cam.x, 0);
            ctx.lineTo(x - cam.x, VIEW.height);
        }
        for (let y = startY; y < startY + VIEW.height + gridSize; y += gridSize) {
            ctx.moveTo(0, y - cam.y);
            ctx.lineTo(VIEW.width, y - cam.y);
        }
        ctx.stroke();

        // Borde luminoso del mundo
        ctx.strokeStyle = mapData.accent;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 3;
        ctx.strokeRect(-cam.x, -cam.y, WORLD.width, WORLD.height);
        ctx.globalAlpha = 1;
    }

    function drawOrbs(time) {
        for (const orb of orbs) {
            const pulse = 1 + Math.sin(time * 0.1 + orb.phase) * 0.18;
            const sx = orb.x - cam.x;
            const sy = orb.y - cam.y;
            ctx.save();
            ctx.shadowBlur = 14;
            ctx.shadowColor = COLORS.heal;
            ctx.fillStyle = COLORS.heal;
            ctx.beginPath();
            ctx.arc(sx, sy, 8 * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#eafff4';
            ctx.beginPath();
            ctx.arc(sx, sy, 3 * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function drawCrosshair(time) {
        const r = 11 + (firing ? 3 : 0);
        ctx.save();
        ctx.translate(mouse.x, mouse.y);
        ctx.rotate(time * 0.03);
        ctx.strokeStyle = COLORS.bullet;
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.9;
        for (let i = 0; i < 4; i++) {
            ctx.rotate(Math.PI / 2);
            ctx.beginPath();
            ctx.moveTo(r - 4, 0);
            ctx.lineTo(r + 4, 0);
            ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.globalAlpha = 0.35;
        ctx.stroke();
        ctx.fillStyle = COLORS.bullet;
        ctx.globalAlpha = 1;
        ctx.fillRect(-1.5, -1.5, 3, 3);
        ctx.restore();
    }

    function render() {
        const mapData = MAPS[state.currentMap - 1];
        const shakeX = cam.shakeMag > 0.3 ? rand(-cam.shakeMag, cam.shakeMag) : 0;
        const shakeY = cam.shakeMag > 0.3 ? rand(-cam.shakeMag, cam.shakeMag) : 0;

        ctx.save();
        ctx.translate(shakeX, shakeY);

        drawGrid(mapData);
        drawOrbs(state.time);

        for (const b of bullets) b.draw(ctx, cam.x, cam.y);
        for (const e of enemies) e.draw(ctx, cam.x, cam.y);
        if (state.mode !== 'start') player.draw(ctx, cam.x, cam.y, state.time);

        for (const p of particles) p.draw(ctx, cam.x, cam.y);
        for (const f of floaters) f.draw(ctx, cam.x, cam.y);

        ctx.restore();

        if (state.mode === 'playing' || state.mode === 'paused') drawCrosshair(state.time);
        UI.drawMinimap(player, enemies, orbs, cam);
    }

    // ---------- Bucle principal sincronizado al monitor ----------
    let lastTime = performance.now();

    function loop(now) {
        requestAnimationFrame(loop);
        let dt = (now - lastTime) / (1000 / 60);
        lastTime = now;
        if (dt <= 0) return;
        if (dt > 3) dt = 3;

        if (state.mode === 'playing') {
            update(dt);
        } else if (state.mode === 'gameover') {
            // Las partículas terminan de disiparse tras la derrota
            state.time += dt;
            for (let i = particles.length - 1; i >= 0; i--) {
                particles[i].update(dt);
                if (particles[i].dead) particles.splice(i, 1);
            }
            for (let i = floaters.length - 1; i >= 0; i--) {
                floaters[i].update(dt);
                if (floaters[i].dead) floaters.splice(i, 1);
            }
        }

        render();
    }

    // ---------- Entradas ----------
    const MOVE_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];

    window.addEventListener('keydown', e => {
        const k = e.key.toLowerCase();
        if (MOVE_KEYS.includes(k)) {
            keys[k] = true;
            e.preventDefault();
        }
        if (state.mode !== 'playing') {
            if (k === 'p' || k === 'escape') togglePause();
            return;
        }
        if (k === ' ' || k === 'shift') {
            e.preventDefault();
            player.attemptDash(
                (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0),
                (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0)
            );
        }
        if (k === 'p' || k === 'escape') togglePause();
        if (k === 'm') { Sfx.toggle(); UI.syncMute(); }
    });

    window.addEventListener('keyup', e => {
        const k = e.key.toLowerCase();
        if (MOVE_KEYS.includes(k)) keys[k] = false;
    });

    canvas.addEventListener('mousemove', e => {
        const rect = canvas.getBoundingClientRect();
        mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
        mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
    });

    canvas.addEventListener('mousedown', e => {
        if (e.button === 0 && state.mode === 'playing') {
            firing = true;
            if (player.canFire()) player.shoot(mouse.x, mouse.y, cam, bullets);
        }
    });

    window.addEventListener('mouseup', () => { firing = false; });
    canvas.addEventListener('contextmenu', e => e.preventDefault());

    window.addEventListener('blur', () => {
        firing = false;
        if (state.mode === 'playing') togglePause();
    });

    // ---------- Botones de interfaz ----------
    document.getElementById('btn-start').addEventListener('click', startRun);
    document.getElementById('btn-restart').addEventListener('click', startRun);
    document.getElementById('btn-restart-pause').addEventListener('click', startRun);
    document.getElementById('btn-resume').addEventListener('click', togglePause);
    document.getElementById('btn-mute').addEventListener('click', () => {
        Sfx.unlock();
        Sfx.toggle();
        UI.syncMute();
    });

    // ---------- Arranque ----------
    UI.init();
    UI.renderShop(buyWeapon);
    UI.setStartBest(bestScore, bestKills);
    UI.setMap(1, MAPS[0].name);
    UI.setWeapon(player.weapon);
    requestAnimationFrame(loop);
})();
