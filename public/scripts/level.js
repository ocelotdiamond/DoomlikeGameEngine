class Level {
    /**
     * @type {Sector[]}
     */
    sectors = [];

    /**
     * @param {Object} levelData 
     */
    static load(levelData) {}
}

class Sector {
    /**
     * @type {number}
     */
    floorHeight;
    /**
     * @type {number}
     */
    ceilingHeight;
    /**
     * @type {Line2D}
     */
    wallData;
    /**
     * @type {Polygon}
     */
    floorData;

    /**
     * @param {number} floorHeight 
     * @param {number} ceilingHeight 
     * @param {Line2D} wallData 
     * @param {Polygon} floorData 
     */
    constructor(floorHeight, ceilingHeight, wallData, floorData) {
        this.floorHeight = floorHeight;
        this.ceilingHeight = ceilingHeight;
        this.wallData = wallData;
        this.floorData = floorData;
    }

    /**
     * THIS FUNCTION FAILS FOR SO MANY EDGE CASES! :sob:
     * TODO: FIX THIS MESS
     * @param {Vec2[]} points 
     * @param {Vec2[]} lines Pairs of indexes into the points array
     * @param {number} floorHeight 
     * @param {number} ceilingHeight 
     * @returns {Sector}
     */
    static fromPointLineData(points, lines, floorHeight, ceilingHeight) {
        if (points.length === 0 || lines.length === 0) {
            throw new Error('Invalid map geometry');
        }

        /**
         * @type {SectorNodeData[]}
         */
        const nodeData = [];

        for (let i = 0; i < points.length; i++) {
            nodeData.push(new SectorNodeData(points[i]));
        }

        for (let i = 0; i < lines.length; i++) {
            const ix = lines[i].x;
            const iy = lines[i].y;
            if (ix === iy) {continue}
            const start = nodeData[ix];
            const end = nodeData[iy];
            start.connections.push(end);
            end.connections.push(start);
        }

        /**
         * @type {SectorNodeData[][]}
         */
        let polygonDataLists = [];

        for (let nodeIndex = 0; nodeIndex < nodeData.length; nodeIndex++) {
            if (nodeData[nodeIndex].tag !== SectorNodeData.UNEXPLORED) {
                continue;
            }

            let lastNode = null;
            let currentNode = nodeData[nodeIndex];

            const currentPolygon = [];

            // Mark what kind of node is what
            while (true) {
                if (currentNode.tag === SectorNodeData.UNEXPLORED) {
                    currentPolygon.push(currentNode);
                }

                const connectionCount = currentNode.connections.length;
                if (connectionCount < 2) {
                    if (connectionCount === 0) {
                        currentNode.tag = SectorNodeData.REMOVE;
                        break;
                    }
                    currentNode.tag = SectorNodeData.WALL_ONLY;
                    lastNode = currentNode;
                    currentNode = currentNode.connections[0];
                    if (currentNode.tag === SectorNodeData.WALL_ONLY) {
                        break;
                    }
                    continue;
                }

                let nonWallCount = 0;
                let nonWallIndex = -1;

                for (let i = 0; i < connectionCount; i++) {
                    if (currentNode.connections[i].tag !== SectorNodeData.WALL_ONLY) {
                        nonWallCount++;
                        nonWallIndex = i;
                        if (nonWallCount > 1) {
                            break;
                        }
                    }
                }

                if (nonWallCount === 1) {
                    currentNode.tag = SectorNodeData.WALL_ONLY;
                    lastNode = currentNode;
                    currentNode = currentNode.connections[nonWallIndex];
                    continue;
                }

                let nextIndex = -1;

                for (let i = 0; i < connectionCount; i++) {
                    if (currentNode.connections[i].tag === SectorNodeData.UNEXPLORED) {
                        nextIndex = i;
                        break;
                    }
                }

                if (nextIndex >= 0) {
                    currentNode.tag = SectorNodeData.SEARCHED;
                    lastNode = currentNode;
                    currentNode = currentNode.connections[nextIndex];
                    continue;
                }

                for (let i = 0; i < connectionCount; i++) {
                    if (currentNode.connections[i].tag === SectorNodeData.SEARCHED) {
                        nextIndex = i;
                        break;
                    }
                }

                if (nextIndex >= 0) {
                    if (currentNode.tag = SectorNodeData.UNEXPLORED) {
                        currentNode.tag = SectorNodeData.CLEARED;
                        const temp = currentNode;
                        currentNode = lastNode;
                        lastNode = temp;
                    } else {
                        currentNode.tag = SectorNodeData.CLEARED;
                        lastNode = currentNode;
                        currentNode = currentNode.connections[nextIndex];
                        continue;
                    }
                } else {
                    currentNode.tag = SectorNodeData.CLEARED;
                    break;
                }
            }

            console.log('Last:    ', lastNode?.tag, '\nCurrent: ', currentNode.tag, '\nCur Pos: ', currentNode.pos);

            polygonDataLists.push(currentPolygon);
        }

        let largestPolygonIndex = -1;
        let maxPolygonArea = -1;

        const polygonAreas = [];

        for (let i = 0; i < polygonDataLists.length; i++) {
            const boundingBox = new Rect(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, 0, 0);
            boundingBox.max.x = Number.NEGATIVE_INFINITY;
            boundingBox.max.y = Number.NEGATIVE_INFINITY;

            const poly = polygonDataLists[i];

            for (let j = 0; j < poly.length; j++) {
                const pos = poly[j].pos;

                boundingBox.min.x = Math.min(boundingBox.min.x, pos.x);
                boundingBox.min.y = Math.min(boundingBox.min.y, pos.y);
                boundingBox.max.x = Math.max(boundingBox.max.x, pos.x);
                boundingBox.max.y = Math.max(boundingBox.max.y, pos.y);
            }

            const area = boundingBox.area;

            if (area > maxPolygonArea) {
                largestPolygonIndex = i;
                maxPolygonArea = area;
            }

            polygonAreas.push(area);
        }

        const polygonAreaContainers = polygonDataLists.map((value, index) => ({polyData: value, area: polygonAreas[index]}));

        polygonAreaContainers.sort((a, b) => b.area - a.area);

        polygonDataLists = polygonAreaContainers.map(value => value.polyData);

        const polygons = [];

        for (let i = 0; i < polygonDataLists.length; i++) {
            const orderedLoopNodes = [];
            const polygonNodes = [];

            let currentNode = polygonDataLists[i][0];

            polygonNodes.push(new PolygonNode(currentNode.pos));

            while (true) {
                currentNode.tag *= -1;
                orderedLoopNodes.push(currentNode);

                let foundClear = false;

                for (let j = 0; j < currentNode.connections.length; j++) {
                    const connection = currentNode.connections[j];

                    if (connection.tag === SectorNodeData.CLEARED) {
                        currentNode = connection;
                        const newNode = new PolygonNode(currentNode.pos);
                        polygonNodes[polygonNodes.length - 1].setNext(newNode);
                        polygonNodes.push(newNode);
                        foundClear = true;
                        break;
                    }
                }

                if (!foundClear) {
                    polygonNodes[0].setLast(polygonNodes[polygonNodes.length - 1]);
                    break;
                }
            }

            for (let j = 0; j < orderedLoopNodes.length; j++) {
                const node = orderedLoopNodes[j];
                node.tag = Math.abs(node.tag);
            }

            const polygon = new Polygon(polygonNodes);

            polygons.push(polygon);
        }

        const largestPolygon = polygons[largestPolygonIndex];

        let largestPolygonInverted = false;

        // Ensure it's clockwise
        if (largestPolygon.getWinding() < 0) {
            largestPolygonInverted = true;
            largestPolygon.invert();
        }

        const wallData = [];

        for (let i = 0; i < polygons.length; i++) {
            const currentPolygon = polygons[i];

            let thisPolygonInverted = false || largestPolygonInverted;

            if (i !== largestPolygonIndex && Math.sign(largestPolygon.getWinding()) === Math.sign(currentPolygon.getWinding())) {
                thisPolygonInverted = true;
                currentPolygon.invert();
            }

            const offset = thisPolygonInverted ? -1 : 1;

            const vertexCount = currentPolygon.nodes.length;

            for (let j = 0; j < vertexCount; j++) {
                const thisNode = currentPolygon.nodes[j];
                const nextNode = currentPolygon.nodes[((j + offset) % vertexCount + vertexCount) % vertexCount];

                wallData.push(new Line2D(thisNode.pos, nextNode.pos));
            }
        }

        for (let i = 0; i < nodeData.length; i++) {
            const node = nodeData[i];
            if (node.tag === SectorNodeData.WALL_ONLY) {
                for (let j = 0; j < node.connections.length; j++) {
                    const connection = node.connections[j];

                    wallData.push(new Line2D(node.pos, connection.pos));

                    if (connection.tag !== SectorNodeData.WALL_ONLY) {
                        wallData.push(new Line2D(connection.pos, node.pos));
                    }
                }
            }
        }

        for (let i = 0; i < polygons.length; i++) {
            if (i === largestPolygonIndex) {
                continue;
            }

            largestPolygon.merge(polygons[i]);
        }

        // TODO: Remove collinear points from polygon!

        return new Sector(floorHeight, ceilingHeight, wallData, largestPolygon);
    }

