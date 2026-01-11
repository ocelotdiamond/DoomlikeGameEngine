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

    pos = new Vec2(0, 0);
    zoom = 10;

    ZOOM_SCALE_FACTOR = Math.pow(0.75, 0.01);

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

    colors = [];

    /**
     * @param {HTMLCanvasElement} canvas 
     */
    constructor(canvas = document.querySelector('canvas')) {
        this.canvas = canvas;
        this.context = canvas.getContext('2d');

        window.addEventListener('resize', this.onResize.bind(this));

        this.onResize();

        for (let i = 0; i < 20; i++) {
            this.colors.push([]);
            for (let j = 0; j < 20; j++) {
                const letters = '0123456789ABCDEF';
                let str = '#';
                for (let k = 0; k < 6; k++) {
                    str += letters.charAt(Math.floor(letters.length * Math.random()));
                }
                this.colors[i].push(str);
            }
        }

        const moveMode = new EditorMoveMode(this, this.modes.length);
        this.modes.push(moveMode);
        moveMode.enable();
        this.activeMode = moveMode;
        this.modes.push(new EditorMakeMode(this, this.modes.length));
        this.modes.push(new EditorEditMode(this, this.modes.length));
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

        const modeTextColor = '#191923';
        const editorBackgroundColor = '#242530';
        const taskbarColor = '#3c3d49';
        const taskbarTextColor = '#666b75';

        // Clear
        ctx.fillStyle = editorBackgroundColor;
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        const cameraMatrix = this.getCameraMatrix();
        const flipMatrix = this.getFlipMatrix();

        for (let i = 0; i < 20; i++) {
            for (let j = 0; j < 20; j++) {
                const rect = new Rect(i * 10, j * 10, 5, 5);
                rect.multiply(cameraMatrix);
                ctx.fillStyle = this.colors[i][j];
                ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
            }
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

        ctx.fillStyle = taskbarColor;
        this.rect(new Rect(0, 0, this.canvas.width - rightOffset + this.taskbarOverdraw, this.taskbarHeight), flipMatrix);

        const modeText = ' ' + this.activeMode.name.toUpperCase() + ' [' + this.activeMode.key.toUpperCase() + ']  ';


        for (let i = 0; i < components.length; i++) {
            const x = this.canvas.width - rightOffset;
            const component = components[i];
            ctx.fillStyle = taskbarColor;
            this.rect(new Rect(x, 0, component.maxWidth + this.taskbarOverdraw, this.taskbarHeight), flipMatrix);
            ctx.fillStyle = taskbarTextColor;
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
        ctx.fillStyle = modeTextColor;
        this.text(this.taskbarTextOffset.copy(), modeText, fontSize, flipMatrix);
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
}

class EditorMoveMode extends EditorMode {
    minZoom = 0.1;
    maxZoom = 1000;

    maxPreciseDistance = 1000000;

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
            const scale = Math.min(Math.max(this.minZoom, startingScale * editor.zoom), this.maxZoom) / editor.zoom;
            const mouseVector = editor.getWorldMouseVector();

            const transformMatrix = Mat3.getTranslation(mouseVector.x, mouseVector.y)
                .dilate(1 / scale, 1 / scale)
                .translate(-mouseVector.x, -mouseVector.y);

            editor.pos.multiplyM3(transformMatrix);

            editor.zoom *= scale;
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
        const cursorPosSize = this.editor.measureText(' 100000.00, 100000.00 ', fontSize, matrix).width;

        const zoomMaxText = ' ' + this.maxZoom / this.minZoom + '% ';

        const zoomText = (Math.round(this.editor.zoom / this.minZoom) + '% ').padStart(zoomMaxText.length, ' ');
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