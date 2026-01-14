class Editor {
    /**
     * @type {HTMLCanvasElement}
     */
    canvas;
    /**
     * @type {CanvasRenderingContext2D}
     */
    context;
    /**
     * @type {boolean} If the canvas should be kept to `aspectRatio`
     */
    limited = false;
    /**
     * @type {number} xResolution / yResolution
     */
    aspectRatio = 16 / 9;
    /**
     * @type {number} The multiplier to go from `canvas units` to pixels
     */
    scale = 0;
    /**
     * @type {boolean}
     */
    enabled = false;

    /**
     * @type {Vec2}
     */
    pos;
    /**
     * @type {number}
     */
    defaultZoom = 100;
    /**
     * @type {number}
     */
    zoom = 1;

    ZOOM_SCALE_FACTOR = Math.pow(0.875, 0.01);

    /**
     * @type {EditorMode[]}
     */
    modes = [];
    /**
     * @type {EditorMode}
     */
    activeMode = null;
    /**
     * @type {number} In pixels
     */
    taskbarHeight = 20;
    /**
     * @type {number} In pixels
     */
    taskbarTextPadding = 2;
    /**
     * @type {number} In pixels
     */
    taskbarArrowLength = 5;
    /**
     * @type {Vec2} In pixels
     */
    taskbarTextOffset = new Vec2(5, 5);
    /**
     * @type {number} In pixels
     */
    taskbarOverdraw = 5;

    palette = [
        '#191923',
        '#242530',
        '#3c3d49',
        '#666b75'
    ];

    /**
     * @param {HTMLCanvasElement} canvas 
     */
    constructor(canvas = document.querySelector('canvas')) {
        this.canvas = canvas;
        this.context = canvas.getContext('2d');

        this.zoom = this.defaultZoom;

        window.addEventListener('resize', this.onResize.bind(this));

        this.onResize();

        const moveMode = new EditorMoveMode(this, this.modes.length);
        this.modes.push(moveMode);
        moveMode.enable();
        this.activeMode = moveMode;
        this.modes.push(new EditorMakeMode(this, this.modes.length));
        this.modes.push(new EditorEditMode(this, this.modes.length));

        this.pos = new Vec2(-this.gridBorder / this.zoom, -(this.gridBorder + this.taskbarHeight) / this.zoom);
    }

    onResize() {
        const parent = this.canvas.parentElement;
        if (this.limited) {
            this.scale = Math.min(parent.clientWidth / this.aspectRatio, parent.clientHeight);

            this.canvas.width = this.scale * this.aspectRatio;
            this.canvas.height = this.scale;
        } else {
            this.canvas.width = parent.clientWidth;
            this.canvas.height = parent.clientHeight;
        }
    }

    update() {
        // State check
        if (!Keys.last['`'] && Keys['`']) {
            this.enabled = !this.enabled;
            if (!this.enabled) {
                this.clear();
                this.activeMode.disable();
                Mouse.element = Canvas.canvas;
                Mouse.lock();
            } else {
                this.activeMode.enable();
                Mouse.element = this.canvas;
                Mouse.unlock();
            }
        }

        if (!this.enabled) {
            return;
        }

        // Do mode swapping
        for (let i = 0; i < this.modes.length; i++) {
            if (i === this.activeMode.index) {
                continue;
            }
            const mode = this.modes[i];
            if (mode.check()) {
                for (let j = 0; j < this.modes.length; j++) {
                    if (j === mode.index) {
                        continue;
                    }
                    this.modes[j].disable();
                }
                this.activeMode = mode;
                break;
            }
        }

        this.activeMode.update();
    }

    drawInterface() {
        const ctx = this.context;

        const flipMatrix = this.getFlipMatrix();
        const cameraMatrix = this.getCameraMatrix();

        // Clear
        ctx.fillStyle = this.palette[1];
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.drawGrid(cameraMatrix, 1000, 1000);
        for (let i = 0; i < this.modes.length; i++) {
            this.modes[i].drawScreenElements();
        }

        // Draw taskbar
        const fontSize = this.taskbarHeight - this.taskbarTextPadding;
        const components = [];
        let rightOffset = 0;

        for (let i = 0; i < this.modes.length; i++) {
            const modeComponents = this.modes[i].getTaskbarComponents(fontSize);
            for (let j = 0; j < modeComponents.length; j++) {
                rightOffset += modeComponents[j].maxWidth;
            }
            components.push(...modeComponents);
        }

        ctx.fillStyle = this.palette[2];
        this.rect(new Rect(0, 0, this.canvas.width - rightOffset + this.taskbarOverdraw, this.taskbarHeight), flipMatrix);

        const modeText = ' ' + this.activeMode.name.toUpperCase() + ' [' + this.activeMode.key.toUpperCase() + ']  ';


        for (let i = 0; i < components.length; i++) {
            const x = this.canvas.width - rightOffset;
            const component = components[i];
            ctx.fillStyle = this.palette[2];
            this.rect(new Rect(x, 0, component.maxWidth + this.taskbarOverdraw, this.taskbarHeight), flipMatrix);
            ctx.fillStyle = this.palette[3];
            this.text(new Vec2(x, this.taskbarTextOffset.y), component.text, fontSize, flipMatrix);
            rightOffset -= component.maxWidth;
        }

        const modeSize = this.measureText(modeText, fontSize, flipMatrix);
        ctx.fillStyle = this.activeMode.color;
        this.poly([
            new Vec2(0, 0),
            new Vec2(modeSize.width, 0),
            new Vec2(modeSize.width + this.taskbarArrowLength, 0.5 * this.taskbarHeight),
            new Vec2(modeSize.width, this.taskbarHeight),
            new Vec2(0, this.taskbarHeight)
        ], flipMatrix);
        ctx.fillStyle = this.palette[0];
        this.text(this.taskbarTextOffset.copy(), modeText, fontSize, flipMatrix);
    }

    /**
     * @type {number[]}
     */
    gridSteps = [2, 5, 10];
    /**
     * @type {number}
     */
    gridMultiplier = 10;
    /**
     * @type {number}
     */
    gridBorder = 20;
    /**
     * @type {number}
     */
    minimumScreenGridSize = 20;
    /**
     * @type {number}
     */
    gridLineWidth = 2;
    /**
     * @type {number}
     */
    subLineOpacity = 1 / 3;
    /**
     * @type {number} In pixels
     */
    gridTextSize = 16;
    /**
     * @type {number} In pixels
     */
    gridTextOffset = 4;
    /**
     * @type {number}
     */
    maximumDecimalPlaces = 8;
    /**
     * @type {number}
     */
    textOutlineWidth = 5;

    /**
     * @param {Mat3} cameraMatrix 
     * @param {number} width
     * @param {number} height
     */
    drawGrid(cameraMatrix, width, height) {
        const ctx = this.context;

        const worldMatrix = this.getInverseCameraMatrix();
        const borderRect = new Rect(
            -this.gridBorder / this.zoom, 
            -this.gridBorder / this.zoom,
            width + this.gridBorder * 2 / this.zoom,
            height + this.gridBorder * 2 / this.zoom
        );
        const worldCameraRect = new Rect(
            0, 0, this.canvas.width, this.canvas.height
        );
        worldCameraRect.multiply(worldMatrix);
        worldCameraRect.abs();

        ctx.fillStyle = this.palette[0];
        this.rect(borderRect.copy(), cameraMatrix);

        const normalizedStep = this.minimumScreenGridSize / this.zoom;
        const power = Math.log(normalizedStep) / Math.log(this.gridMultiplier);
        const minGridStepOrder = Math.pow(this.gridMultiplier, Math.floor(power));

        let cameraGridStep = minGridStepOrder;

        for (let i = 0; i < this.gridSteps.length; i++) {
            const gridStep = this.gridSteps[i];
            if (minGridStepOrder * gridStep > normalizedStep) {
                cameraGridStep *= gridStep;
                break;
            }
        }

        const zScale = this.gridLineWidth / this.zoom;
        ctx.fillStyle = this.palette[3];

        const minLineX = Math.max(0, Math.floor((worldCameraRect.min.x - this.gridLineWidth) / cameraGridStep) * cameraGridStep);
        const maxLineX = Math.min(width, Math.floor((worldCameraRect.max.x + this.gridLineWidth) / cameraGridStep) * cameraGridStep);

        const minLineY = Math.max(0, Math.floor((worldCameraRect.min.y - this.gridLineWidth) / cameraGridStep) * cameraGridStep);
        const maxLineY = Math.min(height, Math.floor((worldCameraRect.max.y + this.gridLineWidth) / cameraGridStep) * cameraGridStep);

        const screenBasePos = new Vec2(0, this.taskbarHeight);
        screenBasePos.multiplyM3(worldMatrix);

        ctx.strokeStyle = this.palette[0];
        ctx.lineWidth = this.textOutlineWidth;

        for (let i = minLineX; i <= maxLineX; i += cameraGridStep) {
            const type = 1 - (Math.round(i / cameraGridStep) % 2);
            ctx.globalAlpha = (1 - this.subLineOpacity) * type + this.subLineOpacity;
            const lineRect = new Rect(
                i-zScale * 0.5,
                0,
                zScale,
                height
            );
            this.rect(lineRect, cameraMatrix);
        }

        // ctx.textBaseline = 'middle';

        for (let i = minLineY; i <= maxLineY; i += cameraGridStep) {
            const type = 1 - (Math.round(i / cameraGridStep) % 2);
            ctx.globalAlpha = (1 - this.subLineOpacity) * type + this.subLineOpacity;
            const lineRect = new Rect(
                0,
                i-zScale * 0.5,
                width,
                zScale
            );
            this.rect(lineRect, cameraMatrix);
        }

        ctx.globalAlpha = 1;

        ctx.textAlign = 'center';

        for (let i = minLineX; i <= maxLineX; i+= cameraGridStep) {
            const type = Math.round(i / cameraGridStep) % 2;
            if (type === 0) {
                const clampedY = Math.max(Math.min(screenBasePos.y + this.gridTextOffset / this.zoom, height), -this.gridTextSize / this.zoom);
                const pos = new Vec2(i, clampedY);
                const str = i.toFixed(this.maximumDecimalPlaces).replace(/\.?0*$/, '');
                this.outlinedText(pos, str, this.gridTextSize / this.zoom, this.textOutlineWidth, cameraMatrix);
            }
        }

        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';

        for (let i = minLineY; i <= maxLineY; i+= cameraGridStep) {
            const type = Math.round(i / cameraGridStep) % 2;
            if (type === 0) {
                const clampedX = Math.max(Math.min(screenBasePos.x + this.gridTextOffset / this.zoom, width), -this.gridTextSize / this.zoom);
                const pos = new Vec2(clampedX, i);
                const str = i.toFixed(this.maximumDecimalPlaces).replace(/\.?0*$/, '');
                this.outlinedText(pos, str, this.gridTextSize / this.zoom, this.textOutlineWidth, cameraMatrix);
            }
        }

        ctx.textBaseline = 'alphabetic';
    }

    /**
     * @returns {Mat3}
     */
    getCameraMatrix() {
        // In reverse order:
        return Mat3.getTranslation(0, this.canvas.height) // Move everything down by a canvas length
            .dilate(this.zoom, -this.zoom) // Scale and flip everything
            .translate(-this.pos.x, -this.pos.y); // Translate to the correct position
    }

    /**
     * @returns {Mat3}
     */
    getInverseCameraMatrix() {
        const inverseZoom = 1 / this.zoom;
        return Mat3.getTranslation(this.pos.x, this.pos.y)
            .dilate(inverseZoom, inverseZoom);
    }

    /**
     * @returns {Mat3}
     */
    getFlipMatrix() {
        // In reverse order:
        return Mat3.getTranslation(0, this.canvas.height) // Move everything down by a canvas length
            .dilate(1, -1) // Flip everything
    }

    /**
     * @returns {Vec2}
     */
    getWorldMouseVector() {
        const vec = new Vec2(Mouse.x, this.canvas.height - Mouse.y);
        vec.multiplyScalar(1 / this.zoom);
        vec.add(editor.pos);
        return vec;
    }

    /**
     * @returns {Vec2}
     */
    getScreenMouseVector() {
        return new Vec2(Mouse.x, this.canvas.height - Mouse.y);
    }

    /**
     * @param {Rect} rect
     * @param {Mat3} cameraMatrix 
     */
    rect(rect, cameraMatrix) {
        rect.multiply(cameraMatrix);

        this.context.fillRect(rect.x, rect.y, rect.w, rect.h);
    }

    /**
     * @param {Vec2[]} points
     * @param {Mat3} cameraMatrix 
     */
    poly(points, cameraMatrix) {
        const ctx = this.context;

        for (let i = 0; i < points.length; i++) {
            points[i].multiplyM3(cameraMatrix);
        }

        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);

        for (let i = 1; i < points.length; i++) {
            ctx.lineTo(points[i].x, points[i].y);
        }

        ctx.closePath();
        ctx.fill();
    }

    /**
     * @param {Vec2} pos 
     * @param {string} str 
     * @param {number} size 
     * @param {Mat3} cameraMatrix 
     */
    text(pos, str, size, cameraMatrix) {
        const ctx = this.context;
        pos.multiplyM3(cameraMatrix);
        ctx.font = 'bold ' + size * cameraMatrix[0] + 'px "Courier New"';
        ctx.fillText(str, pos.x, pos.y);
    }

    /**
     * @param {Vec2} pos 
     * @param {string} str 
     * @param {number} size 
     * @param {number} lineWidth 
     * @param {Mat3} cameraMatrix 
     */
    outlinedText(pos, str, size, lineWidth, cameraMatrix) {
        const ctx = this.context;
        pos.multiplyM3(cameraMatrix);
        ctx.font = 'bold ' + size * cameraMatrix[0] + 'px "Courier New"';
        ctx.lineWidth = lineWidth;
        ctx.strokeText(str, pos.x, pos.y);
        ctx.fillText(str, pos.x, pos.y);
    }

    /**
     * @param {string} str 
     * @param {number} size 
     * @param {Mat3} cameraMatrix 
     * @returns {TextMetrics}
     */
    measureText(str, size, cameraMatrix) {
        const ctx = this.context;
        ctx.font = 'bold ' + size * cameraMatrix[0] + 'px "Courier New"';
        return ctx.measureText(str);
    }

    clear() {
        this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
}

