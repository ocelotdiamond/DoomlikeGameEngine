class MathUtils {
    /**
     * @param {number} x 
     * @param {number} base 
     * @returns {number} The modulus of x taken to the specified base
     */
    static mod(x, base) {
        return (x % base + base) % base;
    }

    /**
     * @param {number} value 
     * @param {number} start 
     * @param {number} end 
     * @returns {number} value > start ? (value < end ? value : end) : start
     */
    static clamp(value, start, end) {
        return Math.min(Math.max(value, start), end);
    }
}

class Vec2 {
    /**
     * @type {number}
     */
    x;
    /**
     * @type {number}
     */
    y;

    /**
     * @param {number} x 
     * @param {number} y 
     */
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }

    /**
     * @param {Vec2} vector 
     * @returns {Vec2}
     */
    add(vector) {
        this.x += vector.x;
        this.y += vector.y;
        return this;
    }

    /**
     * @param {Vec2} vector 
     * @returns {Vec2}
     */
    subtract(vector) {
        this.x -= vector.x;
        this.y -= vector.y;
        return this;
    }

    /**
     * @param {Mat2} mat 
     * @returns {Vec2}
     */
    multiply(mat) {
        const v0 = this.x;
        const v1 = this.y;

        this.x = v0 * mat[0] + v1 * mat[2];
        this.y = v0 * mat[1] + v1 * mat[3];

        return this;
    }

    /**
     * @param {Mat3} mat 
     * @returns {Vec2}
     */
    multiplyM3(mat) {
        const v0 = this.x;
        const v1 = this.y;
        
        const iz = 1 / (v0 * mat[2] + v1 * mat[5] + mat[8]);

        this.x = (v0 * mat[0] + v1 * mat[3] + mat[6]) * iz;
        this.y = (v0 * mat[1] + v1 * mat[4] + mat[7]) * iz;

        return this;
    }

    /**
     * @param {Mat4} mat 
     * @returns {Vec3}
     */
    multiplyM4(mat) {
        const v0 = this.x;
        const v1 = this.y;
        
        const iw = 1 / (v0 * mat[3] + v1 * mat[7] + mat[15]);

        const a = (v0 * mat[0] + v1 * mat[4] + mat[12]) * iw;
        const b = (v0 * mat[1] + v1 * mat[5] + mat[13]) * iw;
        const c = (v0 * mat[2] + v1 * mat[6] + mat[14]) * iw;

        return new Vec3(a, b, c);
    }

    /**
     * @param {number} n 
     * @returns {Vec2}
     */
    multiplyScalar(n) {
        this.x *= n;
        this.y *= n;
        return this;
    }

    /**
     * @returns {Vec2}
     */
    normalize() {
        let invSqrt = Math.sqrt(this.x * this.x + this.y * this.y);
        if (invSqrt === 0) {
            this.x = 1;
            this.y = 0;
        } else {
            invSqrt = 1 / invSqrt;
            this.x *= invSqrt;
            this.y *= invSqrt;
        }
        return this;
    }

    /**
     * @returns {Vec2} `Vec2` representing the signs of each component of this vector.
     */
    sign() {
        return new Vec2(Math.sign(this.x), Math.sign(this.y));
    }

    /**
     * @returns {Vec2}
     */
    floor() {
        this.x = Math.floor(this.x);
        this.y = Math.floor(this.y);
        return this;
    }

    /**
     * @returns {Vec2}
     */
    ceil() {
        this.x = Math.ceil(this.x);
        this.y = Math.ceil(this.y);
        return this;
    }

    get sqLength() {
        return this.x * this.x + this.y * this.y;
    }

    get length() {
        return Math.sqrt(this.x * this.x + this.y * this.y);
    }

    /**
     * @param {Vec2} other 
     * @returns {number}
     */
    sqDistance(other) {
        const dx = this.x - other.x;
        const dy = this.y - other.y;
        return dx * dx + dy * dy;
    }

    /**
     * @param {Vec2} other 
     * @returns {number}
     */
    distance(other) {
        const dx = this.x - other.x;
        const dy = this.y - other.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * @param {Vec2} other 
     * @returns {number}
     */
    dot(other) {
        return this.x * other.x + this.y * other.y;
    }

    /**
     * @param {Vec2} other 
     * @returns {boolean}
     */
    equals(other) {
        return this.x === other.x && this.y === other.y;
    }

    /**
     * @returns {Vec2}
     */
    copy() {
        return new Vec2(this.x, this.y);
    }
}

class Vec3 {
    /**
     * @type {number}
     */
    x;
    /**
     * @type {number}
     */
    y;
    /**
     * @type {number}
     */
    z;

    /**
     * @param {number} x 
     * @param {number} y 
     * @param {number} z 
     */
    constructor(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;
    }

    /**
     * @param {Vec3} vector 
     * @returns {Vec3}
     */
    add(vector) {
        this.x += vector.x;
        this.y += vector.y;
        this.z += vector.z;
        return this;
    }

    /**
     * @param {Mat3} mat 
     * @returns {Vec3}
     */
    multiply(mat) {
        const v0 = this.x;
        const v1 = this.y;
        const v2 = this.z;

        this.x = v0 * mat[0] + v1 * mat[3] + v2 * mat[6];
        this.y = v0 * mat[1] + v1 * mat[4] + v2 * mat[7];
        this.z = v0 * mat[2] + v1 * mat[5] + v2 * mat[8];
        
        return this;
    }

    /**
     * @param {Mat4} mat 
     * @returns {Vec3}
     */
    multiplyM4(mat) {
        const v0 = this.x;
        const v1 = this.y;
        const v2 = this.z;

        const iw = 1 / (v0 * mat[3] + v1 * mat[7] + v2 * mat[11] + mat[15]);

        this.x = (v0 * mat[0] + v1 * mat[4] + v2 * mat[8] + mat[12]) * iw;
        this.y = (v0 * mat[1] + v1 * mat[5] + v2 * mat[9] + mat[13]) * iw;
        this.z = (v0 * mat[2] + v1 * mat[6] + v2 * mat[10] + mat[14]) * iw;

        return this;
    }

    /**
     * @param {number} n 
     * @returns {Vec3}
     */
    multiplyScalar(n) {
        this.x *= n;
        this.y *= n;
        this.z *= n;
        return this;
    }

    /**
     * @param {Vec3} other 
     * @returns {boolean}
     */
    equals(other) {
        return this.x === other.x && this.y === other.y && this.z === other.z;
    }

    /**
     * @returns {Vec3}
     */
    copy() {
        return new Vec3(this.x, this.y, this.z);
    }
}

class Vec4 {
    /**
     * @type {number}
     */
    x;
    /**
     * @type {number}
     */
    y;
    /**
     * @type {number}
     */
    z;
    /**
     * @type {number}
     */
    w;

    /**
     * @param {number} x 
     * @param {number} y 
     * @param {number} z 
     * @param {number} w 
     */
    constructor(x, y, z, w) {
        this.x = x;
        this.y = y;
        this.z = z;
        this.w = w;
    }

    /**
     * @param {Vec4} vector 
     * @returns {Vec4}
     */
    add(vector) {
        this.x += vector.x;
        this.y += vector.y;
        this.z += vector.z;
        this.w += vector.w;
        return this;
    }

