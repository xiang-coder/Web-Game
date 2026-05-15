class CyberBackground {
    constructor() {
        this.canvas = document.getElementById('cyber-bg');
        this.ctx = this.canvas.getContext('2d');
        this.particles = [];
        this.lines = [];
        this.resize();
        this.initParticles();
        this.initLines();
        this.animate();
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    initParticles() {
        const particleCount = Math.floor((this.canvas.width * this.canvas.height) / 15000);
        for (let i = 0; i < particleCount; i++) {
            this.particles.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                vx: (Math.random() - 0.5) * 0.5,
                vy: (Math.random() - 0.5) * 0.5,
                size: Math.random() * 2 + 1,
                color: this.getRandomNeonColor(),
                alpha: Math.random() * 0.5 + 0.2
            });
        }
    }

    initLines() {
        const lineCount = Math.floor((this.canvas.width * this.canvas.height) / 50000);
        for (let i = 0; i < lineCount; i++) {
            this.lines.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                length: Math.random() * 100 + 50,
                angle: Math.random() * Math.PI * 2,
                speed: Math.random() * 0.02 + 0.01,
                color: this.getRandomNeonColor()
            });
        }
    }

    getRandomNeonColor() {
        const colors = [
            '#00ffff',
            '#ff00ff',
            '#ffff00',
            '#00ff00',
            '#ff6b00',
            '#9932cc'
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    updateParticles() {
        this.particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;

            if (p.x < 0 || p.x > this.canvas.width) p.vx *= -1;
            if (p.y < 0 || p.y > this.canvas.height) p.vy *= -1;
        });
    }

    updateLines() {
        this.lines.forEach(l => {
            l.angle += l.speed;
        });
    }

    drawParticles() {
        this.particles.forEach(p => {
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fillStyle = p.color;
            this.ctx.globalAlpha = p.alpha;
            this.ctx.fill();

            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size * 3, 0, Math.PI * 2);
            this.ctx.fillStyle = p.color;
            this.ctx.globalAlpha = p.alpha * 0.3;
            this.ctx.fill();
        });
        this.ctx.globalAlpha = 1;
    }

    drawLines() {
        this.lines.forEach(l => {
            const endX = l.x + Math.cos(l.angle) * l.length;
            const endY = l.y + Math.sin(l.angle) * l.length;

            const gradient = this.ctx.createLinearGradient(l.x, l.y, endX, endY);
            gradient.addColorStop(0, l.color);
            gradient.addColorStop(1, 'transparent');

            this.ctx.beginPath();
            this.ctx.moveTo(l.x, l.y);
            this.ctx.lineTo(endX, endY);
            this.ctx.strokeStyle = gradient;
            this.ctx.lineWidth = 1;
            this.ctx.globalAlpha = 0.4;
            this.ctx.stroke();
        });
        this.ctx.globalAlpha = 1;
    }

    drawGrid() {
        const gridSize = 50;
        this.ctx.strokeStyle = 'rgba(0, 255, 255, 0.05)';
        this.ctx.lineWidth = 1;

        for (let x = 0; x <= this.canvas.width; x += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }

        for (let y = 0; y <= this.canvas.height; y += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
    }

    drawScanLines() {
        this.ctx.fillStyle = 'rgba(0, 255, 255, 0.02)';
        for (let y = 0; y < this.canvas.height; y += 4) {
            this.ctx.fillRect(0, y, this.canvas.width, 2);
        }
    }

    animate() {
        this.ctx.fillStyle = '#0a0a0f';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.drawGrid();
        this.updateLines();
        this.drawLines();
        this.updateParticles();
        this.drawParticles();
        this.drawScanLines();

        requestAnimationFrame(() => this.animate());
    }
}

window.addEventListener('load', () => {
    window.cyberBackground = new CyberBackground();
});

window.addEventListener('resize', () => {
    if (window.cyberBackground) {
        window.cyberBackground.resize();
    }
});