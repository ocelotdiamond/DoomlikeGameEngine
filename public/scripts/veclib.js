class Vec2 extends Float32Array {
    /**
     * @param {number} a 
     * @param {number} b 
     */
    constructor(a, b) {
        super(2)
        this[0] = a;
        this[1] = b;
    }

    /**
     * @param {Vec2} vector 
     */
    add(vector) {
        this[0] += vector[0];
        this[1] += vector[1];
    }

    /**
     * @param {Mat2} mat 
     */
    multiply(mat) {
        const v0 = this[0];
        const v1 = this[1];

        this[0] = v0 * mat[0] + v1 * mat[2];
        this[1] = v0 * mat[1] + v1 * mat[3];
    }

    /**
     * @param {number} n 
     */
    multiplyScalar(n) {
        this[0] *= n;
        this[1] *= n;
    }

    get x() {return this[0]}
    /**
     * @param {number} n 
     */
    set x(n) {this[0] = n}
    get y() {return this[1]}
    /**
     * @param {number} n 
     */
    set y(n) {this[1] = n}
}

class Vec4 extends Float32Array {
    /**
     * @param {number} a 
     * @param {number} b 
     * @param {number} c 
     * @param {number} d 
     */
    constructor(a, b, c, d) {
        super(4);
        this[0] = a;
        this[1] = b;
        this[2] = c;
        this[3] = d;
    }

    /**
     * @param {Vec4} vector 
     */
    add(vector) {
        this[0] += vector[0];
        this[1] += vector[1];
        this[2] += vector[2];
        this[3] += vector[3];
    }

    /**
     * @param {Mat4} mat 
     */
    multiply(mat) {
        const v0 = this[0];
        const v1 = this[1];
        const v2 = this[2];
        const v3 = this[3];

        this[0] = v0 * mat[0] + v1 * mat[4] + v2 * mat[8] + v3 * mat[12];
        this[1] = v0 * mat[1] + v1 * mat[5] + v2 * mat[9] + v3 * mat[13];
        this[2] = v0 * mat[2] + v1 * mat[6] + v2 * mat[10] + v3 * mat[14];
        this[3] = v0 * mat[3] + v1 * mat[7] + v2 * mat[12] + v3 * mat[15];
    }

    /**
     * @param {number} n
     */
    multiplyScalar(n) {
        this[0] *= n;
        this[1] *= n;
        this[2] *= n;
        this[3] *= n;
    }

    get x() {return this[0]}
    /**
     * @param {number} n 
     */
    set x(n) {this[0] = n}
    get y() {return this[1]}
    /**
     * @param {number} n 
     */
    set y(n) {this[1] = n}
    get z() {return this[2]}
    /**
     * @param {number} n 
     */
    set z(n) {this[2] = n}
    get w() {return this[3]}
    /**
     * @param {number} n 
     */
    set w(n) {this[3] = n}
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
            return false;
        }

        const coefficient1 = ((oy2 - oy1) * (ox2 - tx1) + (ox1 - ox2) * (oy2 - ty1)) / determinant;
        const coefficient2 = ((ty1 - ty2) * (ox2 - tx1) + (tx2 - tx1) * (oy2 - ty1)) / determinant;

        return 0 <= coefficient1 && coefficient1 <= 1 && 0 <= coefficient2 && coefficient2 <= 1;
    }

    /**
     * https://math.stackexchange.com/a/405981 (Though the math is extremely easy to derive by hand)
     * @param {Vec2} vec
     * @returns {boolean} 
     */
    contains(vec) {
        const dx1 = vec.x - this.point1.x;
        const dx2 = vec.y - this.point1.y;
        const dy1 = this.point2.x - vec.x;
        const dy2 = this.point2.y - vec.y;
        return dy1 * dx2 === dx1 * dy2;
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
        this.min = new Vec2(x, y);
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
     * @param {Rect} other
     * @returns {boolean}
     */
    intersects(other) {
        return this.min.x <= other.max.x &&
            this.min.y <= other.max.y &&
            this.max.x >= other.min.x &&
            this.max.y >= other.min.y;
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
     * @param {PolygonNode[]} nodes Nodes of a simple polygon with no holes
     */
    constructor(nodes) {
        this.nodes = nodes;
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
            for (let otherIndex = 0; otherIndex < other.nodes.length && validLineNotFound; otherIndex++) {
                const connectingLine = new Line2D(this.nodes[thisIndex].pos, this.nodes[otherIndex].pos);
                for (let i = 0; i < lines.length; i++) {
                    if (connectingLine.intersects(lines[i])) {
                        thisValidNodeIndex = thisIndex;
                        otherValidNodeIndex = otherIndex;
                        validLineNotFound = false;
                        break;
                    }
                }
            }
        }

        if (validLineNotFound) {return}

        // TODO: I'm fairly sure that is not a good enough check, but more testing is needed
        if (Math.sign(this.getWinding()) === Math.sign(other.getWinding())) {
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
    getWinding() {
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

    getArea() {
        return Math.abs(0.5 * this.getWinding());
    }

    /**
     * @returns {Line2D[]}
     */
    getLines() {
        const lines = [];

        let currentNode = this.nodes[0];
        for (let i = 0; i < this.nodes.length; i++) {
            const nextNode = currentNode.next;
            lines.push(new Line2D(currentNode.pos, nextNode.pos));
            currentNode = nextNode;
        }

        return lines;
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
}

class Mat2 extends Float32Array {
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

class Mat4 extends Float32Array {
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
    static getTransformation(tx, ty, tz) {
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
    transform(tx, ty, tz) {
        this.multiply(Mat4.getTransformation(tx, ty, tz));
        return this;
    }

    /**
     * @param {number} theta 
     * @returns {Mat4}
     */
    rotateX(theta) {
        this.multiply(Mat4.getRotationX(theta));
        return this;
    }

    /**
     * @param {number} theta 
     * @returns {Mat4}
     */
    rotateY(theta) {
        this.multiply(Mat4.getRotationY(theta));
        return this;
    }

    /**
     * @param {number} theta 
     * @returns {Mat4}
     */
    rotateZ(theta) {
        this.multiply(Mat4.getRotationZ(theta));
        return this;
    }

    /**
     * @param {number} sx 
     * @param {number} sy 
     * @param {number} sz 
     * @returns {Mat4}
     */
    dilate(sx, sy, sz) {
        this.multiply(Mat4.getDilation(sx, sy, sz));
        return this;
    }
}