    /**
     * @param {Mat4} mat 
     * @returns {Vec4}
     */
    multiply(mat) {
        const v0 = this.x;
        const v1 = this.y;
        const v2 = this.z;
        const v3 = this.w;

        this.x = v0 * mat[0] + v1 * mat[4] + v2 * mat[8] + v3 * mat[12];
        this.y = v0 * mat[1] + v1 * mat[5] + v2 * mat[9] + v3 * mat[13];
        this.z = v0 * mat[2] + v1 * mat[6] + v2 * mat[10] + v3 * mat[14];
        this.w = v0 * mat[3] + v1 * mat[7] + v2 * mat[12] + v3 * mat[15];

        return this;
    }

    /**
     * @param {number} n
     * @returns {Vec4}
     */
    multiplyScalar(n) {
        this.x *= n;
        this.y *= n;
        this.z *= n;
        this.w *= n;
        return this;
    }

    /**
     * https://gist.github.com/mjackson/5311256
     * Transforms the current Vec4 from <h, s, v, a>
     * to <r, g, b, a>, assuming h, s, and v are all
     * in the range 0 - 1
     * @returns {Vec4}
     */
    toRGB() {
        const i = Math.floor(this.x * 6);
        const f = this.x * 6 - i;
        const p = this.z * (1 - this.y);
        const q = this.z * (1 - f * this.y);
        const t = this.z * (1 - (1 - f) * this.y);

        switch (i % 6) {
            case 0:
                this.x = this.z;
                this.y = t;
                this.z = p;
                break;
            case 1:
                this.x = q;
                this.y = this.z;
                this.z = p;
                break;
            case 2:
                this.x = p;
                this.y = this.z;
                this.z = t;
                break;
            case 3:
                this.x = p;
                this.y = q;
                this.z = this.z;
                break;
            case 4:
                this.x = t;
                this.y = p;
                this.z = this.z;
                break;
            case 5:
                this.x = this.z;
                this.y = p;
                this.z = q;
                break;
        }

        return this;
    }

    /**
     * https://gist.github.com/mjackson/5311256
     * Transforms the current Vec4 from <r, g, b, a>
     * to <h, s, v, a>, assuming r, g, and b are all
     * in the range 0 - 1
     * @returns {Vec4}
     */
    toHSV() {
        const max = Math.max(this.x, this.y, this.z);
        const min = Math.min(this.x, this.y, this.z);

        const d = max - min;
        const s = max === 0 ? 0 : d / max;

        if (max === min) {
            this.x = 0;
        } else {
            switch (max) {
                case this.x:
                    this.x = ((this.y - this.z) / d + (this.y < this.z ? 6 : 0)) / 6;
                    break;
                case this.y:
                    this.x = ((this.z - this.x) / d + 2) / 6;
                    break;
                case this.z:
                    this.x = ((this.x - this.y) / d + 4) / 6;
                    break;
            }
        }

        this.y = s;
        this.z = max;

        return this;
    }

    /**
     * @param {Vec4} other 
     * @returns {boolean}
     */
    equals(other) {
        return this.x === other.x && this.y === other.y && this.z === other.z && this.w === other.w;
    }

    /**
     * @returns {Vec4}
     */
    copy() {
        return new Vec4(this.x, this.y, this.z, this.w);
    }
}

class Line2D {
    /**
     * @type {Vec2}
     */
    point1;
    /**
     * @type {Vec2}
     */
    point2;

    /**
     * @param {Vec2} p1 
     * @param {Vec2} p2 
     */
    constructor(p1, p2) {
        this.point1 = p1;
        this.point2 = p2;
    }

    /**
     * Derived from https://stackoverflow.com/a/24392281
     * @param {Line2D} other
     * @returns {boolean} 
     */
    intersects(other) {
        const tx1 = this.point1.x;
        const ty1 = this.point1.y;
        const tx2 = this.point2.x;
        const ty2 = this.point2.y;
        const ox1 = other.point1.x;
        const oy1 = other.point1.y;
        const ox2 = other.point2.x;
        const oy2 = other.point2.y;

        const determinant = (tx2 - tx1) * (oy2 - oy1) - (ox2 - ox1) * (ty2 - ty1);

        if (determinant === 0) {
            return this.strictContains(other.point1) || this.strictContains(other.point2);
        }

        const coefficient1 = ((oy2 - oy1) * (ox2 - tx1) + (ox1 - ox2) * (oy2 - ty1)) / determinant;
        const coefficient2 = ((ty1 - ty2) * (ox2 - tx1) + (tx2 - tx1) * (oy2 - ty1)) / determinant;

        return 0 <= coefficient1 && coefficient1 <= 1 && 0 <= coefficient2 && coefficient2 <= 1;
    }

    /**
     * Derived from https://stackoverflow.com/a/24392281
     * @param {Line2D} other
     * @returns {boolean} 
     */
    strictIntersects(other) {
        const tx1 = this.point1.x;
        const ty1 = this.point1.y;
        const tx2 = this.point2.x;
        const ty2 = this.point2.y;
        const ox1 = other.point1.x;
        const oy1 = other.point1.y;
        const ox2 = other.point2.x;
        const oy2 = other.point2.y;

        const determinant = (tx2 - tx1) * (oy2 - oy1) - (ox2 - ox1) * (ty2 - ty1);

        if (determinant === 0) {
            return this.strictContains(other.point1) || this.strictContains(other.point2);
        }

        const coefficient1 = ((oy2 - oy1) * (ox2 - tx1) + (ox1 - ox2) * (oy2 - ty1)) / determinant;
        const coefficient2 = ((ty1 - ty2) * (ox2 - tx1) + (tx2 - tx1) * (oy2 - ty1)) / determinant;

        return 0 < coefficient1 && coefficient1 < 1 && 0 < coefficient2 && coefficient2 < 1;
    }

    /**
     * Derived from https://stackoverflow.com/a/24392281
     * @param {Line2D} other
     * @returns {Vec2|null} 
     */
    getIntersection(other) {
        const tx1 = this.point1.x;
        const ty1 = this.point1.y;
        const tx2 = this.point2.x;
        const ty2 = this.point2.y;
        const ox1 = other.point1.x;
        const oy1 = other.point1.y;
        const ox2 = other.point2.x;
        const oy2 = other.point2.y;

        const determinant = (tx2 - tx1) * (oy2 - oy1) - (ox2 - ox1) * (ty2 - ty1);

        if (determinant === 0) {
            if (this.contains(other.point1) || this.contains(other.point2) || other.contains(this.point1) || other.contains(this.point2)) {
                return new Vec2(NaN, NaN);
            } else {
                return null;
            }
        }

        const coefficient1 = ((oy2 - oy1) * (ox2 - tx1) + (ox1 - ox2) * (oy2 - ty1)) / determinant;
        const coefficient2 = ((ty1 - ty2) * (ox2 - tx1) + (tx2 - tx1) * (oy2 - ty1)) / determinant;

        if (0 <= coefficient1 && coefficient1 <= 1 && 0 <= coefficient2 && coefficient2 <= 1) {
            return new Vec2(tx1 + (tx2 - tx1) * coefficient1, ty1 + (ty2 - ty1) * coefficient1);
        } else {
            return null;
        }
    }

    /**
     * @param {Line2D} other
     * @returns {boolean} 
     */
    isParallel(other) {
        return (this.point2.x - this.point1.x) * (other.point2.y - other.point1.y) === (other.point2.x) * (this.point2.y - this.point1.y);
    }

