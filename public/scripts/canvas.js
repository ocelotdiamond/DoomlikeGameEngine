class Canvas {
    /**
     * @type {HTMLCanvasElement}
     */
    static canvas = null;
    /**
     * @type {WebGL2RenderingContext}
     */
    static gl = null;
    /**
     * @type {number} xResolution / yResolution
     */
    static aspectRatio = 16 / 9;
    /**
     * @type {number} The multiplier to go from `canvas units` to pixels
     */
    static scale = 0;

    /**
     * @param {HTMLCanvasElement} canvas 
     */
    static init(canvas = document.querySelector('canvas')) {
        this.canvas = canvas;
        this.gl = this.canvas.getContext('webgl2');

        if (!this.gl) {
            throw new Error('WebGL2 Failed to initialize!');
        }

        window.addEventListener('resize', this.onResize.bind(this));

        this.onResize();
    }

    static onResize() {
        const parent = this.canvas.parentElement;
        this.scale = Math.min(parent.clientWidth / this.aspectRatio, parent.clientHeight);

        this.canvas.width = this.scale * this.aspectRatio;
        this.canvas.height = this.scale;

        if (this.gl) {
            this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        }
    }

    /**
     * @param {number} type 
     * @param {string} source 
     * @returns {WebGLShader}
     */
    static createShader(type, source) {
        const shader = this.gl.createShader(type);
        this.gl.shaderSource(shader, source);
        this.gl.compileShader(shader);

        const success = this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS);
        if (success) {
            return shader;
        }

        const errorInfo = this.gl.getShaderInfoLog(shader);
        this.gl.deleteShader(shader);
        throw new Error(`Shader compilation failed!\n${errorInfo}`);
    }

    /**
     * @param {WebGLShader} vertexShader 
     * @param {WebGLShader} fragmentShader 
     * @returns {ProgramWrapper}
     */
    static createProgramFromShaders(vertexShader, fragmentShader) {
        const program = this.gl.createProgram();
        this.gl.attachShader(program, vertexShader);
        this.gl.attachShader(program, fragmentShader);
        this.gl.linkProgram(program);

        const success = this.gl.getProgramParameter(program, this.gl.LINK_STATUS);
        if (success) {
            return new ProgramWrapper(this.gl, program);
        }

        const errorInfo = this.gl.getProgramInfoLog(program);
        this.gl.deleteProgram(program);
        throw new Error(`Program linking failed!\n${errorInfo}`);
    }

    /**
     * @param {string} vertexShaderSource 
     * @param {string} fragmentShaderSource 
     * @returns {ProgramWrapper}
     */
    static createProgramFromSources(vertexShaderSource, fragmentShaderSource) {
        return this.createProgramFromShaders(
            this.createShader(this.gl.VERTEX_SHADER, vertexShaderSource),
            this.createShader(this.gl.FRAGMENT_SHADER, fragmentShaderSource)
        );
    }

    /**
     * @param {string} vertexLink 
     * @param {string} fragmentLink 
     * @returns {Promise<ProgramWrapper>}
     */
    static async createProgramFromURLs(vertexLink, fragmentLink) {
        const vertexShaderSource = await (await fetch(vertexLink)).text();
        const fragmentShaderSource = await (await fetch(fragmentLink)).text();
        return this.createProgramFromSources(vertexShaderSource, fragmentShaderSource);
    }

    /**
     * @param {[number, number, number, number]} [color=null] 
     */
    static clear(color = null) {
        if (color) {
            this.gl.clearColor(...color);
        }
        this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);
    }

    /**
     * @param {boolean} [enabled=true] 
     */
    static doDepthTest(enabled = true) {
        if (enabled) {
            this.gl.enable(this.gl.DEPTH_TEST);
        } else {
            this.gl.disable(this.gl.DEPTH_TEST);
        }
    }

    /**
     * @param {boolean} [enabled=true] 
     */
    static doBackfaceCulling(enabled = true) {
        if (enabled) {
            this.gl.enable(this.gl.CULL_FACE);
        } else {
            this.gl.disable(this.gl.CULL_FACE);
        }
    }

    /**
     * @param {boolean} [enabled=true] 
     */
    static doBlending(enabled = true) {
        if (enabled) {
            this.gl.enable(this.gl.BLEND);
        } else {
            this.gl.disable(this.gl.BLEND);
        }
    }

    static setBlendingDefault() {
        this.doBlending();
        this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA);
    }
}