class EditorMode {
    /**
     * @type {Editor}
     */
    editor;
    /**
     * @type {number}
     */
    index;
    /**
     * @type {string}
     */
    key;
    /**
     * @type {string}
     */
    name;
    /**
     * @type {string}
     */
    color;
    /**
     * @type {boolean}
     */
    active = false;

    /**
     * @param {Editor} editor 
     * @param {number} index
     * @param {string} key 
     * @param {string} name 
     * @param {string} color 
     */
    constructor(editor, index, key, name, color) {
        this.editor = editor;
        this.index = index;
        this.key = key;
        this.name = name;
        this.color = color;
    }

    /**
     * @returns {boolean}
     */
    check() {
        if (!Keys.last[this.key] && Keys[this.key]) {
            this.enable();
            return true;
        } else {
            return false;
        }
    }

    enable() {
        this.active = true;
    }

    disable() {
        this.active = false;
    }

    update() {}

    /**
     * @param {number} fontSize 
     * @returns {EditorTaskbarComponent[]}
     */
    getTaskbarComponents(fontSize) {
        return [];
    }

    drawScreenElements() {}
}

class EditorMoveMode extends EditorMode {
    baseZoom = 100;
    minZoom = 1;
    maxZoom = 1000;

    maxPreciseDistance = 10000;