    /**
     * https://math.stackexchange.com/a/405981 (Though the math is extremely easy to derive by hand)
     * @param {Vec2} vec
     * @returns {boolean} 
     */
    contains(vec) {
        const dx = this.point2.x - this.point1.x;
        const dy = this.point2.y - this.point1.y;

        const dx1 = vec.x - this.point1.x;
        const dy1 = vec.y - this.point1.y;
        const dx2 = this.point2.x - vec.x;
        const dy2 = this.point2.y - vec.y;

        const dotToVec = dx1 * dx + dy1 * dy;
        const referenceDot = dx * dx + dy * dy;

        return dy1 * dx2 === dx1 * dy2 && dotToVec <= referenceDot && dotToVec >= 0;
    }

    /**
     * Same as `contains()`, except excludes points on vertexes
     * @param {Vec2} vec
     * @returns {boolean} 
     */
    strictContains(vec) {
        const dx = this.point2.x - this.point1.x;
        const dy = this.point2.y - this.point1.y;

        const dx1 = vec.x - this.point1.x;
        const dy1 = vec.y - this.point1.y;
        const dx2 = this.point2.x - vec.x;
        const dy2 = this.point2.y - vec.y;

        const dotToVec = dx1 * dx + dy1 * dy;
        const referenceDot = dx * dx + dy * dy;

        return dy1 * dx2 === dx1 * dy2 && dotToVec < referenceDot && dotToVec > 0;
    }

    /**
     * @param {number} startZ
     * @param {number} endZ
     * @returns {Mesh3D}
     */
    extrude(startZ, endZ) {
        const p00 = new Vec3(this.point1.x, this.point1.y, startZ);
        const p10 = new Vec3(this.point2.x, this.point2.y, startZ);
        const p01 = new Vec3(this.point1.x, this.point1.y, endZ);
        const p11 = new Vec3(this.point2.x, this.point2.y, endZ);

        return new Mesh3D([
            new Triangle3D(p00, p01, p10.copy()),
            new Triangle3D(p10, p01.copy(), p11)
        ]);
    }

    /**
     * Takes two lines that may intersect, and returns two lists of lines that cover the same area, but only intersect at their vertexes.
     * Warning: This function is *not* symmetrical! It will prioritize `this` when defining which lines get divided into what.
     * @param {Line2D} other 
     * @returns {[Line2D[], Line2D[]]} [List of segments of the this line, List of segments of other line]
     */
    combine(other) {
        const intersection = this.getIntersection(other);

        if (intersection === null) {
            return [[this], [other]];
        }

        // Is colinear
        if (isNaN(intersection.x)) { // x and y should either both be NaN or not NaN, so doing multiple checks *shouldn't* matter
            const reference = new Vec2(this.point2.x - this.point1.x, this.point2.y - this.point1.y);
            const oP1 = new Vec2(other.point1.x - this.point1.x, other.point1.y - this.point1.y);
            const oP2 = new Vec2(other.point2.x - this.point1.x, other.point2.y - this.point1.y);

            const dotReference = reference.dot(reference);
            let dotP1 = reference.dot(oP1);
            let dotP2 = reference.dot(oP2);
            let swap = false;

            if (dotP1 > dotP2) {
                swap = true;

                const tempDot = dotP1;
                dotP1 = dotP2;
                dotP2 = tempDot;
                
                const tempVec = other.point1;
                other.point1 = other.point2;
                other.point2 = tempVec;
            }

            let returnValue = null;

            // Could just run a sorting algorithm on the points, but it seems to be less work to just write it out manually

            if (dotP2 <= 0 || dotP1 >= dotReference) { // No intersection
                returnValue = [[this], [other]]
            } else if (dotP1 < 0 && dotP2 < dotReference) { // `other` starts before `this` starts, and ends before it ends
                returnValue = [[new Line2D(this.point1, other.point2.copy()), new Line2D(other.point2, this.point2)], [new Line2D(other.point1, this.point1.copy())]];
            } else if (dotP1 === 0 && dotP2 < dotReference) { // `other` starts at the same place, but ends before `this`
                returnValue = [[new Line2D(this.point1, other.point2.copy()), new Line2D(other.point2, this.point2)], []];
            } else if (dotP1 > 0 && dotP2 < dotReference) { // `other` is within `this`
                returnValue = [[new Line2D(this.point1, other.point1.copy()), new Line2D(other.point2.copy(), this.point2)], [other]];
            } else if (dotP1 < 0 && dotP2 === dotReference) { // `other` starts before `this`, but ends at the same place
                returnValue = [[this], [new Line2D(other.point1, this.point1.copy())]];
            } else if (dotP1 === 0 && dotP2 === dotReference) { // `other` is equivalent to `this`
                returnValue = [[this], []];
            } else if (dotP1 > 0 && dotP2 === dotReference) { // `this` starts before `other`, but ends at the same place
                returnValue = [[new Line2D(this.point1, other.point1.copy()), new Line2D(other.point1, this.point2)], []];
            } else if (dotP1 < 0 && dotP2 > dotReference) { // `this` is within `other`
                returnValue = [[this], [new Line2D(other.point1, this.point1.copy()), new Line2D(this.point2.copy(), other.point2)]];
            } else if (dotP1 === 0 && dotP2 > dotReference) { // `other` ends after `this`, but starts at the same place
                returnValue = [[this], [new Line2D(this.point2.copy(), other.point2)]];
            } else if (dotP1 > 0 && dotP2 > dotReference) { // `this` starts before `other` starts, and ends before it ends
                returnValue = [[new Line2D(this.point1, other.point1.copy()), new Line2D(other.point1, this.point2.copy())], [new Line2D(this.point2, other.point2)]];
            } else { // Lines come after each other
                returnValue = [[this], [other]];
            }

            if (swap) {
                const tempVec = other.point1;
                other.point1 = other.point2;
                other.point2 = tempVec;
            }

            return returnValue;
        } else {
            if (intersection.equals(this.point1) || intersection.equals(this.point2)) {
                if (intersection.equals(other.point1) || intersection.equals(other.point2)) {
                    return [[this], [other]];
                }
                return [[this], [new Line2D(other.point1, intersection.copy()), new Line2D(intersection, other.point2)]];
            } else if (intersection.equals(other.point1) || intersection.equals(other.point2)) {
                return [[new Line2D(this.point1, intersection.copy()), new Line2D(intersection, this.point2)], [other]];
            } else {
                return [
                    [new Line2D(this.point1, intersection.copy()), new Line2D(intersection.copy(), this.point2)],
                    [new Line2D(other.point1, intersection.copy()), new Line2D(intersection, other.point2)]
                ];
            }
        }
    }

    /**
     * Similar to finding a list of pixels a line intersects, this function returns a list of square regions the line intersects.
     * @param {number} gridScale 
     * @returns {Vec2[]}
     */
    getIntersectingRegions(gridScale) {
        const scalar = 1 / gridScale;
        // The reason for doing things in this order is to maintain the same objects as point1 and point2 instead of replacing them
        const temp1 = this.point1;
        this.point1 = this.point1.copy();
        this.point1.multiplyScalar(scalar);
        const temp2 = this.point2;
        this.point2 = this.point2.copy();
        this.point2.multiplyScalar(scalar);

        const points = this.getIntersectingPoints();
        this.point1 = temp1;
        this.point2 = temp2;
        return points;
    }