class ProgramWrapper {
    /**
     * @type {WebGL2RenderingContext}
     */
    gl;
    /**
     * @type {WebProgramWrapper}
     */
    program;
    /**
     * @type {Object<string, BufferDataContainer>}
     */
    attributeBuffers = {};
    /**
     * @type {boolean}
     */
    staticDrawChanged = false;
    /**
     * @type {BufferDataContainer[]}
     */
    staticDrawBuffers = [];
    /**
     * @type {BufferDataContainer[]}
     */
    dynamicDrawBuffers = [];
    /**
     * @type {Object<string, WebGLUniformLocation>}
     */
    uniformLocations = {};
    /**
     * @type {WebGLVertexArrayObject}
     */
    vertexArrayObject;

    /**
     * @param {WebGL2RenderingContext} gl 
     * @param {WebProgramWrapper} program 
     */
    constructor(gl, program) {
        this.gl = gl;
        this.program = program;

        this.vertexArrayObject = this.gl.createVertexArray();
    }

    /**
     * @param {string} attributeName
     * @param {boolean} [staticDraw=false]
     * @param {number} [componentCount=undefined] 
     * @param {number} [dataType=undefined] 
     * @returns {BufferDataContainer}
     */
    getBuffer(attributeName, componentCount = NaN, staticDraw = false, dataType = this.gl.FLOAT) {
        const preexistingBuffer = this.attributeBuffers[attributeName];

        if (typeof(preexistingBuffer) !== 'undefined') {
            this.gl.bindBuffer(this.gl.ARRAY_BUFFER, preexistingBuffer.buffer);
            return preexistingBuffer;
        }

        if (!componentCount || !dataType) {
            return null;
        }

        this.gl.bindVertexArray(this.vertexArrayObject);

        const attributeLocation = this.gl.getAttribLocation(this.program, attributeName);
        const buffer = this.gl.createBuffer();
        this.gl.enableVertexAttribArray(attributeLocation);
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, buffer);
        this.gl.vertexAttribPointer(attributeLocation, componentCount, dataType, false, 0, 0);

        let container;

        if (staticDraw) {
            container = new StaticBufferDataContainer(this, componentCount, buffer);
        } else {
            container = new DynamicBufferDataContainer(this, componentCount, buffer);
        }

        this.attributeBuffers[attributeName] = container;

