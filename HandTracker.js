class HandTracker {
    constructor() {
        this.video = null;
        this.canvas = document.getElementById('video-canvas');
        this.mainCanvas = null;
        this.mainCtx = null;
        this.ctx = this.canvas.getContext('2d');
        this.hands = null;
        this.isFistLeft = false;
        this.isFistRight = false;
        this.leftHandPosition = { x: 0, y: 0 };
        this.rightHandPosition = { x: 0, y: 0 };
        this.onFistChange = null;
        this.initialized = false;
    }

    async init() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: 'user',
                    width: { ideal: 640 },
                    height: { ideal: 480 }
                }
            });

            this.video = document.createElement('video');
            this.video.srcObject = stream;
            this.video.play();

            await this.ensureHandsLoaded();
            
            this.hands = new window.Hands({
                locateFile: (file) => {
                    const basePath = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1646424915';
                    return `${basePath}/${file}`;
                }
            });

            await this.hands.initialize();

            this.hands.setOptions({
                maxNumHands: 2,
                modelComplexity: 0,
                minDetectionConfidence: 0.5,
                minTrackingConfidence: 0.5
            });

            this.hands.onResults((results) => this.onHandsResults(results));

            this.createMainCanvas();
            this.initialized = true;
            this.processVideo();

            return true;
        } catch (error) {
            console.error('摄像头访问或手部追踪初始化失败:', error);
            return false;
        }
    }

    createMainCanvas() {
        this.mainCanvas = document.createElement('canvas');
        this.mainCanvas.id = 'hand-overlay';
        this.mainCanvas.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 15;
        `;
        document.getElementById('game-container').appendChild(this.mainCanvas);
        this.mainCtx = this.mainCanvas.getContext('2d');
        this.resizeMainCanvas();
        window.addEventListener('resize', () => this.resizeMainCanvas());
    }

    resizeMainCanvas() {
        if (this.mainCanvas) {
            this.mainCanvas.width = window.innerWidth;
            this.mainCanvas.height = window.innerHeight;
        }
    }

    async ensureHandsLoaded() {
        return new Promise((resolve, reject) => {
            const checkInterval = setInterval(() => {
                if (window.Hands) {
                    clearInterval(checkInterval);
                    resolve();
                }
            }, 100);

            setTimeout(() => {
                clearInterval(checkInterval);
                reject(new Error('Hands library loading timeout'));
            }, 10000);
        });
    }

    processVideo() {
        if (!this.video || !this.hands) return;

        const canvasElement = document.createElement('canvas');
        canvasElement.width = this.video.videoWidth || 640;
        canvasElement.height = this.video.videoHeight || 480;
        const ctx = canvasElement.getContext('2d');

        const sendFrame = async () => {
            if (this.video.readyState === 4 && this.hands) {
                try {
                    ctx.drawImage(this.video, 0, 0, canvasElement.width, canvasElement.height);
                    await this.hands.send({ image: canvasElement });
                } catch (error) {
                    console.warn('发送帧失败:', error);
                }
            }
            requestAnimationFrame(sendFrame);
        };
        sendFrame();
    }

    onHandsResults(results) {
        this.drawVideo(results);
        this.drawMainHands(results);

        let leftHand = null;
        let rightHand = null;

        if (results.multiHandedness && results.multiHandLandmarks) {
            results.multiHandedness.forEach((hand, index) => {
                const label = hand.label;
                if (label === 'Left') {
                    leftHand = results.multiHandLandmarks[index];
                } else {
                    rightHand = results.multiHandLandmarks[index];
                }
            });
        }

        const prevLeftFist = this.isFistLeft;
        const prevRightFist = this.isFistRight;

        this.isFistLeft = leftHand ? this.detectFist(leftHand) : false;
        this.isFistRight = rightHand ? this.detectFist(rightHand) : false;

        if (leftHand) {
            this.leftHandPosition = this.getHandCenter(leftHand);
        }
        if (rightHand) {
            this.rightHandPosition = this.getHandCenter(rightHand);
        }

        if ((prevLeftFist !== this.isFistLeft || prevRightFist !== this.isFistRight) && this.onFistChange) {
            this.onFistChange({
                left: this.isFistLeft,
                right: this.isFistRight
            });
        }
    }

    detectFist(landmarks) {
        if (!landmarks || landmarks.length < 21) return false;

        const wrist = landmarks[0];
        const tips = [landmarks[4], landmarks[8], landmarks[12], landmarks[16], landmarks[20]];
        
        let avgDistance = 0;
        tips.forEach(tip => {
            avgDistance += this.getDistance(wrist, tip);
        });
        avgDistance /= tips.length;

        const bases = [landmarks[2], landmarks[6], landmarks[10], landmarks[14], landmarks[18]];
        let avgBaseDistance = 0;
        bases.forEach(base => {
            avgBaseDistance += this.getDistance(wrist, base);
        });
        avgBaseDistance /= bases.length;

        return avgDistance < avgBaseDistance * 1.3;
    }

    getDistance(point1, point2) {
        const dx = point1.x - point2.x;
        const dy = point1.y - point2.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    getHandCenter(landmarks) {
        if (!landmarks || landmarks.length === 0) return { x: 0, y: 0 };

        const points = landmarks.slice(0, 5);
        let avgX = 0, avgY = 0;

        points.forEach(p => {
            avgX += p.x;
            avgY += p.y;
        });

        return {
            x: avgX / points.length,
            y: avgY / points.length
        };
    }

    drawVideo(results) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        if (results.multiHandLandmarks) {
            this.ctx.save();
            this.ctx.translate(this.canvas.width, 0);
            this.ctx.scale(-1, 1);
            
            const scaleX = this.canvas.width;
            const scaleY = this.canvas.height;

            results.multiHandLandmarks.forEach((landmarks) => {
                this.drawHandOnCanvas(this.ctx, landmarks, scaleX, scaleY);
            });
            
            this.ctx.restore();
        }
    }

    drawMainHands(results) {
        if (!this.mainCtx) return;
        
        this.mainCtx.clearRect(0, 0, this.mainCanvas.width, this.mainCanvas.height);

        if (results.multiHandLandmarks) {
            this.mainCtx.save();
            this.mainCtx.translate(this.mainCanvas.width, 0);
            this.mainCtx.scale(-1, 1);
            
            const scaleX = this.mainCanvas.width;
            const scaleY = this.mainCanvas.height;

            results.multiHandLandmarks.forEach((landmarks) => {
                this.drawHandOnCanvas(this.mainCtx, landmarks, scaleX, scaleY);
            });
            
            this.mainCtx.restore();
        }
    }

    drawHandOnCanvas(ctx, landmarks, scaleX, scaleY) {
        const connections = [
            [0, 1], [1, 2], [2, 3], [3, 4],
            [0, 5], [5, 6], [6, 7], [7, 8],
            [0, 9], [9, 10], [10, 11], [11, 12],
            [0, 13], [13, 14], [14, 15], [15, 16],
            [0, 17], [17, 18], [18, 19], [19, 20]
        ];

        connections.forEach(([start, end]) => {
            const startPoint = landmarks[start];
            const endPoint = landmarks[end];

            ctx.beginPath();
            ctx.moveTo(startPoint.x * scaleX, startPoint.y * scaleY);
            ctx.lineTo(endPoint.x * scaleX, endPoint.y * scaleY);
            ctx.strokeStyle = '#00ffff';
            ctx.lineWidth = 3;
            ctx.shadowColor = '#00ffff';
            ctx.shadowBlur = 15;
            ctx.stroke();
            ctx.shadowBlur = 0;
        });

        landmarks.forEach((landmark, index) => {
            const x = landmark.x * scaleX;
            const y = landmark.y * scaleY;

            ctx.beginPath();
            ctx.arc(x, y, 6, 0, Math.PI * 2);
            ctx.fillStyle = index === 0 ? '#ff6b00' : '#ff00ff';
            ctx.shadowColor = index === 0 ? '#ff6b00' : '#ff00ff';
            ctx.shadowBlur = 12;
            ctx.fill();
            ctx.shadowBlur = 0;
        });
    }

    getHandPosition(isLeft = true) {
        return isLeft ? this.leftHandPosition : this.rightHandPosition;
    }

    isBothFists() {
        return this.isFistLeft && this.isFistRight;
    }

    destroy() {
        if (this.video?.srcObject) {
            this.video.srcObject.getTracks().forEach(track => track.stop());
        }
        if (this.hands) {
            this.hands.close();
        }
        if (this.mainCanvas && this.mainCanvas.parentNode) {
            this.mainCanvas.parentNode.removeChild(this.mainCanvas);
        }
        this.initialized = false;
    }
}