    /**
     * Mostly taken from https://aaaa.sh/creatures/dda-algorithm-interactive/
     * @returns {Vec2[]}
     */
    getIntersectingPoints() {
        if (Math.floor(this.point1.x) === Math.floor(this.point2.x) && Math.floor(this.point1.y) === Math.floor(this.point2.y)) {
            const vec = this.point1.copy();
            vec.floor();
            return [vec];
        }

        const points = [];

        let rd = this.getDirectionVector();
        rd.normalize();

        let step = rd.sign();

        let mapCheck = this.point1.copy();
        mapCheck.floor();

        let rayUnitStepSize = new Vec2(
            Math.sqrt(1 + (rd.y * rd.y) / (rd.x * rd.x)), 
            Math.sqrt(1 + (rd.x * rd.x) / (rd.y * rd.y))
        );

        let rayLength = new Vec2(0, 0);

        let roFract = this.point1.copy();
        roFract.subtract(mapCheck);
        if (rd.x < 0) {
            rayLength.x = roFract.x * rayUnitStepSize.x;
        } else {
            rayLength.x = (1 - roFract.x) * rayUnitStepSize.x;
        }

        if (rd.y < 0) {
            rayLength.y = roFract.y * rayUnitStepSize.y;
        } else {
            rayLength.y = (1 - roFract.y) * rayUnitStepSize.y;
        }

        const thisLenX = Math.floor(this.point1.x) - Math.floor(this.point2.x);
        const thisLenY = Math.floor(this.point1.y) - Math.floor(this.point2.y);
        const thisLen = thisLenX * thisLenX + thisLenY * thisLenY;
        const vecLen = new Vec2(0, 0);

        if (rd.x > 0) {
            while (vecLen.sqLength <= thisLen) {
                points.push(mapCheck.copy());

                if (rayLength.x > rayLength.y) {
                    mapCheck.y += step.y;
                    vecLen.y += step.y;
                    rayLength.y += rayUnitStepSize.y;
                } else {
                    mapCheck.x += step.x;
                    vecLen.x += step.x;
                    rayLength.x += rayUnitStepSize.x;
                }
            }
        } else {
            while (vecLen.sqLength <= thisLen) {
                points.push(mapCheck.copy());

                if (rayLength.x < rayLength.y) {
                    mapCheck.x += step.x;
                    vecLen.x += step.x;
                    rayLength.x += rayUnitStepSize.x;
                } else {
                    mapCheck.y += step.y;
                    vecLen.y += step.y;
                    rayLength.y += rayUnitStepSize.y;
                }
            }
        }

        return points;
    }

    /**
     * @returns {Vec2}
     */
    getDirectionVector() {
        return new Vec2(this.point2.x - this.point1.x, this.point2.y - this.point1.y);
    }

    /**
     * Based on https://stackoverflow.com/a/51906100
     * @param {Vec2} point 
     * @returns {Vec2}
     */
    snapPointToLine(point) {
        const heading = this.getDirectionVector();
        const magnitude = heading.length;
        heading.multiplyScalar(magnitude > 0 ? 1 / magnitude : 0);

        const dot = MathUtils.clamp(point.copy().subtract(this.point1).dot(heading), 0, magnitude);
        return heading.multiplyScalar(dot).add(this.point1);
    }

    invert() {
        const temp = this.point1;
        this.point1 = this.point2;
        this.point2 = temp;
    }

    get sqLength() {
        const dx = this.point2.x - this.point1.x;
        const dy = this.point2.y - this.point1.y;

        return dx * dx + dy * dy;
    }

    get length() {
        const dx = this.point2.x - this.point1.x;
        const dy = this.point2.y - this.point1.y;

        return Math.sqrt(dx * dx + dy * dy);
    }

    get x1() {return this.point1.x}
    /**
     * @param {number} n 
     */
    set x1(n) {this.point1.x = n}
    get y1() {return this.point1.y}
    /**
     * @param {number} n 
     */
    set y1(n) {this.point1.y = n}
    get x2() {return this.point2.x}
    /**
     * @param {number} n 
     */
    set x2(n) {this.point2.x = n}
    get y2() {return this.point2.y}
    /**
     * @param {number} n 
     */
    set y2(n) {this.point2.y = n}
}

class Line3D {
    /**
     * @type {Vec3}
     */
    point1;
    /**
     * @type {Vec3}
     */
    point2;

    /**
     * @param {Vec3} p1 
     * @param {Vec3} p2 
     */
    constructor(p1, p2) {
        this.point1 = p1;
        this.point2 = p2;
    }

    get x1() {return this.point1.x}
    /**
     * @param {number} n 
     */
    set x1(n) {this.point1.x = n}
    get y1() {return this.point1.y}
    /**
     * @param {number} n 
     */
    set y1(n) {this.point1.y = n}
    get z1() {return this.point1.z}
    /**
     * @param {number} n 
     */
    set z1(n) {this.point1.z = n}
    get x2() {return this.point2.x}
    /**
     * @param {number} n 
     */
    set x2(n) {this.point2.x = n}
    get y2() {return this.point2.y}
    /**
     * @param {number} n 
     */
    set y2(n) {this.point2.y = n}
    get z2() {return this.point2.z}
    /**
     * @param {number} n 
     */
    set z2(n) {this.point2.z = n}
}

class Triangle2D {
    /**
     * @type {Vec2}
     */
    point1;
    /**
     * @type {Vec2}
     */
    point2;
    /**
     * @type {Vec2}
     */
    point3;

    /**
     * @param {Vec2} p1 
     * @param {Vec2} p2 
     * @param {Vec2} p3 
     */
    constructor(p1, p2, p3) {
        this.point1 = p1;
        this.point2 = p2;
        this.point3 = p3;
    }

    /**
     * Swaps the winding direction of the triangle
     */
    invert() {
        const temp = this.point1;
        this.point1 = this.point3;
        this.point3 = temp;
    }

    /**
     * https://stackoverflow.com/a/9755252
     * @param {Vec2} vec
     * @returns {boolean} 
     */
    contains(vec) {
        const as_x = vec.x - this.point1.x;
        const as_y = vec.y - this.point1.y;

        const s_ab = (this.point2.x - this.point1.x) * as_y - (this.point2.y - this.point1.y) * as_x > 0;

        if ((this.point3.x - this.point1.x) * as_y - (this.point3.y - this.point1.y) * as_x > 0 === s_ab) { 
            return false;
        }
        if ((this.point3.x - this.point2.x) * (vec.y - this.point2.y) - (this.point3.y - this.point2.y)*(vec.x - this.point2.x) > 0 !== s_ab) {
            return false;
        }
        return true;
    }

    /**
     * Same as `contains()`, except excludes points on edges
     * @param {Vec2} vec
     * @returns {boolean} 
     */
    strictContains(vec) {
        const as_x = vec.x - this.point1.x;
        const as_y = vec.y - this.point1.y;

        const s_ab = (this.point2.x - this.point1.x) * as_y - (this.point2.y - this.point1.y) * as_x >= 0;

        if ((this.point3.x - this.point1.x) * as_y - (this.point3.y - this.point1.y) * as_x >= 0 === s_ab) { 
            return false;
        }
        if ((this.point3.x - this.point2.x) * (vec.y - this.point2.y) - (this.point3.y - this.point2.y)*(vec.x - this.point2.x) >= 0 !== s_ab) {
            return false;
        }
        return true;
    }

    /**
     * https://stackoverflow.com/a/1165943
     * @returns {number} < 0 if counter-clockwise, > 0 if clockwise; Twice the enclosed area multiplied by the winding
     */
    get winding() {
        return (this.point2.x - this.point1.x) * (this.point2.y + this.point1.y) + 
            (this.point3.x - this.point2.x) * (this.point3.y + this.point2.y) +
            (this.point1.x - this.point3.x) * (this.point1.y + this.point3.y);
    }

