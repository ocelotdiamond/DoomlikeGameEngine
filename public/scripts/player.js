class Player {
    /**
     * @type {Vec3}
     */
    position;
    /**
     * @type {Vec2}
     */
    rotation;
    /**
     * @type {number}
     */
    fov;
    /**
     * @type {number}
     */
    editorMoveSpeed;
    /**
     * @type {number}
     */
    cameraTurningSpeed;
    /**
     * @type {number}
     */
    nearPlane;
    /**
     * @type {number}
     */
    farPlane;
    
    constructor() {
        this.resetPlayer();
    }

    // TODO: Change this to load settings from localStorage
    resetPlayer() {
        this.position = new Vec3(0, 0, 0);
        this.rotation = new Vec2(0, 0);
        this.fov = 0.5 * Math.PI;
        this.editorMoveSpeed = 0.005;
        this.cameraTurningSpeed = 0.0075;
        this.nearPlane = 0.01;
        this.farPlane = 100;
    }

    /**
     * @returns {Mat4}
     */
    getCameraPerspectiveMatrix() {
        return Mat4.getPerspective(this.fov, Canvas.aspectRatio, this.nearPlane, this.farPlane)
            .rotateX(this.rotation.x)
            .rotateY(this.rotation.y)
            .translate(this.position.x, this.position.y, this.position.z)
    }

    /**
     * @param {number} deltaTime 
     */
    update(deltaTime) {
        const mouseDx = Mouse.dx;
        const mouseDy = Mouse.dy;

        if (Mouse.locked) {
            const movementSpeed = this.editorMoveSpeed * deltaTime;

            const halfPI = Math.PI * 0.5;
            const twoPI = Math.PI * 2;

            const sinRot = Math.sin(this.rotation.y);
            const cosRot = Math.cos(this.rotation.y);

            if (Keys.w) {
                this.position.z += movementSpeed * cosRot;
                this.position.x -= movementSpeed * sinRot;
            }
            if (Keys.s) {
                this.position.z -= movementSpeed * cosRot;
                this.position.x += movementSpeed * sinRot;
            }
            if (Keys.a) {
                this.position.x += movementSpeed * cosRot;
                this.position.z += movementSpeed * sinRot;
            }
            if (Keys.d) {
                this.position.x -= movementSpeed * cosRot;
                this.position.z -= movementSpeed * sinRot;
            }
            if (Keys[' ']) {
                this.position.y -= movementSpeed;
            }
            if (Keys.shift) {
                this.position.y += movementSpeed;
            }

            this.rotation.x = Math.min(Math.max(this.rotation.x + mouseDy * this.cameraTurningSpeed, -halfPI), halfPI);
            this.rotation.y = ((this.rotation.y + mouseDx * this.cameraTurningSpeed) % twoPI + twoPI) % twoPI;
        }
    }
}