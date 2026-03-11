// This whole file is spaghetti :(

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
     * @type {number}
     */
    pointBorderRadius = 5;
    pointBorderColor = '#ff0000';

    /**
     * @type {number}
     */
    wallLineWidth = 2;
    wallLineColor = '#eeeeee';

    /**
     * @type {EditorLevel}
     */
    level;

    /**
     * @type {number} In world units
     */
    gridWidth = 1000;
    /**
     * @type {number} In world units
     */
    gridHeight = 1000;
    /**
     * @type {number} In world units
     */
    gridPartitionStep = 5;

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

        this.level = new EditorLevel(this.gridWidth, this.gridHeight, this.gridPartitionStep);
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

    /**
     * @param {number} deltaTime 
     */
    update(deltaTime) {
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

        this.activeMode.update(deltaTime);
    }

    drawInterface() {
        const ctx = this.context;

        const flipMatrix = this.getFlipMatrix();
        const cameraMatrix = this.getCameraMatrix();

        // Clear
        ctx.fillStyle = this.palette[1];
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.drawGrid(cameraMatrix, this.gridWidth, this.gridHeight);

        this.level.preDraw(this, cameraMatrix);

        for (let i = 0; i < this.modes.length; i++) {
            this.modes[i].drawScreenElements(cameraMatrix);
        }

        this.level.postDraw(this, cameraMatrix);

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
    gridSteps = [2.5, 5, 10];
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
    gridTextSize = 13;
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
     * @type {number}
     */
    lineDrawEpsilon = 0.0001;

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

        const cameraGridStep = this.getGridStep();

        const zScale = this.gridLineWidth / this.zoom;
        ctx.fillStyle = this.palette[3];

        const minLineX = Math.max(0, Math.floor((worldCameraRect.min.x - this.gridLineWidth) / cameraGridStep) * cameraGridStep);
        const maxLineX = Math.min(width, Math.floor((worldCameraRect.max.x + this.gridLineWidth) / cameraGridStep) * cameraGridStep) + this.lineDrawEpsilon;

        const minLineY = Math.max(0, Math.floor((worldCameraRect.min.y - this.gridLineWidth) / cameraGridStep) * cameraGridStep);
        const maxLineY = Math.min(height, Math.floor((worldCameraRect.max.y + this.gridLineWidth) / cameraGridStep) * cameraGridStep) + this.lineDrawEpsilon;

        const screenBasePos = new Vec2(0, this.taskbarHeight);
        screenBasePos.multiplyM3(worldMatrix);

        let steps = 0;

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
            steps++;
        }

        if (Keys.h && !Keys.last.h) {
            alert(steps);
        }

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

        ctx.lineJoin = 'round';
        ctx.textAlign = 'center';

        ctx.strokeStyle = this.palette[0];
        ctx.lineWidth = this.textOutlineWidth;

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

    getGridStep() {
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

        return cameraGridStep;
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
     * @param {Vec2} [vec=new Vec2(Mouse.x, this.canvas.height - Mouse.y)]
     * @returns {Vec2}
     */
    getWorldMouseVector(vec = new Vec2(Mouse.x, Mouse.y)) {
        vec.y = this.canvas.height - vec.y;
        vec.multiplyScalar(1 / this.zoom);
        vec.add(this.pos);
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

    /**
     * @param {number} deltaTime 
     */
    update(deltaTime) {}

    /**
     * @param {number} fontSize 
     * @returns {EditorTaskbarComponent[]}
     */
    getTaskbarComponents(fontSize) {
        return [];
    }

    /**
     * @param {Mat3} cameraMatrix
     */
    drawScreenElements(cameraMatrix) {}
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

        editor.lineDrawEpsilon = 1 / this.maxZoom;
    }

    /**
     * @param {number} deltaTime
     */
    update(deltaTime) {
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
        const editor = this.editor;
        const worldMouseVector = editor.getWorldMouseVector();
        const matrix = Mat3.identity;

        let precision = Math.max(worldMouseVector.x, worldMouseVector.y) >= this.maxPreciseDistance ? 0 : 2;

        const cursorPosText = ' ' + worldMouseVector.x.toFixed(precision) + ', ' + worldMouseVector.y.toFixed(precision);
        const cursorPosSize = editor.measureText(' -1000.00, -1000.00 ', fontSize, matrix).width;

        const zoomMaxText = ' ' + this.maxZoom / editor.defaultZoom * 100 + '% ';

        const zoomText = (Math.round(editor.zoom / editor.defaultZoom * 100) + '% ').padStart(zoomMaxText.length, ' ');
        const zoomSize = editor.measureText(zoomMaxText, fontSize, matrix).width;

        return [
            new EditorTaskbarComponent(cursorPosText, cursorPosSize),
            new EditorTaskbarComponent(zoomText, zoomSize)
        ];
    }
}