    /**
     * @returns {number} The angle between `point1` and `point3` where `point2` is the middle vertex
     */
    getCentralAngle() {
        let theta = Math.atan2(this.point3.y - this.point2.y, this.point3.x - this.point2.x) - Math.atan2(this.point1.y - this.point2.y, this.point1.x - this.point2.x);

        if (theta < -Math.PI) {
            theta += Math.PI * 2;
        }

        return theta;
    }

    /**
     * @returns {Triangle2D}
     */
    copy() {
        return new Triangle2D(
            this.point1.copy(),
            this.point2.copy(),
            this.point3.copy()
        );
    }
}

class Triangle3D {
    /**
     * @type {Vec3}
     */
    point1;
    /**
     * @type {Vec3}
     */
    point2;
    /**
     * @type {Vec3}
     */
    point3;

    /**
     * @param {Vec3} p1 
     * @param {Vec3} p2 
     * @param {Vec3} p3 
     */
    constructor(p1, p2, p3) {
        this.point1 = p1;
        this.point2 = p2;
        this.point3 = p3;
    }

    /**
     * Swaps the winding direction of the triangle
     */
    invert() {
        const temp = this.point1;
        this.point1 = this.point3;
        this.point3 = temp;
    }

    /**
     * @returns {Triangle3D}
     */
    copy() {
        return new Triangle3D(
            this.point1.copy(),
            this.point2.copy(),
            this.point3.copy()
        );
    }
}

class Rect {
    /**
     * @type {Vec2}
     */
    min;
    /**
     * @type {Vec2}
     */
    max;

    /**
     * @param {number} x 
     * @param {number} y 
     * @param {number} w
     * @param {number} h
     */
    constructor(x, y, w, h) {
        this.min = new Vec2(x - Math.max(0, -w), y - Math.max(0, -h));
        this.max = new Vec2(x + Math.max(0, w), y + Math.max(0, h));
    }

    get x() {return this.min.x}
    /**
     * @param {number} n
     */
    set x(n) {
        this.max.x += n - this.min.x;
        this.min.x = n;
    }
    get y() {return this.min.y}
    /**
     * @param {number} n
     */
    set y(n) {
        this.max.y += n - this.min.y;
        this.min.y = n;
    }
    get w() {return this.max.x - this.min.x}
    /**
     * @param {number} n
     */
    set w(n) {this.max.x = this.min.x + n}
    get h() {return this.max.y - this.min.y}
    /**
     * @param {number} n
     */
    set h(n) {this.max.y = this.min.y + n}

    /**
     * @param {Rect} other
     * @returns {boolean}
     */
    contains(other) {
        return this.min.x <= other.min.x &&
            this.min.y <= other.min.y &&
            this.max.x >= other.max.x &&
            this.max.y >= other.max.y;
    }

    /**
     * @param {Vec2} point
     * @returns {boolean}
     */
    containsPoint(point) {
        return this.min.x <= point.x &&
            this.min.y <= point.y &&
            this.max.x >= point.x &&
            this.max.y >= point.y;
    }

    /**
     * @param {Rect} other
     * @returns {boolean}
     */
    intersects(other) {
        return this.min.x <= other.max.x &&
            this.min.y <= other.max.y &&
            this.max.x >= other.min.x &&
            this.max.y >= other.min.y;
    }

    /**
     * @param {Mat3} matrix
     */
    multiply(matrix) {
        this.min.multiplyM3(matrix);
        this.max.multiplyM3(matrix);
    }

    /**
     * @param {number} n
     */
    multiplyScalar(n) {
        this.min.multiplyScalar(n);
        this.max.multiplyScalar(n);
    }

    /**
     * Ensures the rect has a positive width and height
     */
    abs() {
        const minX = Math.min(this.min.x, this.max.x);
        const minY = Math.min(this.min.y, this.max.y);
        const maxX = Math.max(this.min.x, this.max.x);
        const maxY = Math.max(this.min.y, this.max.y);

        this.min.x = minX;
        this.min.y = minY;
        this.max.x = maxX;
        this.max.y = maxY;
    }

    /**
     * Extends the rect bounding box to cover `point`
     * @param {Vec2} point 
     */
    include(point) {
        this.min.x = Math.min(this.min.x, point.x);
        this.max.x = Math.max(this.max.x, point.x);
        this.min.y = Math.min(this.min.y, point.y);
        this.max.y = Math.max(this.max.y, point.y);
    }

    /**
     * @param {Vec2[]} points 
     * @returns {Rect}
     */
    static constructBoundingBox(points) {
        const rect = new Rect(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, 0, 0);
        rect.max.x = Number.NEGATIVE_INFINITY;
        rect.max.y = Number.NEGATIVE_INFINITY;
        for (let i = 0; i < points.length; i++) {
            rect.include(points[i]);
        }
        return rect;
    }

    /**
     * @returns {Rect}
     */
    copy() {
        const rect = new Rect(this.min.x, this.min.y, 0, 0);
        rect.max.x = this.max.x;
        rect.max.y = this.max.y;
        return rect;
    }

    get area() {
        return this.w * this.h;
    }
}

class Polygon {
    /**
     * @type {PolygonNode[]}
     */
    nodes;
    /**
     * @type {Mesh2D|null}
     */
    cachedMesh = null;

    /**
     * @param {PolygonNode[]} nodes Nodes of a simple polygon with no holes
     */
    constructor(nodes) {
        this.nodes = nodes;
    }

    get mesh() {
        return this.cachedMesh ?? this.toMesh();
    }

    /**
     * @returns {Mesh2D}
     */
    toMesh() {
        const winding = this.winding;

        const nodes = this.copyNodes();
        let nodeCount = nodes.length;

        const triangles = [];

        let currentNode = nodes[0];

        let iterations = nodeCount;

        while (nodeCount > 3 && iterations > 0) {
            const triangle = this.isEar(currentNode, nodeCount, winding > 0);

            if (triangle !== null) {
                triangles.push(triangle);
                currentNode.remove();
                nodeCount--;
                currentNode = currentNode.last;
                iterations += nodeCount;
            } else {
                currentNode = currentNode.next;
            }

            iterations--;
        }

        if (iterations === 0) {
            throw new Error('Encountered polygon that cannot have a mesh generated');
        }

        triangles.push(new Triangle2D(currentNode.pos, currentNode.next.pos, currentNode.next.next.pos));

        const mesh = new Mesh2D(triangles);

        this.cachedMesh = mesh;

        return mesh;
    }

    /**
     * @param {PolygonNode} node 
     * @param {number} nodeCount 
     * @param {boolean} isClockwise 
     * @returns {Triangle2D|null} Returns the triangle if the node represents an ear, otherwise returns null
     */
    isEar(node, nodeCount, isClockwise) {
        const nextNode = node.next;
        const lastNode = node.last;

        const triangle = new Triangle2D(lastNode.pos, node.pos, nextNode.pos);
        const theta = triangle.getCentralAngle();

        if (isClockwise && (theta >= Math.PI || theta <= 0) || !isClockwise && (theta <= -Math.PI || theta >= 0)) {
            return null;
        }

        let currentNode = nextNode.next;

        for (let i = 0; i < nodeCount - 3; i++) {
            if (triangle.strictContains(currentNode.pos)) {
                return null;
            }
            currentNode = currentNode.next;
        }

        return triangle;
    }

