class Keys {
    /**
     * @type {Object.<string, boolean>}
     */
    static #key = {};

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
    }

    /**
     * @param {KeyboardEvent} event 
     */
    static #keyUp(event) {
        const lower = event.key.toLowerCase();
        if (!this.#key[lower]) {return}
        delete this[lower];
        delete this.#key[lower];
    }

    static #unfocus() {
        const keys = Object.keys(this.#key);

        for (let i = 0; i < keys.length; i++) {
            if (this[keys[i]]) {
                delete this[keys[i]];
                delete this.#key[keys[i]];
            }
        }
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
    static element;

    static x = this.defaultXPosition;
    static y = this.defaultYPosition;

    static dx = 0;
    static dy = 0;

    static #state = 0;

    static #requestLock = false;
    static locked = false;

    /**
     * @param {HTMLElement} element 
     */
    static init(element) {
        this.dx = 0;
        this.dy = 0;

        element.addEventListener('mousemove', this.#mouseMove.bind(this));
        element.addEventListener('mousedown', this.#mouseDown.bind(this));
        element.addEventListener('mouseup', this.#mouseUp.bind(this));
        element.addEventListener('blur', this.#unfocus.bind(this));

        document.addEventListener('pointerlockchange', this.#lockChange.bind(this));

        this.element = element;
    }

    /**
     * @param {MouseEvent} event 
     */
    static #mouseMove(event) {
        this.dx += event.movementX;
        this.dy += event.movementY;

        this.x = event.offsetX;
        this.y = event.offsetY;
    }

    /**
     * @param {MouseEvent} event 
     */
    static #mouseDown(event) {
        if (this.#requestLock && !this.locked) {
            this.element.requestPointerLock();
        }
        this.#state |= 1 << event.button;
    }

    /**
     * @param {MouseEvent} event 
     */
    static #mouseUp(event) {
        this.#state &= ~(1 << event.button);
    }

    static #unfocus() {
        this.#state = 0;

        this.dx = 0;
        this.dy = 0;

        this.x = this.defaultXPosition;
        this.y = this.defaultYPosition;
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
    }

    /**
     * @returns {boolean} Is the primary button (generally left mouse) down
     */
    static get primary() {
        return this.#state & this.#PRIMARY_BUTTON_MASK > 0;
    }

    /**
     * @returns {boolean} Is the secondary button (generally right mouse) down
     */
    static get secondary() {
        return this.#state & this.#SECONDARY_BUTTON_MASK > 0;
    }

    /**
     * @returns {boolean} Is the auxiliary button (generally scroll wheel) down
     */
    static get auxiliary() {
        return this.#state & this.#AUXILIARY_BUTTON_MASK > 0;
    }

    /**
     * @returns {[number,number]}
     */
    static update() {
        const arr = [this.dx, this.dy];
        this.dx = 0;
        this.dy = 0;
        return arr;
    }
}