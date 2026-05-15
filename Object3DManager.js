class Object3DManager {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.objects = [];
        this.animationId = null;
        this.onObjectRemoved = null;
        this.onObjectCreated = null;

        this.objectsConfig = [
            { name: 'PPT', color: 0xff8c00, score: 10 },
            { name: 'Excel', color: 0x00ffff, score: 10 },
            { name: 'PDF', color: 0xff0000, score: 10 },
            { name: 'AI', color: 0x0066ff, score: 15 },
            { name: '来我办公室', color: 0xffff00, score: 20 },
            { name: '你怎么睡得着', color: 0x9932cc, score: 25 }
        ];

        this.init();
    }

    init() {
        const container = document.getElementById('three-container');
        
        this.scene = new THREE.Scene();
        
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.z = 5;

        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        container.appendChild(this.renderer.domElement);

        this.animate();

        window.addEventListener('resize', () => this.onWindowResize());
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    createObject() {
        const config = this.objectsConfig[Math.floor(Math.random() * this.objectsConfig.length)];
        
        const geometry = new THREE.BoxGeometry(1.2, 0.5, 0.3);

        const material = new THREE.MeshPhongMaterial({
            color: config.color,
            emissive: config.color,
            emissiveIntensity: 0.3,
            shininess: 100,
            transparent: true,
            opacity: 0.9
        });

        const mesh = new THREE.Mesh(geometry, material);

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 512;
        canvas.height = 256;
        ctx.fillStyle = 'rgba(0, 0, 0, 0)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = '#ffffff';
        const fontSize = config.name.length > 4 ? 36 : 48;
        ctx.font = `bold ${fontSize}px Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(config.name, canvas.width / 2, canvas.height / 2);

        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;
        
        const spriteMaterial = new THREE.SpriteMaterial({ 
            map: texture, 
            transparent: true,
            color: config.color
        });
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.scale.set(1.8, 0.9, 1);
        sprite.position.z = 0.16;
        mesh.add(sprite);

        const startX = (Math.random() - 0.5) * 8;
        mesh.position.set(startX, -4, 0);
        
        const velocityX = (Math.random() - 0.5) * 0.1;
        const velocityY = 0.25 + Math.random() * 0.15;
        const rotationSpeed = (Math.random() - 0.5) * 0.05;

        const objData = {
            mesh,
            config,
            velocityX,
            velocityY,
            rotationSpeed,
            time: 0,
            destroyed: false,
            spriteMaterial: spriteMaterial
        };

        this.scene.add(mesh);
        this.objects.push(objData);

        if (this.onObjectCreated) {
            this.onObjectCreated(objData);
        }

        return objData;
    }

    updateObjects() {
        const gravity = -0.008;

        for (let i = this.objects.length - 1; i >= 0; i--) {
            const obj = this.objects[i];
            
            if (obj.destroyed) {
                this.scene.remove(obj.mesh);
                obj.mesh.geometry.dispose();
                obj.mesh.material.dispose();
                if (obj.spriteMaterial) {
                    obj.spriteMaterial.map.dispose();
                    obj.spriteMaterial.dispose();
                }
                this.objects.splice(i, 1);
                if (this.onObjectRemoved) {
                    this.onObjectRemoved(obj);
                }
                continue;
            }

            obj.velocityY += gravity;
            
            obj.mesh.position.x += obj.velocityX;
            obj.mesh.position.y += obj.velocityY;
            
            obj.mesh.rotation.x += obj.rotationSpeed;
            obj.mesh.rotation.y += obj.rotationSpeed * 0.8;

            obj.time++;

            if (obj.mesh.position.y < -6 || obj.mesh.position.y > 6 ||
                obj.mesh.position.x < -6 || obj.mesh.position.x > 6) {
                this.scene.remove(obj.mesh);
                obj.mesh.geometry.dispose();
                obj.mesh.material.dispose();
                if (obj.spriteMaterial) {
                    obj.spriteMaterial.map.dispose();
                    obj.spriteMaterial.dispose();
                }
                this.objects.splice(i, 1);
                if (this.onObjectRemoved) {
                    this.onObjectRemoved(obj);
                }
            }
        }
    }

    destroyObject(objData) {
        objData.destroyed = true;
    }

    getObjects() {
        return this.objects.filter(obj => !obj.destroyed);
    }

    animate() {
        this.animationId = requestAnimationFrame(() => this.animate());
        
        this.updateObjects();
        this.renderer.render(this.scene, this.camera);
    }

    getObjectScreenPosition(objData) {
        const vector = new THREE.Vector3();
        objData.mesh.getWorldPosition(vector);
        vector.project(this.camera);

        return {
            x: (vector.x * 0.5 + 0.5) * window.innerWidth,
            y: (-vector.y * 0.5 + 0.5) * window.innerHeight,
            z: vector.z
        };
    }

    destroy() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        
        this.objects.forEach(obj => {
            obj.mesh.geometry.dispose();
            obj.mesh.material.dispose();
            if (obj.spriteMaterial) {
                obj.spriteMaterial.map.dispose();
                obj.spriteMaterial.dispose();
            }
            this.scene.remove(obj.mesh);
        });
        
        this.renderer.dispose();
        this.scene = null;
        this.camera = null;
        this.renderer = null;
    }
}