class EditorMakeMode extends EditorMode {
    /**
     * @type {Vec2|null}
     */
    lastPoint = null;

    /**
     * @param {Editor} editor 
     * @param {number} index 
     */
    constructor(editor, index) {
        super(editor, index, 'x', 'make', '#aaec7b');
    }

    /**
     * @param {number} deltaTime
     */
    update(deltaTime) {
        const editor = this.editor;
        const screenRect = new Rect(0, 0, editor.gridWidth, editor.gridHeight);
        const gridDenomination = editor.getGridStep();
        const worldMouseVector = editor.getWorldMouseVector(new Vec2(Mouse.lastMouseDownX, Mouse.lastMouseDownY));
        const snapMouseVector = new Vec2(
            Math.round(worldMouseVector.x / gridDenomination) * gridDenomination,
            Math.round(worldMouseVector.y / gridDenomination) * gridDenomination
        );

        if (Mouse.primary && !Mouse.primaryLast && screenRect.containsPoint(snapMouseVector)) {
            if (this.lastPoint === null) {
                this.lastPoint = snapMouseVector;
            } else {
                if (this.lastPoint.x !== snapMouseVector.x || this.lastPoint.y !== snapMouseVector.y) {
                    editor.level.addLine(new Line2D(this.lastPoint, snapMouseVector));
                }
                this.lastPoint = null;
            }
        }
    }