    removeCollinearVertexes() {
        const vertexCount = this.nodes.length;
        let currentNode = this.nodes[0];

        this.nodes = [];

        for (let i = 0; i < vertexCount; i++) {
            const nextNode = currentNode.next;
            const line = new Line2D(currentNode.last.pos, nextNode.pos);

            if (line.contains(currentNode.pos)) {
                currentNode.remove();
            } else {
                this.nodes.push(currentNode);
            }

            currentNode = nextNode;
        }
    }

    /**
     * Sorts the `nodes` array
     */
    sortNodes() {
        const nodes = [];
        let currentNode = this.nodes[0];

        for (let i = 0; i < this.nodes.length; i++) {
            nodes.push(currentNode);
            currentNode = currentNode.next;
        }

        this.nodes = nodes;
    }

    /**
     * @returns {PolygonNode[]} Sorted copy of nodes
     */
    copyNodes() {
        const nodes = [];
        let currentNode = this.nodes[0];

        for (let i = 0; i < this.nodes.length; i++) {
            nodes.push(currentNode.copy());
            currentNode = currentNode.next;
        }

        for (let i = 0; i < nodes.length; i++) {
            nodes[i].setNext(nodes[(i + 1) % nodes.length]);
        }

        return nodes;
    }

    /**
     * @param {Polygon} other 
     */
    merge(other) {
        const lines = this.getLines();
        lines.push(...other.getLines());

        let validLineNotFound = true;

        let thisValidNodeIndex = -1;
        let otherValidNodeIndex = -1;

        for (let thisIndex = 0; thisIndex < this.nodes.length && validLineNotFound; thisIndex++) {
            for (let otherIndex = 0; otherIndex < other.nodes.length; otherIndex++) {
                const connectingLine = new Line2D(this.nodes[thisIndex].pos, other.nodes[otherIndex].pos);
                let invalid = false;
    
                for (let i = 0; i < lines.length; i++) {
                    if (connectingLine.strictIntersects(lines[i])) {
                        invalid = true;
                        break;
                    }
                }

                if (invalid) {
                    continue;
                }
                
                thisValidNodeIndex = thisIndex;
                otherValidNodeIndex = otherIndex;
                validLineNotFound = false;
                break;
            }
        }

        if (validLineNotFound) {return}

        // This check might not be good enough
        if (Math.sign(this.winding) === Math.sign(other.winding)) {
            other.invert();
        }

        const thisValidNodeA = this.nodes[thisValidNodeIndex];
        const thisValidNodeB = thisValidNodeA.copy();

        const otherValidNodeA = other.nodes[otherValidNodeIndex];
        const otherValidNodeB = otherValidNodeA.copy();

        thisValidNodeA.setNext(otherValidNodeB);
        otherValidNodeA.setNext(thisValidNodeB);

        thisValidNodeB.next.last = thisValidNodeB;
        otherValidNodeB.next.last = otherValidNodeB;

        this.nodes.push(
            thisValidNodeB,
            otherValidNodeB,
            ...other.nodes
        );
    }

    /**
     * @param {Vec2} p 
     * @returns {boolean}
     */
    containsPoint(p) {
        let output = false;

        for (let i = 0; i < this.nodes.length; i++) {
            const a = this.nodes[i].pos;
            const b = current.next.pos;
            if ((a.y < p.y && b.y >= p.y || b.y < p.y && a.y >= p.y) && (p.x >= a.x || p.x >= b.x) && (p.y - a.y) / (b.y - a.y) * (b.x - a.x) + a.x < p.x) {
                output = !output;
            }
        }

        return output;
    }

    /**
     * This method is horribly optimized, but unless something changes, it doesn't need to be improved.
     * @param {number} gridScale 
     * @returns {Vec2[]} Not sorted
     */
    getIntersectingRegions(gridScale = 1) {
        const lines = this.getLines();
        const points = [];
        for (let i = 0; i < lines.length; i++) {
            points.push(...lines[i].getIntersectingRegions(gridScale));
        }

        const boundingBox = Rect.constructBoundingBox(points);

        // The +1/-1 is to ignore the outer edge, as it is irrelevant for filling the shape in.
        boundingBox.min.x++;
        boundingBox.min.y++;
        boundingBox.max.x--;
        boundingBox.max.y--;

        const marked = new Uint8Array(Math.max(boundingBox.area, 0));
        const regions = [];

        for (let i = 0; i < points.length; i++) {
            const point = points[i];
            if (boundingBox.containsPoint(point)) {
                marked[(point.x - boundingBox.min.x) + (point.y - boundingBox.min.y) * boundingBox.w] = 1;
            } else {
                regions.push(point);
            }
        }

        for (let y = 0; y < boundingBox.h; y++) {
            const yOffset = y + boundingBox.min.y;
            let state = -1; // -1 -> edge, 0 -> outside, 1 = inside
            for (let x = 0; x < boundingBox.w; x++) {
                const xOffset = x + boundingBox.min.x;
                const index = x + y * boundingBox.w;
                if (marked[index] === 1) {
                    state = -1;
                    regions.push(new Vec2(xOffset, yOffset));
                } else {
                    if (state === -1) {
                        state = this.containsPoint(new Vec2(xOffset * gridScale, yOffset * gridScale)) ? 1 : 0;
                    }
                    if (state === 1) {
                        regions.push(new Vec2(xOffset, yOffset));
                        marked[index] = 1;
                    }
                }
            }
        }

        return marked;
    }

    /**
     * @returns {Rect}
     */
    getBoundingBox() {
        const rect = new Rect(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, 0, 0);
        rect.max.x = Number.NEGATIVE_INFINITY;
        rect.max.y = Number.NEGATIVE_INFINITY;
        for (let i = 0; i < this.nodes.length; i++) {
            rect.include(this.nodes[i].pos);
        }
        return rect;
    }

    /**
     * Swaps the winding direction of the polygon
     */
    invert() {
        for (let i = 0; i < this.nodes.length; i++) {
            const node = this.nodes[i];
            const temp = node.next;
            node.next = node.last;
            node.last = temp;
        }
    }

    /**
     * https://stackoverflow.com/a/1165943
     * @returns {number} < 0 if counter-clockwise, > 0 if clockwise; Twice the enclosed area multiplied by the winding
     */
    get winding() {
        let sum = 0;

        let currentNode = this.nodes[0];
        for (let i = 0; i < this.nodes.length; i++) {
            const nextNode = currentNode.next;
            const currentPos = currentNode.pos;
            const nextPos = nextNode.pos;
            sum += (nextPos.x - currentPos.x) * (nextPos.y + currentPos.y);
            currentNode = nextNode;
        }

        return sum;
    }

    get area() {
        return Math.abs(0.5 * this.winding);
    }

    /**
     * @returns {Line2D[]}
     */
    getLines() {
        const lines = [];

        for (let i = 0; i < this.nodes.length; i++) {
            const currentNode = this.nodes[i];
            const nextNode = currentNode.next;
            lines.push(new Line2D(currentNode.pos, nextNode.pos));
        }

        return lines;
    }

    /**
     * @returns {number}
     */
    get triangleCount() {
        return this.mesh.length;
    }
}

class PolygonNode {
    /**
     * @type {PolygonNode}
     */
    last = null;
    /**
     * @type {PolygonNode}
     */
    next = null;
    /**
     * @type {Vec2}
     */
    pos;

    /**
     * @param {Vec2} pos 
     */
    constructor(pos) {
        this.pos = pos;
    }

