// ==========================================
// CONFIGURACIÓN DE CANVAS E INTERFAZ (HUD)
// ==========================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const txtMapa = document.getElementById('txt-mapa');
const txtMapName = document.getElementById('txt-map-name');
const txtCash = document.getElementById('txt-cash');
const txtKills = document.getElementById('txt-kills');
const txtHp = document.getElementById('txt-hp');
const hpFill = document.getElementById('player-hp-fill');
const weaponListDiv = document.getElementById('weapon-list');

// Carga de Hojas de Sprites Reales (Rutas relativas a index.html)
const playerImg = new Image(); 
playerImg.src = 'img/player_spritesheet.png';

const enemiesImg = new Image(); 
enemiesImg.src = 'img/enemies_spritesheet.png';

// ==========================================
// CONSTANTES DEL MUNDO GIGANTE Y CÁMARA
// ==========================================
const WORLD_WIDTH = 1600;
const WORLD_HEIGHT = 1200;
const camera = { x: 0, y: 0 };

// Estado Global del Videojuego
const game = {
    kills: 0,
    cash: 200,
    currentMap: 1,
    bullets: [],
    enemies: [],
    healthOrbs: [], 
    enemySpawnTimer: 0,
    enemySpawnInterval: 60, // Comienza rápido: 1 enemigo por segundo a 60 FPS
    keys: { a: false, d: false, w: false, s: false },
    mouse: { x: 0, y: 0 },
    over: false
};