    /**
     * @param {Mat3} cameraMatrix
     */
    drawScreenElements(cameraMatrix) {
        const editor = this.editor;
        const pointSize = editor.pointBorderRadius / editor.zoom;
        editor.context.fillStyle = editor.pointBorderColor;

        const screenRect = new Rect(0, 0, editor.gridWidth, editor.gridHeight);
        const worldMouseVector = editor.getWorldMouseVector();
        const gridDenomination = editor.getGridStep();
        const snapMouseVector = new Vec2(
            Math.round(worldMouseVector.x / gridDenomination) * gridDenomination,
            Math.round(worldMouseVector.y / gridDenomination) * gridDenomination
        );
        
        if (this.lastPoint !== null) {
            const ctx = editor.context;
            ctx.strokeStyle = editor.wallLineColor;
            ctx.lineWidth = editor.wallLineWidth;
            const startPoint = this.lastPoint.copy();
            const endPoint = snapMouseVector.copy();
            startPoint.multiplyM3(cameraMatrix);
            endPoint.multiplyM3(cameraMatrix);
            ctx.beginPath();
            ctx.moveTo(startPoint.x, startPoint.y);
            ctx.lineTo(endPoint.x, endPoint.y);
            ctx.stroke();

            const pointSize = editor.pointBorderRadius / editor.zoom;
            ctx.fillStyle = editor.pointBorderColor;
            editor.rect(new Rect(
                this.lastPoint.x - pointSize,
                this.lastPoint.y - pointSize,
                pointSize * 2,
                pointSize * 2
            ), cameraMatrix);
        }

        if (this.active && screenRect.containsPoint(snapMouseVector)) {
            editor.rect(new Rect(
                snapMouseVector.x - pointSize,
                snapMouseVector.y - pointSize,
                pointSize * 2,
                pointSize * 2
            ), cameraMatrix);
        }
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

    /**
     * @param {number} deltaTime
     */
    update(deltaTime) {}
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

class EditorLevel {
    /**
     * @type {number}
     */
    width;
    /**
     * @type {number}
     */
    height;
    /**
     * @type {number}
     */
    partitionStep;

    /**
     * @type {EditorWall[]}
     */
    walls = [];
    /**
     * @type {EditorPartition[]}
     */
    partitions;
    /**
     * @type {EditorSector[]}
     */
    sectors = [];
    /**
     * @type {Mesh3D}
     */
    cachedMesh = null;
    /**
     * @type {EditorWall[]}
     */
    modifiedWallQueue = [];

    constructor(width, height, partitionStep) {
        this.width = width;
        this.height = height;
        this.partitionStep = partitionStep;

        const hPartitions = Math.ceil(width / partitionStep);
        const vPartitions = Math.ceil(height / partitionStep);

        this.partitions = new Array(hPartitions * vPartitions);

        for (let y = 0; y < vPartitions; y++) {
            for (let x = 0; x < hPartitions; x++) {
                this.partitions[y * hPartitions + x] = new EditorPartition();
            }
        }
    }

    get mesh() {
        return this.cachedMesh ?? this.getMesh();
    }

    /**
     * @returns {Mesh3D}
     */
    getMesh() {
        const mesh = new Mesh3D([]);

        for (let i = 0; i < this.sectors.length; i++) {
            mesh.combine(this.sectors[i].mesh);
        }

        this.cachedMesh = mesh;

        return mesh;
    }

    /**
     * @param {Sector} sector 
     * @returns {number} Index of new sector
     */
    appendSector(sector) {
        this.cachedMesh = null;
        return this.sectors.push(sector) - 1;
    }

    /**
     * @param {Line2D} line
     */
    addLine(line) {
        const hPartitions = Math.ceil(this.width / this.partitionStep);
        const newLines = [];
        const newLineData = [];
        const lineQueue = [line];

        while (lineQueue.length > 0) {
            const testedLine = lineQueue.pop();
            const regions = testedLine.getIntersectingRegions(this.partitionStep);

            let hit = false;

            for (let i = 0; i < regions.length; i++) {
                const region = regions[i];
                const testWalls = this.partitions[region.y * hPartitions + region.x].walls;

                for (let j = 0; j < testWalls.length; j++) {
                    const testingWall = testWalls[j];
                    const testResults = testingWall.line.combine(testedLine);

                    if (testResults[0].length !== 1 || testResults[1].length !== 1) { // If there is an intersection
                        lineQueue.push(...testResults[1]);

                        if (testResults[0].length > 1) {
                            newLines.push(...testResults[0]);
                            for (let k = 0; k < testResults[0].length; k++) {
                                newLineData.push(testingWall.leftData.copy());
                                newLineData.push(testingWall.rightData.copy());
                            }

                            this.forceRemoveWall(testingWall);
                        }

                        hit = true;
                        break;
                    }
                }

                if (hit) {
                    break;
                }
            }

            if (!hit) {
                newLines.push(testedLine);
                newLineData.push(new EditorWallData());
                newLineData.push(new EditorWallData());
            }
        }

        for (let i = 0; i < newLines.length; i++) {
            this.forceAddLine(newLines[i], newLineData[i * 2], newLineData[i * 2 + 1]);
        }
    }

    /**
     * @param {Line2D} line
     * @param {EditorWallData} forwardWallData 
     * @param {EditorWallData} backwardWallData 
     */
    forceAddLine(line, forwardWallData, backwardWallData) {
        const startPartition = this.getPartition(line.point1.x, line.point1.y);
        const endPartition = this.getPartition(line.point2.x, line.point2.y);

        if (startPartition === null || endPartition === null) {
            return;
        }

        let start = null;
        let end = null;

        for (let i = 0; i < startPartition.walls.length; i++) {
            const testWall = startPartition.walls[i];

            if (testWall.start.pos.equals(line.point1)) {
                start = testWall.start;
            } else if (testWall.end.pos.equals(line.point1)) {
                start = testWall.end;
            }
        }

        if (start === null) {
            start = new EditorPoint(line.point1);
        }

        for (let i = 0; i < endPartition.walls.length; i++) {
            const testWall = endPartition.walls[i];

            if (testWall.start.pos.equals(line.point2)) {
                end = testWall.start;
            } else if (testWall.end.pos.equals(line.point2)) {
                end = testWall.end;
            }
        }

        if (end === null) {
            end = new EditorPoint(line.point2);
        }

        const wall = new EditorWall(start, end, forwardWallData, backwardWallData, this.walls.length);
        const regions = line.getIntersectingRegions(this.partitionStep);

        const hPartitions = Math.ceil(this.width / this.partitionStep);

        for (let i = 0; i < regions.length; i++) {
            const region = regions[i];
            this.partitions[region.y * hPartitions + region.x].walls.push(wall);
        }

        this.walls.push(wall);
    }

    /**
     * @param {EditorWall} wall Must be the same wall object
     */
    removeWall(wall) {
        // this.modifiedSectorQueue.push(wall.leftSector);
        // this.modifiedSectorQueue.push(wall.rightSector);
        this.forceRemoveWall(wall);
    }

    /**
     * @param {EditorWall} wall Must be the same wall object
     */
    forceRemoveWall(wall) {
        const regions = wall.line.getIntersectingRegions(this.partitionStep);

        const hPartitions = Math.ceil(this.width / this.partitionStep);

        for (let i = 0; i < regions.length; i++) {
            const region = regions[i];
            const partition = this.partitions[region.y * hPartitions + region.x];

            for (let j = 0; j < partition.walls.length; j++) {
                if (partition.walls[j] === wall) {
                    partition.walls.splice(j, 1);
                    break;
                }
            }
        }

        for (let i = 0; i < wall.start.walls.length; i++) {
            if (wall.start.walls[i] === wall) {
                wall.start.walls.splice(i, 1);
                break;
            }
        }

        for (let i = 0; i < wall.end.walls.length; i++) {
            if (wall.end.walls[i] === wall) {
                wall.end.walls.splice(i, 1);
                break;
            }
        }

        // Exchange it with the last element and delete it
        // There is no large loop, so it should hopefully be faster for larger levels
        const swap = this.walls.pop();
        if (swap.index === wall.index) {
            return
        }
        swap.index = wall.index;
        this.walls[wall.index] = swap;
    }

    /**
     * @param {Editor} editor
     * @param {Mat4} cameraMatrix
     */
    preDraw(editor, cameraMatrix) {
        const ctx = editor.context;
        ctx.lineWidth = editor.wallLineWidth;
        ctx.strokeStyle = editor.wallLineColor;
        for (let i = 0; i < this.walls.length; i++) {
            const wall = this.walls[i];
            const startPoint = wall.start.pos.copy();
            const endPoint = wall.end.pos.copy();
            startPoint.multiplyM3(cameraMatrix);
            endPoint.multiplyM3(cameraMatrix);
            ctx.beginPath();
            ctx.moveTo(startPoint.x, startPoint.y);
            ctx.lineTo(endPoint.x, endPoint.y);
            ctx.stroke();
        }
    }

    /**
     * @param {Editor} editor
     * @param {Mat4} cameraMatrix
     */
    postDraw(editor, cameraMatrix) {
        const pointSize = editor.pointBorderRadius / editor.zoom;
        editor.context.fillStyle = editor.pointBorderColor;
        for (let i = 0; i < this.walls.length; i++) {
            const start = this.walls[i].start.pos;
            editor.rect(new Rect(
                start.x - pointSize,
                start.y - pointSize,
                pointSize * 2,
                pointSize * 2
            ), cameraMatrix);
            const end = this.walls[i].end.pos;
            editor.rect(new Rect(
                end.x - pointSize,
                end.y - pointSize,
                pointSize * 2,
                pointSize * 2
            ), cameraMatrix);
        }
    }

    /**
     * @param {number} x 
     * @param {number} y 
     * @returns {EditorPartition|null}
     */
    getPartition(x, y) {
        const iPartitionStep = 1 / this.partitionStep;

        x = Math.floor(x * iPartitionStep);
        y = Math.floor(y * iPartitionStep);

        const hPartitions = Math.ceil(this.width * iPartitionStep);
        const vPartitions = Math.ceil(this.height * iPartitionStep);

        if (x < 0 || y < 0 || x >= hPartitions || y >= vPartitions) {
            return null;
        }

        return this.partitions[y * hPartitions + x];
    }
}

class EditorSector {
    /**
     * @type {number}
     */
    floorHeight;
    /**
     * @type {number}
     */
    ceilingHeight;
    /**
     * @type {EditorWall[]}
     */
    walls;
    /**
     * @type {Polygon}
     */
    floor;
    /**
     * @type {boolean}
     */
    markedForDeletion = false;
    /**
     * @type {Mesh3D|null}
     */
    cachedMesh = null;

    /**
     * @param {number} floorHeight 
     * @param {number} ceilingHeight 
     * @param {EditorWall[]} wallGeometry 
     * @param {Polygon} floorGeometry 
     */
    constructor(floorHeight, ceilingHeight, wallGeometry, floorGeometry) {
        this.floorHeight = floorHeight;
        this.ceilingHeight = ceilingHeight;
        this.walls = wallGeometry;
        this.floorGeometry = floorGeometry;
    }

    get mesh() {
        return this.cachedMesh ?? this.getMesh();
    }

    /**
     * @returns {Mesh3D}
     */
    getMesh() {
        const mesh = new Mesh3D([]);

        return mesh;
    }
}

class EditorPartition {
    /**
     * @type {EditorWall[]}
     */
    walls = [];
}

class EditorPoint {
    /**
     * @type {Vec2}
     */
    pos;
    /**
     * @type {EditorWall[]}
     */
    walls = [];
    
    /**
     * @param {Vec2} pos
     */
    constructor(pos) {
        this.pos = pos;
    }
}

class EditorWall {
    /**
     * @type {EditorPoint}
     */
    start;
    /**
     * @type {EditorPoint}
     */
    end;
    /**
     * @type {EditorWallData} Data for the counterclockwise facing side
     */
    leftData;
    /**
     * @type {EditorWallData} Data for the clockwise facing side
     */
    rightData;
    /**
     * @type {EditorSector} Sector for the counterclockwise facing side
     */
    leftSector = null;
    /**
     * @type {EditorSector} Sector for the clockwise facing side
     */
    rightSector = null;
    /**
     * @type {number}
     */
    index;

    /**
     * @param {EditorPoint} start
     * @param {EditorPoint} end
     * @param {EditorWallData} leftData
     * @param {EditorWallData} rightData
     * @param {number} index 
     */
    constructor(start, end, leftData, rightData, index) {
        this.start = start;
        this.end = end;

        this.leftData = leftData;
        this.rightData = rightData;

        this.index = index;

        start.walls.push(this);
        end.walls.push(this);
    }

    get line() {
        return new Line2D(this.start.pos, this.end.pos);
    }

    /**
     * @param {number} clockwise Effectively changes the 'clockwise-ness'. `1` -> counterclockwise, `-1` -> clockwise
     * @param {EditorPoint} origin Either `this.start` or `this.end`
     * @returns {[EditorWall,boolean]} [The adjacent wall; If the adjacent wall has the same polarity as this wall]
     */
    getAdjacency(clockwise, origin) {
        const isStart = origin === this.start;
        const opposite = isStart ? this.end : this.start;
        const reference = Math.atan2(opposite.pos.y - origin.pos.y, opposite.pos.x - origin.pos.x);
        const base = clockwise * Math.PI * 2;

        let index = -1;
        let closest = Number.POSITIVE_INFINITY;
        let samePolarity = false;

        for (let i = 0; i < this.start.walls.length; i++) {
            const wall = origin.walls[i];
            const startAtOrigin = wall.start === origin;
            const isPolaritySame = startAtOrigin !== isStart;
            const other = startAtOrigin ? wall.end : wall.start;
            const angle = clockwise * MathUtils.mod(Math.atan2(other.pos.y - this.start.pos.y, other.pos.x - this.start.pos.x) - reference, base);

            if (angle > 0 && angle < closest) {
                samePolarity = isPolaritySame;
                closest = angle;
                index = i;
            }
        }

        return [(index === -1 ? this : origin.walls[index]), samePolarity];
    }

    /**
     * @returns {[EditorWall,boolean]} [The adjacent wall; If the adjacent wall has the same polarity as this wall]
     */
    getStartCounterclockwiseAdjacent() {
        return this.getAdjacency(1, this.start);
    }

    /**
     * @returns {[EditorWall,boolean]} [The adjacent wall; If the adjacent wall has the same polarity as this wall]
     */
    getStartClockwiseAdjacent() {
        return this.getAdjacency(-1, this.start);
    }

    /**
     * @returns {[EditorWall,boolean]} [The adjacent wall; If the adjacent wall has the same polarity as this wall]
     */
    getEndCounterclockwiseAdjacent() {
        return this.getAdjacency(1, this.end);
    }

    /**
     * @returns {[EditorWall,boolean]} [The adjacent wall; If the adjacent wall has the same polarity as this wall]
     */
    getEndClockwiseAdjacent() {
        return this.getAdjacency(-1, this.end);
    }
}

class EditorWallData {
    // Nothing here yet...

    copy() {
        return new EditorWallData();
    }
}