    /**
     * @returns {PolygonNode}
     */
    copy() {
        const node = new PolygonNode(this.pos);
        node.next = this.next;
        node.last = this.last;
        return node;
    }

    /**
     * @param {PolygonNode} node 
     */
    setNext(node) {
        this.next = node;
        node.last = this;
    }

    /**
     * @param {PolygonNode} node 
     */
    setLast(node) {
        this.last = node;
        node.next = this;
    }

    /**
     * @returns {PolygonNode}
     */
    remove() {
        this.next.last = this.last;
        this.last.next = this.next;
        return this;
    }
}

class Mesh2D {
    triangles;

    /**
     * @param {Triangle2D[]} triangles 
     */
    constructor(triangles) {
        this.triangles = triangles;
    }

    /**
     * @param {Triangle2D} triangle 
     */
    add(triangle) {
        this.triangles.push(triangle);
    }

    /**
     * @param {Triangle2D[]} triangles
     */
    push(...triangles) {
        this.triangles.push(...triangles);
    }

    /**
     * @param {Mesh2D} mesh 
     */
    combine(mesh) {
        this.triangles.push(...mesh.triangles);
    }

    /**
     * Swaps the winding direction of all triangles in the mesh
     */
    invert() {
        for (let i = 0; i < this.triangles.length; i++) {
            this.triangles[i].invert();
        }
    }

    /**
     * @returns {Mesh2D}
     */
    copy() {
        const triangles = [];
        for (let i = 0; i < this.triangles.length; i++) {
            triangles.push(this.triangles[i].copy());
        }
        return new Mesh2D(triangles);
    }

    /**
     * @param {Mat3} matrix 
     */
    transform(matrix) {
        for (let i = 0; i < this.triangles.length; i++) {
            const triangle = this.triangles[i];

            triangle.point1.multiplyM3(matrix);
            triangle.point2.multiplyM3(matrix);
            triangle.point3.multiplyM3(matrix);
        }
    }

    /**
     * @returns {number[]}
     */
    flatten() {
        const arr = [];
        for (let i = 0; i < this.triangles.length; i++) {
            const triangle = this.triangles[i];
            arr.push(
                triangle.point1.x, triangle.point1.y,
                triangle.point2.x, triangle.point2.y,
                triangle.point3.x, triangle.point3.y
            );
        }
        return arr;
    }

    get length() {
        return this.triangles.length;
    }
}

class Mesh3D {
    /**
     * @type {Triangle3D[]}
     */
    triangles;

    /**
     * @param {Triangle3D[]} triangles 
     */
    constructor(triangles) {
        this.triangles = triangles;
    }

    /**
     * @param {Mesh2D} mesh 
     * @param {Mat4} matrix 
     * @returns {Mesh3D}
     */
    static fromMesh2D(mesh, matrix = Mat4.identity) {
        const inTriangles = mesh.triangles;
        const outTriangles = [];

        for (let i = 0; i < inTriangles.length; i++) {
            const triangle = inTriangles[i];

            outTriangles.push(new Triangle3D(
                triangle.point1.multiplyM4(matrix),
                triangle.point2.multiplyM4(matrix),
                triangle.point3.multiplyM4(matrix)
            ));
        }

        return new this(outTriangles);
    }

    /**
     * @param {Triangle3D} triangle 
     */
    add(triangle) {
        this.triangles.push(triangle);
    }

    /**
     * @param {Triangle3D[]} triangles
     */
    push(...triangles) {
        this.triangles.push(...triangles);
    }

    /**
     * @param {Mesh3D} mesh 
     */
    combine(mesh) {
        this.triangles.push(...mesh.triangles);
    }

    /**
     * Swaps the winding direction of all triangles in the mesh
     */
    invert() {
        for (let i = 0; i < this.triangles.length; i++) {
            this.triangles[i].invert();
        }
    }

    /**
     * @returns {Mesh3D}
     */
    copy() {
        const triangles = [];
        for (let i = 0; i < this.triangles.length; i++) {
            triangles.push(this.triangles[i].copy());
        }
        return new Mesh3D(triangles);
    }

    /**
     * @param {Mat4} matrix 
     */
    transform(matrix) {
        for (let i = 0; i < this.triangles.length; i++) {
            const triangle = this.triangles[i];

            triangle.point1.multiplyM4(matrix);
            triangle.point2.multiplyM4(matrix);
            triangle.point3.multiplyM4(matrix);
        }
    }

    /**
     * @returns {number[]}
     */
    flatten() {
        const arr = [];
        for (let i = 0; i < this.triangles.length; i++) {
            const triangle = this.triangles[i];
            arr.push(
                triangle.point1.x, triangle.point1.y, triangle.point1.z,
                triangle.point2.x, triangle.point2.y, triangle.point2.z,
                triangle.point3.x, triangle.point3.y, triangle.point3.z
            );
        }
        return arr;
    }

    get length() {
        return this.triangles.length;
    }
}

class Mat2 extends Float64Array {
    constructor() {
        super(4);
    }

    static get zero() {
        return new this();
    }

    static get identity() {
        const matrix = new this();
        matrix[0] = 1;
        matrix[3] = 1;
        return matrix;
    }

    /**
     * @param {Mat4} other 
     * @returns {Mat4}
     */
    multiply(other) {
        const t00 = this[0];
        const t01 = this[1];
        const t10 = this[2];
        const t11 = this[3];
        const o00 = other[0];
        const o01 = other[1];
        const o10 = other[2];
        const o11 = other[3];

        this[0] = o00 * t00 + o01 * t10;
        this[1] = o00 * t01 + o01 * t11;
        this[2] = o10 * t00 + o11 * t10;
        this[3] = o10 * t01 + o11 * t11;

        return this;
    }
}

class Mat3 extends Float64Array {
    constructor() {
        super(9);
    }

    static get zero() {
        return new this();
    }

    static get identity() {
        const matrix = new this();
        matrix[0] = 1;
        matrix[4] = 1;
        matrix[8] = 1;
        return matrix;
    }

    /**
     * @param {number} tx 
     * @param {number} ty 
     * @returns {Mat3}
     */
    static getTranslation(tx, ty) {
        const matrix = this.identity;
        matrix[6] = tx;
        matrix[7] = ty;
        return matrix;
    }

    /**
     * @param {number} theta 
     * @returns {Mat3}
     */
    static getRotation(theta) {
        const cosTheta = Math.cos(theta);
        const sinTheta = Math.sin(theta);

        const matrix = this.identity;
        matrix[0] = cosTheta;
        matrix[1] = -sinTheta;
        matrix[3] = sinTheta;
        matrix[4] = cosTheta;
        return matrix;
    }

    /**
     * @param {number} sx 
     * @param {number} sy 
     * @returns {Mat3}
     */
    static getDilation(sx, sy) {
        const matrix = this.identity;
        matrix[0] = sx;
        matrix[4] = sy;
        return matrix;
    }

    /**
     * @param {Mat3} other 
     * @returns {Mat3}
     */
    multiply(other) {
        const t00 = this[0];
        const t01 = this[1];
        const t02 = this[2];
        const t10 = this[3];
        const t11 = this[4];
        const t12 = this[5];
        const t20 = this[6];
        const t21 = this[7];
        const t22 = this[8];
        const o00 = other[0];
        const o01 = other[1];
        const o02 = other[2];
        const o10 = other[3];
        const o11 = other[4];
        const o12 = other[5];
        const o20 = other[6];
        const o21 = other[7];
        const o22 = other[8];

        this[0] = o00 * t00 + o01 * t10 + o02 * t20;
        this[1] = o00 * t01 + o01 * t11 + o02 * t21;
        this[2] = o00 * t02 + o01 * t12 + o02 * t22;
        this[3] = o10 * t00 + o11 * t10 + o12 * t20;
        this[4] = o10 * t01 + o11 * t11 + o12 * t21;
        this[5] = o10 * t02 + o11 * t12 + o12 * t22;
        this[6] = o20 * t00 + o21 * t10 + o22 * t20;
        this[7] = o20 * t01 + o21 * t11 + o22 * t21;
        this[8] = o20 * t02 + o21 * t12 + o22 * t22;

        return this;
    }

