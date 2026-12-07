class Keys {
    /**
     * @type {Object.<string, boolean>}
     */
    static #key = {};
    /**
     * @type {Object.<string, boolean>}
     */
    static last = {};
    /**
     * @type {Object.<string, boolean>}
     */
    static pressed = {};
    /**
     * @type {Object.<string, boolean>}
     */
    static released = {};

    static init() {
        this.#unfocus();

        window.addEventListener('keyup', this.#keyUp.bind(this));
        window.addEventListener('keydown', this.#keyDown.bind(this));
        window.addEventListener('blur', this.#unfocus.bind(this));
    }

    /**
     * @param {KeyboardEvent} event 
     */
    static #keyDown(event) {
        const lower = event.key.toLowerCase();
        this[lower] = true;
        this.#key[lower] = true;
        this.pressed[lower] = true;
    }

    /**
     * @param {KeyboardEvent} event 
     */
    static #keyUp(event) {
        const lower = event.key.toLowerCase();
        if (!this.#key[lower]) {return}
        delete this[lower];
        delete this.#key[lower];
        this.released[lower] = true;
    }

    static #unfocus() {
        const keys = Object.keys(this.#key);

        for (let i = 0; i < keys.length; i++) {
            if (this[keys[i]]) {
                delete this[keys[i]];
            }
        }

        this.released = this.last;

        this.#key = {};
        this.last = {};
    }

    static update() {
        this.released = {};
        this.pressed = {};
        this.last = structuredClone(this.#key);
    }
}

class Mouse {
    // Refer to https://developer.mozilla.org/en-US/docs/Web/API/MouseEvent/button
    static #PRIMARY_BUTTON_MASK = 1;
    static #SECONDARY_BUTTON_MASK = 4;
    static #AUXILIARY_BUTTON_MASK = 2;

    static defaultXPosition = 0;
    static defaultYPosition = 0;

    /**
     * @type {HTMLElement}
     */
    static element = null;

    static x = this.defaultXPosition;
    static y = this.defaultYPosition;

    static dx = 0;
    static dy = 0;
    static scroll = 0;

    static #state = 0;
    static #lastState = 0;

    static #requestLock = false;
    static locked = false;

    /**
     * @param {HTMLElement} element 
     */
    static init(element) {
        this.element = element;

        this.dx = 0;
        this.dy = 0;

        document.addEventListener('mousemove', this.#mouseMove.bind(this));
        document.addEventListener('mousedown', this.#mouseDown.bind(this));
        document.addEventListener('mouseup', this.#mouseUp.bind(this));
        // document.addEventListener('mouseleave', this.#unfocus.bind(this));
        document.addEventListener('wheel', this.#scroll.bind(this));
        document.addEventListener('blur', this.#unfocus.bind(this));

        document.addEventListener('pointerlockchange', this.#lockChange.bind(this));
    }

    /**
     * @param {MouseEvent} event 
     */
    static #mouseMove(event) {
        this.dx += event.movementX;
        this.dy += event.movementY;

        const bcRect = this.element.getBoundingClientRect();

        this.x = event.clientX - bcRect.left;
        this.y = event.clientY - bcRect.top;
    }

    lastMouseDownX = this.defaultXPosition;
    lastMouseDownY = this.defaultYPosition;
    /**
     * @param {MouseEvent} event 
     */
    static #mouseDown(event) {
        if (this.#requestLock && !this.locked) {
            this.element.requestPointerLock();
        }
        this.#state |= 1 << event.button;
        const bcRect = this.element.getBoundingClientRect();
        this.lastMouseDownX = event.clientX - bcRect.left;
        this.lastMouseDownY = event.clientY - bcRect.top;
    }

    lastMouseUpX = this.defaultXPosition;
    lastMouseUpY = this.defaultYPosition;
    /**
     * @param {MouseEvent} event 
     */
    static #mouseUp(event) {
        this.#state &= ~(1 << event.button);
        const bcRect = this.element.getBoundingClientRect();
        this.lastMouseUpX = event.clientX - bcRect.left;
        this.lastMouseUpY = event.clientY - bcRect.top;
    }

    static #unfocus() {
        this.#state = 0;

        this.dx = 0;
        this.dy = 0;

        this.x = this.defaultXPosition;
        this.y = this.defaultYPosition;
    }

    /**
     * @param {WheelEvent} event 
     */
    static #scroll(event) {
        this.scroll += event.deltaY;
    }

    static #lockChange() {
        this.locked = document.pointerLockElement !== null;
    }

    static lock() {
        if (navigator.userActivation.isActive) {
            this.element.requestPointerLock();
        }
        this.#requestLock = true;
    }

    static unlock() {
        if (this.locked) {
            document.exitPointerLock();
        }
        this.#requestLock = false;
    }

    /**
     * @returns {boolean} Is the primary button (generally left mouse) down
     */
    static get primary() {
        return this.#state & this.#PRIMARY_BUTTON_MASK > 0;
    }
    /**
     * @returns {boolean} Was the primary button down last update
     */
    static get primaryLast() {
        return this.#lastState & this.#PRIMARY_BUTTON_MASK > 0;
    }

    /**
     * @returns {boolean} Is the secondary button (generally right mouse) down
     */
    static get secondary() {
        return this.#state & this.#SECONDARY_BUTTON_MASK > 0;
    }
    /**
     * @returns {boolean} Was the secondary button down last update
     */
    static get secondaryLast() {
        return this.#lastState & this.#SECONDARY_BUTTON_MASK > 0;
    }

    /**
     * @returns {boolean} Is the auxiliary button (generally scroll wheel) down
     */
    static get auxiliary() {
        return this.#state & this.#AUXILIARY_BUTTON_MASK > 0;
    }
    /**
     * @returns {boolean} Was the auxiliary button down last update
     */
    static get lastAuxiliary() {
        return this.#lastState & this.#AUXILIARY_BUTTON_MASK > 0;
    }

    static update() {
        this.dx = 0;
        this.dy = 0;
        this.scroll = 0;
        this.#lastState = this.#state;
    }
}