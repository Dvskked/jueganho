class Enemy {
    constructor(x, y, img, mapLevel) {
        this.x = x;
        this.y = y;
        this.width = 38;
        this.height = 38;
        this.img = img;
        
        // --- ESCALADO DE VIDA POR MAPA ---
        // Mapa 1: 100 HP | Mapa 5: 340 HP | Mapa 10: 640 HP
        this.maxHealth = 100 + (mapLevel - 1) * 60;
        this.health = this.maxHealth;
        
        // Velocidad y daño escalan sutilmente
        this.speed = (1.2 + Math.random() * 0.8) * (1 + mapLevel * 0.04);
        this.attackPower = 0.3 + (mapLevel * 0.12); 

        this.col = Math.floor(Math.random() * 4);
        this.row = Math.floor(Math.random() * 3);
        this.spriteWidth = 80;
        this.spriteHeight = 80;
    }

    update(playerX, playerY) {
        const angle = Math.atan2(playerY - this.y, playerX - this.x);
        this.x += Math.cos(angle) * this.speed;
        this.y += Math.sin(angle) * this.speed;
    }

    draw(ctx, cameraX, cameraY) {
        const screenX = this.x - cameraX;
        const screenY = this.y - cameraY;

        // --- BARRA DE VIDA PROPORCIONAL ---
        ctx.fillStyle = '#331111';
        ctx.fillRect(screenX, screenY - 10, this.width, 5);
        ctx.fillStyle = '#7ee787'; 
        ctx.fillRect(screenX, screenY - 10, this.width * (this.health / this.maxHealth), 5);

        const sx = this.col * this.spriteWidth;
        const sy = this.row * this.spriteHeight;

        ctx.drawImage(
            this.img, 
            sx, sy, this.spriteWidth, this.spriteHeight,
            screenX, screenY, this.width, this.height
        );
    }
}