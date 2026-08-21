# 🎮 Neón Letal

**Shooter arcade top-down cyberpunk que corre directo en tu navegador.** Sin instalación, sin dependencias, sin servidores: solo HTML5 Canvas, CSS y JavaScript vanilla.

Sobrevive a **10 distritos** de dificultad creciente, compra entre **40 armas** en la Cyber Armería, encadena **combos** para multiplicar tus créditos y intenta batir tu récord… porque al morir, todo se borra (*permadeath*).

---

## ✨ Características

- 🕹️ **Combate top-down**: muévete con WASD, apunta con el ratón y dispara manteniendo clic (fuego automático).
- 💨 **Dash de emergencia**: impulso rápido con frames de invulnerabilidad y estela fantasma.
- 💥 **Juice arcade**: explosiones de partículas, números de daño flotantes, screen shake, fogonazos y estelas en las balas.
- 🔥 **Sistema de combos**: mata rápido para multiplicar tus ganancias hasta ×3.
- 👾 **3 tipos de enemigos**: Persecutores, Velocitarios (zigzaguean) y Colosos (blindados).
- 🗺️ **10 distritos temáticos** con paletas propias, banner de transición animado y minimapa en vivo.
- 🔫 **40 armas procedurales** en 5 rarezas (Común → Mítico) con daño, cadencia y precio escalados.
- 🔊 **Efectos de sonido 100 % procedurales** generados con Web Audio API (cero archivos de audio).
- 📼 **Estética CRT/cyberpunk**: scanlines, rejilla animada, viñeta de peligro y títulos con glitch.
- 🏆 **Récords persistentes** (mejor puntuación y bajas) guardados en `localStorage`.
- ⏸️ **Pausa** (tecla o al perder el foco de la ventana), silencio con `M` y reinicio sin recargar.
- ♿ **Accesibilidad**: soporte de `prefers-reduced-motion`, HTML semántico y jerarquía de encabezados correcta.

## 🚀 Cómo ejecutarlo

### Opción 1 — Directo
Abre `index.html` con doble clic en cualquier navegador moderno (Chrome, Edge, Firefox).

> Algunas funciones (como ciertas políticas de fuentes) funcionan mejor sirviendo el juego por HTTP.

### Opción 2 — Servidor local
```bash
# Con Node.js
npx serve .

# o con Python
python -m http.server 8080
```
Luego visita `http://localhost:8080` (o el puerto indicado).

## 🎯 Controles

| Tecla | Acción |
|---|---|
| `W` `A` `S` `D` / flechas | Moverse |
| Ratón | Apuntar |
| Clic izquierdo (mantener) | Disparar automáticamente |
| `Espacio` / `Mayús` | Dash |
| `P` / `Esc` | Pausa |
| `M` | Silenciar sonido |

## 📁 Estructura del proyecto

```
jueganho/
├── index.html          # Página principal: SEO, semántica, pantallas y guía en página
├── css/
│   └── style.css       # Tema neón, animaciones CSS y diseño responsive
├── js/
│   ├── config.js       # Constantes: mundo, mapas, armas, enemigos, balance
│   ├── utils.js        # Helpers matemáticos, partículas y textos flotantes
│   ├── audio.js        # Motor de SFX procedural (Web Audio API)
│   ├── bullet.js       # Proyectiles con estela
│   ├── enemy.js        # Enemigos con tipos y comportamientos
│   ├── player.js       # Jugador: movimiento, dash, disparo y regeneración
│   ├── ui.js           # HUD, tienda, pantallas y minimapa
│   └── game.js         # Bucle principal, estados y colisiones
└── img/                # Spritesheets del jugador y los enemigos
```

Cada módulo tiene una única responsabilidad y se cargan en orden de dependencia como scripts clásicos (sin bundler).

## 🛠️ Tecnologías

- **HTML5 Canvas** para el renderizado del juego a 60 FPS.
- **Web Audio API** para sintetizar todos los efectos de sonido.
- **CSS3** (animaciones, keyframes, variables custom) para la interfaz.
- **JavaScript ES6+** vanilla, sin frameworks ni librerías externas.

## 📈 SEO y semántica

La página incluye meta descripción, keywords, Open Graph, Twitter Cards, datos estructurados JSON-LD (`VideoGame` de Schema.org), HTML5 semántico (`header`, `main`, `section`, `article`, `aside`, `footer`) y una jerarquía de encabezados `h1 → h2 → h3` consistente, además de contenido textual útil indexable (guía, distritos y FAQ dentro de la propia página).

## 🔮 Roadmap ideas

- [ ] Soporte táctil básico para móviles
- [ ] Jefes finales cada 5 distritos
- [ ] Modo "ola infinita" con leaderboard online
- [ ] Power-ups temporales (cadencia, escudo, imán)

## 📄 Licencia

Proyecto de uso libre con fines educativos. ¡Siéntete libre de aprender, modificar y compartir!