    /*
    convertDataToPolygon(nodeData) {
        const orderedLoopNodes = [];
        const polygonNodes = [];

        let currentNode = nodeData[0];

        polygonNodes.push(new PolygonNode(currentNode.pos));

        while (true) {
            currentNode.tag *= -1;
            orderedLoopNodes.push(currentNode);

            let foundClear = false;

            for (let i = 0; i < currentNode.connections.length; i++) {
                const connection = currentNode.connections[i];

                if (connection.tag === SectorNodeData.CLEARED) {
                    currentNode = connection;
                    const newNode = new PolygonNode(currentNode.pos);
                    polygonNodes[polygonNodes.length - 1].setNext(newNode);
                    polygonNodes.push(newNode);
                    foundClear = true;
                    break;
                }
            }

            if (!foundClear) {
                polygonNodes[0].setLast(polygonNodes[polygonNodes.length - 1]);
                break;
            }
        }

        for (let i = 0; i < orderedLoopNodes.length; i++) {
            orderedLoopNodes[i].tag *= -1;
        }

        const polygon = new Polygon(polygonNodes);

        if (polygon.getWinding() < 0) {
            polygon.invert();
        }

        return polygon;
    }*/
}

class SectorNodeData {
    static UNEXPLORED = 0;
    static SEARCHED = 1;
    static CLEARED = 2;
    static WALL_ONLY = 3;
    static REMOVE = 4;

    /**
     * @type {SectorNodeData[]}
     */
    connections = [];
    /**
     * @type {Vec2}
     */
    pos;
    /**
     * @type {number}
     */
    tag;

    /**
     * @param {Vec2} pos 
     * @param {number} tag 
     */
    constructor(pos) {
        this.pos = pos;
        this.tag = SectorNodeData.UNEXPLORED;
    }
}