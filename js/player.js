class Player {
    constructor(x, y, img) {
        this.x = x; // Posición en el mundo ancho (0 a 1600)
        this.y = y; // Posición en el mundo alto (0 a 1200)
        this.width = 42;
        this.height = 42;
        this.img = img;
        this.speed = 10;
        this.hp = 1;
        this.maxHp = 1;

        this.activeWeaponName = "Pistola de Cadete";
        this.weaponDamage = 400; 

        this.spriteWidth = 85;
        this.spriteHeight = 90;
        this.angle = 0; 
        
        // Mecánica de regeneración pasiva
        this.lastHitTimer = 0; 
    }

    update(keys, mouseX, mouseY, cameraX, cameraY) {
        if (keys.a) this.x -= this.speed;
        if (keys.d) this.x += this.speed;
        if (keys.w) this.y -= this.speed;
        if (keys.s) this.y += this.speed;

        // Límites del MAPA GRANDE (Mundo de 1600x1200)
        if (this.x < 0) this.x = 0;
        if (this.x > 1600 - this.width) this.x = 1600 - this.width;
        if (this.y < 0) this.y = 0;
        if (this.y > 1200 - this.height) this.y = 1200 - this.height;

        // Apuntar teniendo en cuenta la posición de la cámara en pantalla
        const screenCenterX = (this.x + this.width / 2) - cameraX;
        const screenCenterY = (this.y + this.height / 2) - cameraY;
        this.angle = Math.atan2(mouseY - screenCenterY, mouseX - screenCenterX);

        // LÓGICA DE REGENERACIÓN POCO A POCO
        this.lastHitTimer++;
        if (this.lastHitTimer > 180) { // 180 frames = 3 segundos sin recibir daño
            if (this.hp < this.maxHp) {
                this.hp += 0.15; // Regenera suavemente por frame
                if (this.hp > this.maxHp) this.hp = this.maxHp;
            }
        }
    }

    draw(ctx, cameraX, cameraY) {
        ctx.save();
        // Dibujar relativo a dónde está mirando la cámara
        ctx.translate((this.x + this.width / 2) - cameraX, (this.y + this.height / 2) - cameraY);
        ctx.rotate(this.angle); 

        ctx.drawImage(
            this.img,
            0, 0, this.spriteWidth, this.spriteHeight,
            -this.width / 2, -this.height / 2, this.width, this.height
        );
        ctx.restore();
    }

    shoot(mouseX, mouseY, bullets, cameraX, cameraY) {
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;
        
        // Calcular el ángulo del proyectil real en el espacio del mundo
        const screenCenterX = centerX - cameraX;
        const screenCenterY = centerY - cameraY;
        const worldAngle = Math.atan2(mouseY - screenCenterY, mouseX - screenCenterX);

        const finalDamage = this.weaponDamage + (Math.random() > 0.5 ? 1 : -1);
        bullets.push(new Bullet(centerX, centerY, worldAngle, finalDamage));
    }
}