        return container;
    }

    /**
     * @param {string} uniformName 
     * @returns {WebGLUniformLocation}
     */
    getUniformLocation(uniformName) {
        if (typeof(this.uniformLocations[uniformName]) !== 'undefined') {
            return this.uniformLocations[uniformName];
        }

        const location = this.gl.getUniformLocation(this.program, uniformName);
        this.uniformLocations[uniformName] = location;
        return location;
    }

    /**
     * @param {string} uniformName 
     * @param {Mat4} matrix 
     * @param {boolean} [autoUseProgram=false] 
     */
    setUniformM4(uniformName, matrix, autoUseProgram = false) {
        if (autoUseProgram) {
            this.gl.useProgram(this.program);
        }
        this.gl.uniformMatrix4fv(this.getUniformLocation(uniformName), false, matrix);
    }

    /**
     * @returns {number}
     */
    getDrawCount() {
        let count = Number.POSITIVE_INFINITY;

        for (let i = 0; i < this.staticDrawBuffers.length; i++) {
            count = Math.min(count, this.staticDrawBuffers[i].getDrawCount());
        }

        for (let i = 0; i < this.dynamicDrawBuffers.length; i++) {
            count = Math.min(count, this.dynamicDrawBuffers[i].getDrawCount());
        }

        return count;
    }

    /**
     * @param {number} [offset=0] 
     * @param {number} [drawMode=this.gl.TRIANGLES] 
     * @param {boolean} [autoUseProgram=true] 
     */
    draw(autoUseProgram = true, offset = 0, drawMode = this.gl.TRIANGLES) {
        if (autoUseProgram) {
            this.gl.useProgram(this.program);
        }
        this.gl.bindVertexArray(this.vertexArrayObject);
        this.gl.drawArrays(drawMode, offset, this.getDrawCount());
    }

    /**
     * @param {number} [offset=0] 
     * @param {number} [drawMode=this.gl.TRIANGLES] 
     * @param {boolean} [autoUseProgram=true] 
     */
    updateDraw(autoUseProgram = true, offset = 0, drawMode = this.gl.TRIANGLES) {
        for (let i = 0; i < this.dynamicDrawBuffers.length; i++) {
            const buffer = this.dynamicDrawBuffers[i];
            if (buffer.hasUpdated) {
                buffer.updateData();
            }
        }

        if (this.staticDrawChanged) {
            for (let i = 0; i < this.staticDrawBuffers.length; i++) {
                const buffer = this.staticDrawBuffers[i];
                if (buffer.hasUpdated) {
                    buffer.updateData();
                }
            }
        }
        this.draw(autoUseProgram, offset, drawMode);
    }
}

class BufferDataContainer {
    /**
     * @type {number}
     */
    components;
    /**
     * @type {number[]}
     */
    data = [];
    /**
     * @type {WebGLBuffer}
     */
    buffer;
    /**
     * @type {boolean}
     */
    isStatic;
    /**
     * @type {boolean}
     */
    hasUpdated = false;
    /**
     * @type {ProgramWrapper}
     */
    program;

    /** 
     * @param {ProgramWrapper} program 
     * @param {number} components
     * @param {WebGLBuffer} buffer
     * @param {boolean} isStatic 
     */
    constructor(program, components, buffer, isStatic) {
        this.program = program;
        this.components = components;
        this.buffer = buffer;
        this.isStatic = isStatic;
    }

    /**
     * @returns {number}
     */
    getDrawCount() {
        return Math.floor(this.data.length / this.components);
    }

    /**
     * @param {boolean} [autoBind=true] 
     */
    updateData(autoBind = true) {
        const gl = this.program.gl;

        if (autoBind) {
            gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
        }

        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.data), this.isStatic ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW);
        this.hasUpdated = false;
    }

    resetData() {}

    /**
     * @param  {...number} data 
     */
    push(...data) {}
}

class StaticBufferDataContainer extends BufferDataContainer {
    /** 
     * @param {ProgramWrapper} program 
     * @param {number} components
     * @param {WebGLBuffer} buffer
     */
    constructor(program, components, buffer) {
        super(program, components, buffer, true);
        program.staticDrawBuffers.push(this);
    }

    resetData() {
        this.data = [];
        this.hasUpdated = true;
        this.program.staticDrawChanged = true;
    }

    /**
     * @param  {...number} data 
     */
    push(...data) {
        this.data.push(...data);
        this.hasUpdated = true;
        this.program.staticDrawChanged = true;
    }
}

class DynamicBufferDataContainer extends BufferDataContainer {
    /** 
     * @param {ProgramWrapper} program 
     * @param {number} components
     * @param {WebGLBuffer} buffer
     */
    constructor(program, components, buffer) {
        super(program, components, buffer, false);
        program.dynamicDrawBuffers.push(this);
    }

    resetData() {
        this.data = [];
        this.hasUpdated = true;
    }

    /**
     * @param  {...number} data 
     */
    push(...data) {
        this.data.push(...data);
        this.hasUpdated = true;
    }
}