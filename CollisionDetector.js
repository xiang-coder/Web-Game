class CollisionDetector {
    constructor(handTracker, objectManager) {
        this.handTracker = handTracker;
        this.objectManager = objectManager;
        this.onCollision = null;
        this.detectionInterval = null;
    }

    startDetection() {
        if (this.detectionInterval) {
            clearInterval(this.detectionInterval);
        }

        this.detectionInterval = setInterval(() => {
            this.detect();
        }, 50);
    }

    stopDetection() {
        if (this.detectionInterval) {
            clearInterval(this.detectionInterval);
            this.detectionInterval = null;
        }
    }

    detect() {
        if (!this.handTracker.isBothFists()) {
            return;
        }

        const leftHand = this.handTracker.getHandPosition(true);
        const rightHand = this.handTracker.getHandPosition(false);

        const objects = this.objectManager.getObjects();
        
        for (const obj of objects) {
            if (obj.destroyed) continue;

            const screenPos = this.objectManager.getObjectScreenPosition(obj);
            
            const handCenterX = (leftHand.x + rightHand.x) / 2 * window.innerWidth;
            const handCenterY = (leftHand.y + rightHand.y) / 2 * window.innerHeight;

            const distance = this.getDistance(
                { x: handCenterX, y: handCenterY },
                { x: screenPos.x, y: screenPos.y }
            );

            const hitboxSize = 100;
            
            if (distance < hitboxSize) {
                if (this.onCollision) {
                    this.onCollision(obj);
                }
                return;
            }
        }
    }

    getDistance(point1, point2) {
        const dx = point1.x - point2.x;
        const dy = point1.y - point2.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    destroy() {
        this.stopDetection();
        this.handTracker = null;
        this.objectManager = null;
    }
}