// ==========================================
// CLASE: ORBE DE VIDA (HEALTH ORB)
// ==========================================
class HealthOrb {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 8;
        this.healAmount = 35; // Recuperación fija de HP
    }

    draw(ctx, camX, camY) {
        ctx.save();
        ctx.fillStyle = '#3fb950';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#3fb950';
        ctx.beginPath();
        ctx.arc(this.x - camX, this.y - camY, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// ==========================================
// DATA: LOS 10 MAPAS TEMÁTICOS (DISEÑO CSS/CANVAS)
// ==========================================
const mapsData = [
    { targetKills: 0, name: "Suburbios de Neón", bg: "#090d16", grid: "#121b2d" },
    { targetKills: 20, name: "Fábrica Abandonada", bg: "#1a1510", grid: "#2e251c" },
    { targetKills: 45, name: "Laboratorios Clandestinos", bg: "#0d1a1a", grid: "#173333" },
    { targetKills: 75, name: "Estación de Carga", bg: "#1c1c1c", grid: "#333333" },
    { targetKills: 115, name: "Hangar del Núcleo", bg: "#19101a", grid: "#301d33" },
    { targetKills: 165, name: "Distrito Financiero", bg: "#07161b", grid: "#113038" },
    { targetKills: 225, name: "Plataforma Orbital", bg: "#05050a", grid: "#101026" },
    { targetKills: 300, name: "Ruinas Ciber-Tropicales", bg: "#111a0d", grid: "#21331a" },
    { targetKills: 400, name: "Refinería de Plasma", bg: "#240a0a", grid: "#451616" },
    { targetKills: 550, name: "El Nexo Central", bg: "#020205", grid: "#00f0ff" }
];

// ==========================================
// DATA: GENERACIÓN DE LAS 40 ARMAS COSTOSAS
// ==========================================
const weaponsInventory = [];
for (let i = 1; i <= 40; i++) {
    weaponsInventory.push({
        id: i,
        name: `Rifle de Asalto MK-${i}`,
        damage: 6 + (i * 4), 
        price: Math.floor(150 + (i * i * 35)), // Crecimiento exponencial de costos
        purchased: false
    });
}

// Inicializar al Jugador en el centro matemático del mapa grande
const player = new Player(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, playerImg);

// ==========================================
// GESTIÓN DE LA TIENDA E INTERFAZ DE USUARIO
// ==========================================
function renderShop() {
    weaponListDiv.innerHTML = "";
    weaponsInventory.forEach(w => {
        const item = document.createElement('div');
        item.className = "shop-item";
        
        item.innerHTML = `
            <div class="weapon-info">
                <div>${w.name}</div>
                <span>Daño: +${w.damage} | Costo: $${w.price}</span>
            </div>
            <button class="buy-btn" id="btn-w-${w.id}" ${w.purchased || game.cash < w.price ? 'disabled' : ''}>
                ${w.purchased ? 'Equipado' : 'Comprar'}
            </button>
        `;
        weaponListDiv.appendChild(item);

        const btn = item.querySelector(`#btn-w-${w.id}`);
        if (!w.purchased && game.cash >= w.price) {
            btn.onclick = () => {
                game.cash -= w.price;
                // Desequipar cualquier arma previa
                weaponsInventory.forEach(wp => wp.purchased = false);
                w.purchased = true;
                
                // Actualizar estadísticas del jugador de inmediato
                player.activeWeaponName = w.name;
                player.weaponDamage = w.damage;
                
                updateUI();
                renderShop();
            };
        }
    });
}

function updateUI() {
    txtCash.innerText = game.cash;
    txtKills.innerText = game.kills;
    txtHp.innerText = Math.max(0, Math.floor(player.hp));
    
    // Barra de vida superior
    const pct = (player.hp / player.maxHp) * 100;
    hpFill.style.width = `${Math.max(0, pct)}%`;

    // Evaluar en cuál de los 10 mapas estamos según las bajas acumuladas
    for (let i = mapsData.length - 1; i >= 0; i--) {
        if (game.kills >= mapsData[i].targetKills) {
            if (game.currentMap !== i + 1) {
                game.currentMap = i + 1;
                txtMapa.innerText = game.currentMap;
                txtMapName.innerText = mapsData[i].name;
                
                // Reducir intervalo de spawn: oleadas cada vez más brutales
                game.enemySpawnInterval = Math.max(18, 60 - (game.currentMap * 4));
            }
            break;
        }
    }
}

// ==========================================
// CONTROLADOR DE GENERACIÓN DE ENEMIGOS
// ==========================================
function spawnEnemies() {
    if (game.over) return;
    game.enemySpawnTimer++;
    
    if (game.enemySpawnTimer >= game.enemySpawnInterval) {
        game.enemySpawnTimer = 0;
        
        // Multi-spawn en niveles intermedios y avanzados (Aparecen de a 2)
        const spawnsAmount = game.currentMap > 4 && Math.random() > 0.4 ? 2 : 1;

        for (let k = 0; k < spawnsAmount; k++) {
            const ex = Math.random() * WORLD_WIDTH;
            const ey = Math.random() * WORLD_HEIGHT;

            // Evitar que aparezcan justo encima del jugador (Radio de exclusión de 250px)
            if (Math.hypot(ex - player.x, ey - player.y) > 250) {
                game.enemies.push(new Enemy(ex, ey, enemiesImg, game.currentMap));
            }
        }
    }
}

// ==========================================
// RENDERIZADO DEL ENTORNO DE REJILLAS (MAPA)
// ==========================================
function drawGridBackground() {
    const currentMapData = mapsData[game.currentMap - 1];
    ctx.fillStyle = currentMapData.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = currentMapData.grid;
    ctx.lineWidth = 1;
    const gridSize = 50;
    
    // Efecto de scroll infinito restando la posición de la cámara
    const startX = camera.x - (camera.x % gridSize);
    const startY = camera.y - (camera.y % gridSize);

    for (let x = startX; x < startX + canvas.width + gridSize; x += gridSize) {
        ctx.beginPath(); 
        ctx.moveTo(x - camera.x, 0); 
        ctx.lineTo(x - camera.x, canvas.height); 
        ctx.stroke();
    }
    for (let y = startY; y < startY + canvas.height + gridSize; y += gridSize) {
        ctx.beginPath(); 
        ctx.moveTo(0, y - camera.y); 
        ctx.lineTo(canvas.width, y - camera.y); 
        ctx.stroke();
    }
}

// ==========================================
// LÓGICA DE DERROTA (PERMADEATH)
// ==========================================
function gameOver() {
    game.over = true;
    ctx.fillStyle = "rgba(4, 6, 12, 0.95)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = "#ff0055";
    ctx.font = "bold 30px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PROGRESO BORRADO PERMANENTEMENTE", canvas.width / 2, canvas.height / 2 - 10);
    
    ctx.fillStyle = "#8b949e";
    ctx.font = "14px monospace";
    ctx.fillText("Refresca la página (F5) para iniciar una nueva simulación.", canvas.width / 2, canvas.height / 2 + 30);
}

// ==========================================
// BUCLE PRINCIPAL DEL JUEGO (GAME LOOP)
// ==========================================
function gameLoop() {
    if (game.over) return;

    // 1. CONTROL DE LA CÁMARA (Centrado suavizado con límites en el mundo)
    camera.x = player.x + player.width / 2 - canvas.width / 2;
    camera.y = player.y + player.height / 2 - canvas.height / 2;

    if (camera.x < 0) camera.x = 0;
    if (camera.x > WORLD_WIDTH - canvas.width) camera.x = WORLD_WIDTH - canvas.width;
    if (camera.y < 0) camera.y = 0;
    if (camera.y > WORLD_HEIGHT - canvas.height) camera.y = WORLD_HEIGHT - canvas.height;

    // 2. Dibujar fondo y rejillas del mapa actual
    drawGridBackground();

    // 3. Actualizar e interactuar con Orbes de Salud
    for (let i = game.healthOrbs.length - 1; i >= 0; i--) {
        const orb = game.healthOrbs[i];
        orb.draw(ctx, camera.x, camera.y);

        // Colisión jugador contra Orbe
        const dist = Math.hypot((player.x + player.width / 2) - orb.x, (player.y + player.height / 2) - orb.y);
        if (dist < 26) {
            player.hp = Math.min(player.maxHp, player.hp + orb.healAmount);
            game.healthOrbs.splice(i, 1);
            updateUI();
        }
    }

    // 4. Actualizar y renderizar al Jugador
    player.update(game.keys, game.mouse.x, game.mouse.y, camera.x, camera.y);
    player.draw(ctx, camera.x, camera.y);

    // 5. Gestión física y de colisiones de las Balas
    for (let i = game.bullets.length - 1; i >= 0; i--) {
        const b = game.bullets[i];
        b.update();
        
        // Dibujado manual con desvío de cámara
        ctx.fillStyle = '#00f0ff';
        ctx.beginPath();
        ctx.arc(b.x - camera.x, b.y - camera.y, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Limpieza si la bala sale del mundo gigante
        if (b.x < 0 || b.x > WORLD_WIDTH || b.y < 0 || b.y > WORLD_HEIGHT) {
            game.bullets.splice(i, 1);
            continue;
        }

        // Colisión Bala contra Enemigos
        for (let j = game.enemies.length - 1; j >= 0; j--) {
            const e = game.enemies[j];
            if (b.x > e.x && b.x < e.x + e.width && b.y > e.y && b.y < e.y + e.height) {
                e.health -= b.damage; // El daño proviene directamente de tu arma activa
                game.bullets.splice(i, 1);

                if (e.health <= 0) {
                    // Probabilidad del 25% de dejar caer un orbe curativo
                    if (Math.random() < 0.25) {
                        game.healthOrbs.push(new HealthOrb(e.x + e.width / 2, e.y + e.height / 2));
                    }
                    game.enemies.splice(j, 1);
                    game.kills++;
                    
                    // Economía equilibrada: otorga de $5 a $8 por baja
                    game.cash += Math.floor(Math.random() * (8 - 5 + 1)) + 5;
                    
                    updateUI();
                    renderShop(); // Actualiza estados de compra dinámicamente
                }
                break;
            }
        }
    }

    // 6. Inteligencia Artificial y Daño de Enemigos
    spawnEnemies();
    for (let i = game.enemies.length - 1; i >= 0; i--) {
        const e = game.enemies[i];
        e.update(player.x, player.y);
        e.draw(ctx, camera.x, camera.y);

        // Caja de impacto: Enemigo ataca al Jugador por contacto directo
        if (e.x < player.x + player.width && e.x + e.width > player.x &&
            e.y < player.y + player.height && e.y + e.height > player.y) {
            
            player.hp -= e.attackPower;
            player.lastHitTimer = 0; // Rompe el contador para evitar regeneración pasiva inmediata
            updateUI();
            
            if (player.hp <= 0) {
                gameOver();
            }
        }
    }

    // Llamada recursiva sincronizada al refresco del monitor
    requestAnimationFrame(gameLoop);
}

// ==========================================
// CAPTURA DE EVENTOS DE ENTRADA (INPUTS)
// ==========================================
window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (['a', 'd', 'w', 's'].includes(k)) game.keys[k] = true;
});

window.addEventListener('keyup', e => {
    const k = e.key.toLowerCase();
    if (['a', 'd', 'w', 's'].includes(k)) game.keys[k] = false;
});

canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    game.mouse.x = e.clientX - rect.left;
    game.mouse.y = e.clientY - rect.top;
});

canvas.addEventListener('mousedown', e => {
    if (e.button === 0 && !game.over) {
        player.shoot(game.mouse.x, game.mouse.y, game.bullets, camera.x, camera.y);
    }
});

// Inicialización oficial del ciclo una vez cargue el DOM
window.onload = () => {
    renderShop();
    updateUI();
    gameLoop();
};