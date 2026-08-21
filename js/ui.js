'use strict';

// ==========================================
// CAPA DE INTERFAZ: HUD, TIENDA, PANTALLAS Y MINIMAPA
// ==========================================

const UI = {
    els: {},

    cache: { score: null, cash: null, kills: null, hp: null, mapNum: null, mapName: null, weapon: null },

    init() {
        const ids = [
            'txt-map-num', 'txt-map-name', 'map-progress-fill', 'map-progress-label',
            'hp-fill', 'hp-text', 'txt-score', 'txt-cash', 'txt-kills',
            'combo-badge', 'weapon-name', 'weapon-dps', 'weapon-tag',
            'minimap', 'vignette', 'map-banner', 'banner-title', 'banner-sub',
            'screen-start', 'screen-pause', 'screen-gameover',
            'btn-start', 'btn-resume', 'btn-restart', 'btn-restart-pause', 'btn-mute',
            'go-score', 'go-kills', 'go-map', 'go-best', 'go-record',
            'start-best-score', 'start-best-kills',
            'hud-left', 'hud-right'
        ];
        ids.forEach(id => { this.els[id] = document.getElementById(id); });
        this.els.hpTrack = document.querySelector('.hp-track');
        this.els.weaponList = document.getElementById('weapon-list');
        this.els.gameContainer = document.getElementById('game-container');
        this.syncMute();
    },

    // ---------- Pantallas superpuestas ----------
    screen(name) {
        ['screen-start', 'screen-pause', 'screen-gameover'].forEach(id => {
            this.els[id].classList.toggle('hidden', id !== name);
        });
    },

    // ---------- HUD con actualización por diferencias ----------
    setText(el, value) {
        if (el && el.textContent !== String(value)) el.textContent = value;
    },

    updateStats(score, cash, kills) {
        if (this.cache.score !== score) { this.setText(this.els['txt-score'], score.toLocaleString('es-ES')); this.cache.score = score; }
        if (this.cache.cash !== cash) { this.setText(this.els['txt-cash'], cash.toLocaleString('es-ES')); this.cache.cash = cash; }
        if (this.cache.kills !== kills) { this.setText(this.els['txt-kills'], kills); this.cache.kills = kills; }
    },

    setHp(cur, max) {
        const shown = Math.max(0, Math.ceil(cur));
        if (this.cache.hp !== shown) {
            this.cache.hp = shown;
            const pct = clamp(shown / max, 0, 1);
            this.els['hp-fill'].style.transform = `scaleX(${pct})`;
            this.setText(this.els['hp-text'], `${shown}/${max}`);
            this.els.hpTrack.classList.toggle('low', pct <= 0.3);
            this.els.vignette.classList.toggle('danger', pct <= 0.3);
        }
    },

    resetHudCache() {
        this.cache = { score: null, cash: null, kills: null, hp: null, mapNum: null, mapName: null, weapon: null };
    },

    setMap(num, name) {
        if (this.cache.mapNum !== num) {
            this.cache.mapNum = num;
            this.cache.mapName = name;
            this.setText(this.els['txt-map-num'], num);
            this.setText(this.els['txt-map-name'], name);
        }
    },

    setProgress(kills) {
        let idx = 0;
        for (let i = MAPS.length - 1; i >= 0; i--) {
            if (kills >= MAPS[i].targetKills) { idx = i; break; }
        }
        const next = MAPS[idx + 1];
        const fill = this.els['map-progress-fill'];
        if (!next) {
            fill.style.width = '100%';
            this.setText(this.els['map-progress-label'], 'DISTRITO FINAL');
        } else {
            const prev = MAPS[idx].targetKills;
            const pct = ((kills - prev) / (next.targetKills - prev)) * 100;
            fill.style.width = `${clamp(pct, 0, 100)}%`;
            this.setText(this.els['map-progress-label'], `${kills}/${next.targetKills} bajas`);
        }
    },

    setWeapon(weapon) {
        const dps = Math.round(weapon.damage * (1000 / weapon.fireRate));
        const key = `${weapon.name}|${dps}`;
        if (this.cache.weapon !== key) {
            this.cache.weapon = key;
            this.setText(this.els['weapon-name'], weapon.name);
            this.setText(this.els['weapon-dps'], `~${dps} dps`);
        }
    },

    // ---------- Combo ----------
    showCombo(mult, active) {
        const badge = this.els['combo-badge'];
        if (!active || mult <= 1.01) {
            badge.classList.remove('visible');
            return;
        }
        badge.classList.add('visible');
        const text = `COMBO ×${mult.toFixed(2).replace(/\.?0+$/, '')}`;
        if (badge.textContent !== text) {
            badge.textContent = text;
            badge.classList.remove('pop');
            void badge.offsetWidth; // reinicia la animación CSS
            badge.classList.add('pop');
        }
    },

    // ---------- Banner de cambio de distrito ----------
    showBanner(title, sub) {
        this.setText(this.els['banner-title'], title);
        this.setText(this.els['banner-sub'], sub);
        const banner = this.els['map-banner'];
        banner.classList.remove('show');
        void banner.offsetWidth;
        banner.classList.add('show');
    },

    // ---------- Flash de daño en el contenedor ----------
    hurtFlash() {
        const box = this.els.gameContainer;
        box.classList.remove('hurt');
        void box.offsetWidth;
        box.classList.add('hurt');
    },

    // ---------- Fin de partida ----------
    gameOverStats(data) {
        this.setText(this.els['go-score'], data.score.toLocaleString('es-ES'));
        this.setText(this.els['go-kills'], data.kills);
        this.setText(this.els['go-map'], `${data.map}/10`);
        this.setText(this.els['go-best'], data.best.toLocaleString('es-ES'));
        this.els['go-record'].classList.toggle('hidden', !data.newRecord);
    },

    setStartBest(score, kills) {
        this.setText(this.els['start-best-score'], score.toLocaleString('es-ES'));
        this.setText(this.els['start-best-kills'], kills.toLocaleString('es-ES'));
    },

    // ---------- Sonido ----------
    syncMute() {
        this.els['btn-mute'].textContent = Sfx.muted ? '🔇 SILENCIADO' : '🔊 SONIDO';
    },

    // ---------- Tienda ----------
    renderShop(onBuy) {
        this.els.weaponList.innerHTML = '';
        WEAPONS.forEach((w, index) => {
            const tier = WEAPON_TIERS[w.tier - 1];
            const item = document.createElement('div');
            item.className = 'shop-item';
            item.style.setProperty('--rarity', tier.color);
            item.style.setProperty('--i', index);
            item.dataset.id = w.id;

            const rate = (1000 / w.fireRate).toFixed(1);
            item.innerHTML = `
                <div class="weapon-info">
                    <div class="weapon-name" title="${tier.name}">${w.name}</div>
                    <span class="weapon-stats">Daño ${w.damage} · ${rate}/s · ${tier.name}</span>
                </div>
                <button class="buy-btn" type="button" aria-label="Comprar ${w.name}">${formatMoney(w.price)}</button>
            `;
            item.querySelector('.buy-btn').addEventListener('click', () => onBuy(w));
            this.els.weaponList.appendChild(item);
        });
        this.refreshShopStates(0, 0);
    },

    refreshShopStates(cash, equippedId) {
        this.els.weaponList.querySelectorAll('.shop-item').forEach(item => {
            const w = WEAPONS[item.dataset.id - 1];
            const btn = item.querySelector('.buy-btn');
            const equipped = w.id === equippedId;
            item.classList.toggle('equipped', equipped);
            btn.disabled = equipped || cash < w.price;
            btn.textContent = equipped ? 'EQUIPADA' : formatMoney(w.price);
        });
    },

    // ---------- Minimapa ----------
    drawMinimap(player, enemies, orbs, camera) {
        const mm = this.els.minimap;
        const ctx = mm.getContext('2d');
        const scaleX = mm.width / WORLD.width;
        const scaleY = mm.height / WORLD.height;

        ctx.clearRect(0, 0, mm.width, mm.height);

        // Rectángulo de la vista actual
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(camera.x * scaleX, camera.y * scaleY, VIEW.width * scaleX, VIEW.height * scaleY);

        // Orbes de vida
        ctx.fillStyle = COLORS.heal;
        orbs.forEach(o => ctx.fillRect(o.x * scaleX - 1, o.y * scaleY - 1, 2.5, 2.5));

        // Enemigos (el coloso se dibuja más grande)
        enemies.forEach(e => {
            const size = e.typeKey === 'tank' ? 4 : 2.5;
            ctx.fillStyle = e.type.color;
            ctx.fillRect(e.x * scaleX - size / 2, e.y * scaleY - size / 2, size, size);
        });

        // Jugador
        ctx.fillStyle = '#fff';
        ctx.shadowBlur = 6;
        ctx.shadowColor = COLORS.bullet;
        ctx.beginPath();
        ctx.arc(player.x * scaleX, player.y * scaleY, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }
};
