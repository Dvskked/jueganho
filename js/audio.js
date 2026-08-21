'use strict';

// ==========================================
// MOTOR DE SONIDO PROCEDURAL (WEB AUDIO API)
// Genera todos los efectos sin archivos externos
// ==========================================

const Sfx = (() => {
    let ctx = null;
    let master = null;
    let muted = false;

    try {
        muted = localStorage.getItem(STORAGE_KEYS.muted) === '1';
    } catch (e) { /* almacenamiento no disponible */ }

    function ensure() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return false;
            ctx = new AC();
            master = ctx.createGain();
            master.gain.value = 0.16;
            master.connect(ctx.destination);
        }
        if (ctx.state === 'suspended') ctx.resume();
        return true;
    }

    // Tono con deslizamiento de frecuencia y envolvente
    function tone({ freq = 440, end = freq, dur = 0.1, type = 'square', vol = 0.4, delay = 0 }) {
        if (muted || !ensure()) return;
        const t = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, end), t + dur);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain);
        gain.connect(master);
        osc.start(t);
        osc.stop(t + dur + 0.02);
    }

    // Ráfaga de ruido filtrado (impactos y explosiones)
    function noise({ dur = 0.15, vol = 0.35, freq = 1200, delay = 0 }) {
        if (muted || !ensure()) return;
        const t = ctx.currentTime + delay;
        const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
        const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = freq;
        const gain = ctx.createGain();
        gain.gain.value = vol;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        src.start(t);
    }

    function arp(freqs, step, opts = {}) {
        freqs.forEach((f, i) => tone(Object.assign({ freq: f, dur: 0.1, delay: i * step }, opts)));
    }

    return {
        get muted() { return muted; },

        toggle() {
            muted = !muted;
            try { localStorage.setItem(STORAGE_KEYS.muted, muted ? '1' : '0'); } catch (e) {}
            return muted;
        },

        unlock() { ensure(); },

        shoot()    { tone({ freq: 900, end: 220, dur: 0.07, type: 'square', vol: 0.14 }); },
        hit()      { noise({ dur: 0.05, vol: 0.2, freq: 2600 }); },
        explode()  { noise({ dur: 0.28, vol: 0.45, freq: 900 }); tone({ freq: 150, end: 40, dur: 0.25, type: 'sine', vol: 0.45 }); },
        hurt()     { tone({ freq: 200, end: 70, dur: 0.2, type: 'sawtooth', vol: 0.35 }); noise({ dur: 0.12, vol: 0.25, freq: 700 }); },
        orb()      { tone({ freq: 520, end: 1040, dur: 0.13, type: 'sine', vol: 0.32 }); },
        buy()      { arp([440, 554, 659, 880], 0.06, { type: 'triangle', vol: 0.28 }); },
        levelup()  { arp([392, 523, 659, 784], 0.09, { type: 'square', vol: 0.22 }); },
        dash()     { tone({ freq: 280, end: 950, dur: 0.13, type: 'sine', vol: 0.24 }); },
        click()    { tone({ freq: 660, dur: 0.04, type: 'square', vol: 0.14 }); },
        gameover() { arp([330, 262, 196, 131], 0.18, { type: 'sawtooth', vol: 0.28, dur: 0.3 }); }
    };
})();