    /**
     * @param {number} tx 
     * @param {number} ty 
     * @returns {Mat3}
     */
    translate(tx, ty) {
        return this.multiply(Mat3.getTranslation(tx, ty));
    }

    /**
     * @param {number} theta 
     * @returns {Mat3}
     */
    rotate(theta) {
        return this.multiply(Mat3.getRotation(theta));
    }

    /**
     * @param {number} sx 
     * @param {number} sy 
     * @returns {Mat3}
     */
    dilate(sx, sy) {
        return this.multiply(Mat3.getDilation(sx, sy));
    }
}

class Mat4 extends Float64Array {
    constructor() {
        super(16);
    }

    static get zero() {
        return new this();
    }

    static get identity() {
        const matrix = new this();
        matrix[0] = 1;
        matrix[5] = 1;
        matrix[10] = 1;
        matrix[15] = 1;
        return matrix;
    }

    /**
     * @param {number} tx 
     * @param {number} ty 
     * @param {number} tz 
     * @returns {Mat4}
     */
    static getTranslation(tx, ty, tz) {
        const matrix = this.identity;
        matrix[12] = tx;
        matrix[13] = ty;
        matrix[14] = tz;
        return matrix;
    }

    /**
     * @param {number} theta 
     * @returns {Mat4}
     */
    static getRotationX(theta) {
        const cosTheta = Math.cos(theta);
        const sinTheta = Math.sin(theta);

        const matrix = this.identity;
        matrix[5] = cosTheta;
        matrix[6] = sinTheta;
        matrix[9] = -sinTheta;
        matrix[10] = cosTheta;
        return matrix;
    }

    /**
     * @param {number} theta 
     * @returns {Mat4}
     */
    static getRotationY(theta) {
        const cosTheta = Math.cos(theta);
        const sinTheta = Math.sin(theta);

        const matrix = this.identity;
        matrix[0] = cosTheta;
        matrix[2] = -sinTheta;
        matrix[8] = sinTheta;
        matrix[10] = cosTheta;
        return matrix;
    }

    /**
     * @param {number} theta 
     * @returns {Mat4}
     */
    static getRotationZ(theta) {
        const cosTheta = Math.cos(theta);
        const sinTheta = Math.sin(theta);

        const matrix = this.identity;
        matrix[0] = cosTheta;
        matrix[1] = sinTheta;
        matrix[4] = -sinTheta;
        matrix[5] = cosTheta;
        return matrix;
    }

    /**
     * @param {number} sx 
     * @param {number} sy 
     * @param {number} sz 
     * @returns {Mat4}
     */
    static getDilation(sx, sy, sz) {
        const matrix = this.identity;
        matrix[0] = sx;
        matrix[5] = sy;
        matrix[10] = sz;
        return matrix;
    }

    static getPerspective(fieldOfView, aspectRatio, nearPlane, farPlane) {
        const f = Math.tan(0.5 * (Math.PI - fieldOfView));
        const inverseRange = 1 / (nearPlane - farPlane);

        const matrix = this.identity;
        matrix[0] = f / aspectRatio;
        matrix[5] = f;
        matrix[10] = (nearPlane + farPlane) * inverseRange;
        matrix[11] = -1;
        matrix[14] = nearPlane * farPlane * inverseRange * 2;
        matrix[15] = 0;
        return matrix;
    }

    /**
     * @param {Mat4} other 
     * @returns {Mat4}
     */
    multiply(other) {
        const t00 = this[0];
        const t01 = this[1];
        const t02 = this[2];
        const t03 = this[3];
        const t10 = this[4];
        const t11 = this[5];
        const t12 = this[6];
        const t13 = this[7];
        const t20 = this[8];
        const t21 = this[9];
        const t22 = this[10];
        const t23 = this[11];
        const t30 = this[12];
        const t31 = this[13];
        const t32 = this[14];
        const t33 = this[15];
        const o00 = other[0];
        const o01 = other[1];
        const o02 = other[2];
        const o03 = other[3];
        const o10 = other[4];
        const o11 = other[5];
        const o12 = other[6];
        const o13 = other[7];
        const o20 = other[8];
        const o21 = other[9];
        const o22 = other[10];
        const o23 = other[11];
        const o30 = other[12];
        const o31 = other[13];
        const o32 = other[14];
        const o33 = other[15];

        this[0]  = o00 * t00 + o01 * t10 + o02 * t20 + o03 * t30;
        this[1]  = o00 * t01 + o01 * t11 + o02 * t21 + o03 * t31;
        this[2]  = o00 * t02 + o01 * t12 + o02 * t22 + o03 * t32;
        this[3]  = o00 * t03 + o01 * t13 + o02 * t23 + o03 * t33;
        this[4]  = o10 * t00 + o11 * t10 + o12 * t20 + o13 * t30;
        this[5]  = o10 * t01 + o11 * t11 + o12 * t21 + o13 * t31;
        this[6]  = o10 * t02 + o11 * t12 + o12 * t22 + o13 * t32;
        this[7]  = o10 * t03 + o11 * t13 + o12 * t23 + o13 * t33;
        this[8]  = o20 * t00 + o21 * t10 + o22 * t20 + o23 * t30;
        this[9]  = o20 * t01 + o21 * t11 + o22 * t21 + o23 * t31;
        this[10] = o20 * t02 + o21 * t12 + o22 * t22 + o23 * t32;
        this[11] = o20 * t03 + o21 * t13 + o22 * t23 + o23 * t33;
        this[12] = o30 * t00 + o31 * t10 + o32 * t20 + o33 * t30;
        this[13] = o30 * t01 + o31 * t11 + o32 * t21 + o33 * t31;
        this[14] = o30 * t02 + o31 * t12 + o32 * t22 + o33 * t32;
        this[15] = o30 * t03 + o31 * t13 + o32 * t23 + o33 * t33;

        return this;
    }

    /**
     * @param {number} tx 
     * @param {number} ty 
     * @param {number} tz 
     * @returns {Mat4}
     */
    translate(tx, ty, tz) {
        return this.multiply(Mat4.getTranslation(tx, ty, tz));
    }

    /**
     * @param {number} theta 
     * @returns {Mat4}
     */
    rotateX(theta) {
        return this.multiply(Mat4.getRotationX(theta));
    }

    /**
     * @param {number} theta 
     * @returns {Mat4}
     */
    rotateY(theta) {
        return this.multiply(Mat4.getRotationY(theta));
    }

    /**
     * @param {number} theta 
     * @returns {Mat4}
     */
    rotateZ(theta) {
        return this.multiply(Mat4.getRotationZ(theta));
    }

    /**
     * @param {number} sx 
     * @param {number} sy 
     * @param {number} sz 
     * @returns {Mat4}
     */
    dilate(sx, sy, sz) {
        return this.multiply(Mat4.getDilation(sx, sy, sz));
    }
}