class Game {
    constructor() {
        this.score = 0;
        this.status = 'idle';
        this.handTracker = null;
        this.objectManager = null;
        this.particleEffect = null;
        this.collisionDetector = null;
        this.spawnInterval = null;
        this.gameDuration = 60;
        this.remainingTime = this.gameDuration;
        this.timerInterval = null;

        this.init();
    }

    init() {
        this.setupUI();
        this.setupEventListeners();
        window.cyberBackground = new CyberBackground();
        this.objectManager = new Object3DManager();
        this.particleEffect = new ParticleEffect();
        this.handTracker = new HandTracker();
    }

    setupUI() {
        this.scoreElement = document.getElementById('score');
        this.startBtn = document.getElementById('start-btn');
        this.pauseBtn = document.getElementById('pause-btn');
        this.resumeBtn = document.getElementById('resume-btn');
        this.permissionModal = document.getElementById('permission-modal');
        this.gameOverModal = document.getElementById('game-over-modal');
        this.finalScoreElement = document.getElementById('final-score');
        this.grantPermissionBtn = document.getElementById('grant-permission');
        this.restartBtn = document.getElementById('restart-btn');
        this.loadingIndicator = document.getElementById('loading-indicator');
    }

    setupEventListeners() {
        this.grantPermissionBtn.addEventListener('click', () => this.grantPermission());
        this.startBtn.addEventListener('click', () => this.start());
        this.pauseBtn.addEventListener('click', () => this.pause());
        this.resumeBtn.addEventListener('click', () => this.resume());
        this.restartBtn.addEventListener('click', () => this.restart());
    }

    async grantPermission() {
        this.loadingIndicator.classList.remove('hidden');
        this.grantPermissionBtn.classList.add('hidden');
        
        const success = await this.handTracker.init();
        
        this.loadingIndicator.classList.add('hidden');
        this.grantPermissionBtn.classList.remove('hidden');
        
        if (success) {
            this.permissionModal.classList.add('hidden');
            this.handTracker.onFistChange = (state) => this.onFistChange(state);
        } else {
            alert('无法访问摄像头，请检查权限设置');
        }
    }

    onFistChange(state) {
        if (this.status !== 'playing') return;

        const leftHand = this.handTracker.getHandPosition(true);
        const rightHand = this.handTracker.getHandPosition(false);

        if (state.left) {
            this.particleEffect.createFistEffect(
                leftHand.x * window.innerWidth,
                leftHand.y * window.innerHeight,
                true
            );
        }
        
        if (state.right) {
            this.particleEffect.createFistEffect(
                rightHand.x * window.innerWidth,
                rightHand.y * window.innerHeight,
                false
            );
        }
    }

    start() {
        if (this.status === 'playing') return;

        this.score = 0;
        this.remainingTime = this.gameDuration;
        this.updateScore();
        this.status = 'playing';

        this.startBtn.classList.add('hidden');
        this.pauseBtn.classList.remove('hidden');
        this.resumeBtn.classList.add('hidden');
        this.gameOverModal.classList.add('hidden');

        this.startSpawning();
        this.startTimer();
        this.startCollisionDetection();
    }

    pause() {
        if (this.status !== 'playing') return;

        this.status = 'paused';
        
        this.pauseBtn.classList.add('hidden');
        this.resumeBtn.classList.remove('hidden');

        this.stopSpawning();
        this.stopTimer();
        this.stopCollisionDetection();
    }

    resume() {
        if (this.status !== 'paused') return;

        this.status = 'playing';
        
        this.resumeBtn.classList.add('hidden');
        this.pauseBtn.classList.remove('hidden');

        this.startSpawning();
        this.startTimer();
        this.startCollisionDetection();
    }

    end() {
        this.status = 'ended';
        
        this.pauseBtn.classList.add('hidden');
        this.resumeBtn.classList.add('hidden');
        this.startBtn.classList.remove('hidden');
        
        this.stopSpawning();
        this.stopTimer();
        this.stopCollisionDetection();

        this.finalScoreElement.textContent = this.score;
        this.gameOverModal.classList.remove('hidden');
    }

    restart() {
        this.gameOverModal.classList.add('hidden');
        this.start();
    }

    startSpawning() {
        if (this.spawnInterval) {
            clearInterval(this.spawnInterval);
        }

        this.spawnInterval = setInterval(() => {
            if (this.status === 'playing') {
                this.objectManager.createObject();
            }
        }, 1500);

        setTimeout(() => {
            if (this.status === 'playing') {
                this.objectManager.createObject();
            }
        }, 500);
    }

    stopSpawning() {
        if (this.spawnInterval) {
            clearInterval(this.spawnInterval);
            this.spawnInterval = null;
        }
    }

    startTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }

        this.timerInterval = setInterval(() => {
            if (this.status === 'playing') {
                this.remainingTime--;
                if (this.remainingTime <= 0) {
                    this.end();
                }
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    startCollisionDetection() {
        if (!this.collisionDetector) {
            this.collisionDetector = new CollisionDetector(
                this.handTracker,
                this.objectManager
            );
        }
        
        this.collisionDetector.onCollision = (obj) => this.onCollision(obj);
        this.collisionDetector.startDetection();
    }

    stopCollisionDetection() {
        if (this.collisionDetector) {
            this.collisionDetector.stopDetection();
        }
    }

    onCollision(obj) {
        if (obj.destroyed || this.status !== 'playing') return;

        const screenPos = this.objectManager.getObjectScreenPosition(obj);
        
        const color = this.hexToRgb(obj.config.color);
        const colorHex = `rgb(${color.r}, ${color.g}, ${color.b})`;
        
        this.particleEffect.createExplosion(screenPos.x, screenPos.y, colorHex);
        this.particleEffect.playSound();
        
        this.score += obj.config.score;
        this.updateScore();
        
        this.objectManager.destroyObject(obj);
    }

    hexToRgb(hex) {
        const result = /^0x?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.toString(16).padStart(6, '0'));
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : { r: 255, g: 255, b: 255 };
    }

    updateScore() {
        this.scoreElement.textContent = this.score;
    }

    destroy() {
        this.stopSpawning();
        this.stopTimer();
        this.stopCollisionDetection();
        
        if (this.handTracker) {
            this.handTracker.destroy();
        }
        if (this.objectManager) {
            this.objectManager.destroy();
        }
        if (this.particleEffect) {
            this.particleEffect.destroy();
        }
        if (this.collisionDetector) {
            this.collisionDetector.destroy();
        }
    }
}

window.addEventListener('load', () => {
    window.game = new Game();
});

window.addEventListener('beforeunload', () => {
    if (window.game) {
        window.game.destroy();
    }
});