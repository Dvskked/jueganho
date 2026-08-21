'use strict';

// ==========================================
// CONFIGURACIÓN GLOBAL DEL JUEGO
// ==========================================

const WORLD = { width: 1600, height: 1200 };
const VIEW = { width: 960, height: 540 };

const COLORS = {
    bullet: '#00f0ff',
    heal: '#3dfc9a',
    cash: '#ffd166',
    danger: '#ff0055',
    textDim: '#8b949e'
};

// Los 10 distritos temáticos: se avanzan por bajas acumuladas
const MAPS = [
    { name: 'Suburbios de Neón',         targetKills: 0,   bg: '#090d16', grid: '#121b2d', accent: '#00f0ff' },
    { name: 'Fábrica Abandonada',        targetKills: 20,  bg: '#1a1510', grid: '#2e251c', accent: '#ff9f43' },
    { name: 'Laboratorios Clandestinos', targetKills: 45,  bg: '#0d1a1a', grid: '#173333', accent: '#3dfc9a' },
    { name: 'Estación de Carga',         targetKills: 75,  bg: '#1c1c1c', grid: '#333333', accent: '#ffd166' },
    { name: 'Hangar del Núcleo',         targetKills: 115, bg: '#19101a', grid: '#301d33', accent: '#b967ff' },
    { name: 'Distrito Financiero',       targetKills: 165, bg: '#07161b', grid: '#113038', accent: '#00d2fc' },
    { name: 'Plataforma Orbital',        targetKills: 225, bg: '#05050a', grid: '#101026', accent: '#7ef9ff' },
    { name: 'Ruinas Ciber-Tropicales',   targetKills: 300, bg: '#111a0d', grid: '#21331a', accent: '#7bed9f' },
    { name: 'Refinería de Plasma',       targetKills: 400, bg: '#240a0a', grid: '#451616', accent: '#ff5e57' },
    { name: 'El Nexo Central',           targetKills: 550, bg: '#020205', grid: '#12222a', accent: '#ff0055' }
];

// Tipos de enemigos con roles distintos
const ENEMY_TYPES = {
    grunt:  { key: 'grunt',  label: 'Persecutor',   size: 38, hpMul: 1,    speedMul: 1,    dmgMul: 1,   cashMul: 1,   score: 10, color: '#ff3860' },
    runner: { key: 'runner', label: 'Velocitario',  size: 26, hpMul: 0.55, speedMul: 1.9,  dmgMul: 0.7, cashMul: 0.8, score: 15, color: '#ffd166' },
    tank:   { key: 'tank',   label: 'Coloso',       size: 56, hpMul: 2.6,  speedMul: 0.55, dmgMul: 2,   cashMul: 2.2, score: 25, color: '#b967ff' }
};

// Raridades de las armas (1 arma = 1 tier cada 8 modelos)
const WEAPON_TIERS = [
    { name: 'Común',      color: '#9fb4c7' },
    { name: 'Raro',       color: '#3dfc9a' },
    { name: 'Épico',      color: '#b967ff' },
    { name: 'Legendario', color: '#ff0055' },
    { name: 'Mítico',     color: '#ffd166' }
];

function buildWeapons() {
    const prefixes = ['Vector', 'Fantasma', 'Nova', 'Áspid', 'Cerbero', 'Kraken', 'Espectro', 'Titán', 'Quasar', 'Vórtice'];
    const series = ['RX', 'KZ', 'HX', 'OMEGA'];
    const list = [];
    for (let i = 1; i <= 40; i++) {
        list.push({
            id: i,
            tier: Math.ceil(i / 8),
            name: `${prefixes[(i - 1) % prefixes.length]} ${series[Math.floor((i - 1) / 10)]} Mk.${i}`,
            damage: 12 + i * 7,
            fireRate: Math.max(90, 340 - i * 5), // ms entre disparos
            price: Math.floor(200 * Math.pow(i, 1.35)),
            purchased: false
        });
    }
    return list;
}

const WEAPONS = buildWeapons();

const STARTER_WEAPON = { name: 'Pistola de Cadete', damage: 18, fireRate: 300 };

const PLAYER_CFG = {
    size: 42,
    speed: 4.6,
    maxHp: 100,
    regenDelay: 180, // frames sin daño antes de regenerar
    regenRate: 0.15,
    dash: { speedMul: 3.4, duration: 10, cooldown: 96 }
};

const SPAWN_CFG = {
    baseInterval: 70,
    minInterval: 16,
    maxEnemies: 60,
    orbChance: 0.22,
    orbHeal: 30
};

const COMBO_CFG = { windowFrames: 120, multStep: 0.08, multMax: 3 };

const STORAGE_KEYS = {
    bestScore: 'neonletal_best_score',
    bestKills: 'neonletal_best_kills',
    muted: 'neonletal_muted'
};

// Hojas de sprites (rutas relativas a index.html)
const playerImg = new Image();
playerImg.src = 'img/player_spritesheet.png';

const enemiesImg = new Image();
enemiesImg.src = 'img/enemies_spritesheet.png';
