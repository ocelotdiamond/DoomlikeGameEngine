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

Keys.init();