    /**
     * @param {Editor} editor 
     * @param {number} index 
     */
    constructor(editor, index) {
        super(editor, index, 'z', 'move', '#f7ce67');
    }

    update() {
        const editor = this.editor;

        // Zooming
        if (Mouse.scroll !== 0) {
            const startingScale = Math.pow(editor.ZOOM_SCALE_FACTOR, Mouse.scroll);
            const startingZoom = editor.zoom;
            const mouseVector = editor.getWorldMouseVector();
            editor.zoom = Math.min(Math.max(startingScale * startingZoom, this.minZoom), this.maxZoom);
            const scale = editor.zoom / startingZoom;

            const transformMatrix = Mat3.getTranslation(mouseVector.x, mouseVector.y)
                .dilate(1 / scale, 1 / scale)
                .translate(-mouseVector.x, -mouseVector.y);

            editor.pos.multiplyM3(transformMatrix);
        }

        // Panning
        if (Mouse.primary) {
            editor.pos.x -= Mouse.dx / editor.zoom;
            editor.pos.y += Mouse.dy / editor.zoom;
        }
    }

    /**
     * @param {number} fontSize 
     * @returns {EditorTaskbarComponent[]}
     */
    getTaskbarComponents(fontSize) {
        const worldMouseVector = this.editor.getWorldMouseVector();
        const matrix = Mat3.identity;

        let precision = Math.max(worldMouseVector.x, worldMouseVector.y) >= this.maxPreciseDistance ? 0 : 2;

        const cursorPosText = ' ' + worldMouseVector.x.toFixed(precision) + ', ' + worldMouseVector.y.toFixed(precision);
        const cursorPosSize = this.editor.measureText(' -1000.00, -1000.00 ', fontSize, matrix).width;

        const zoomMaxText = ' ' + this.maxZoom / this.editor.defaultZoom * 100 + '% ';

        const zoomText = (Math.round(this.editor.zoom / this.editor.defaultZoom * 100) + '% ').padStart(zoomMaxText.length, ' ');
        const zoomSize = this.editor.measureText(zoomMaxText, fontSize, matrix).width;

        return [
            new EditorTaskbarComponent(cursorPosText, cursorPosSize),
            new EditorTaskbarComponent(zoomText, zoomSize)
        ];
    }
}

class EditorMakeMode extends EditorMode {
    /**
     * @param {Editor} editor 
     * @param {number} index 
     */
    constructor(editor, index) {
        super(editor, index, 'x', 'make', '#aaec7b');
    }

    update() {

    }
}

class EditorEditMode extends EditorMode {
    /**
     * @param {Editor} editor 
     * @param {number} index 
     */
    constructor(editor, index) {
        super(editor, index, 'c', 'edit', '#6fbdd1');
    }

    update() {

    }
}

class EditorTaskbarComponent {
    /**
     * @type {string}
     */
    text;
    /**
     * @type {number}
     */
    maxWidth;

    /**
     * @param {string} text 
     * @param {number} width 
     */
    constructor(text, width) {
        this.text = text;
        this.maxWidth = width;
    }
}