class Level {
    /**
     * @type {Sector[]}
     */
    sectors;
    /**
     * @type {Mesh3D}
     */
    cachedMesh = null;

    /**
     * @param {Sector[]} sectors 
     */
    constructor(sectors) {
        this.sectors = sectors;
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
     * @param {*} levelData 
     * @returns {Level}
     */
    static load(levelData) {
        const sectorData = levelData.sectors;

        const level = new Level([]);

        for (let i = 0; i < sectorData.length; i++) {
            const sectorDatum = sectorData[i];

            try {
                const sectorPoints = sectorDatum.points;
                const points = [];

                for (let i = 0; i < sectorPoints.length; i += 2) {
                    points.push(new Vec2(sectorPoints[i], sectorPoints[i + 1]));
                }

                const sectorLines = sectorDatum.lines;
                const lines = [];

                for (let i = 0; i < sectorLines.length; i += 2) {
                    lines.push(new Vec2(sectorLines[i], sectorLines[i + 1]));
                }

                const sectorWallData = sectorDatum.wallData;
                const wallData = [];

                for (let i = 0; i < sectorWallData.length; i++) {
                    wallData.push(new SectorWallData(sectorWallData[i]));
                }

                const sector = Sector.fromPointLineData(level, points, lines, wallData, sectorDatum.floorHeight, sectorDatum.ceilingHeight);

                if (sector) {
                    level.appendSector(sector);
                }
            } catch (err) {
                console.warn('Sector ' + i + ' load failed!\n' + err);
            }
        }

        const sectors = level.sectors;

        for (let i = 0; i < sectors.length; i++) {
            try {
                sectors[i].getMesh();
            } catch (err) {
                console.warn('Sector ' + i + ' meshing failed!\n' + err);
            }
        }

        return level;
    }

    /**
     * @param {string} link 
     * @returns {Promise<Level>}
     */
    static async loadFromFile(link) {
        const levelJSON = await (await fetch(link)).json();

        return this.load(levelJSON);
    }
}

class Sector {
    /**
     * @type {Level}
     */
    level;
    /**
     * @type {number}
     */
    floorHeight;
    /**
     * @type {number}
     */
    floorHeight;
    /**
     * @type {number}
     */
    ceilingHeight;
    /**
     * @type {Line2D[]}
     */
    wallGeometry;
    /**
     * @type {SectorWallData[]}
     */
    wallData;
    /**
     * @type {Polygon}
     */
    floorGeometry;
    /**
     * @type {Mesh3D|null}
     */
    cachedMesh = null;

    /**
     * @param {Level} level 
     * @param {number} floorHeight 
     * @param {number} ceilingHeight 
     * @param {Line2D[]} wallGeometry 
     * @param {SectorWallData[]} wallData 
     * @param {Polygon} floorGeometry 
     */
    constructor(level, floorHeight, ceilingHeight, wallGeometry, wallData, floorGeometry) {
        this.level = level;
        this.floorHeight = floorHeight;
        this.ceilingHeight = ceilingHeight;
        this.wallGeometry = wallGeometry;
        this.wallData = wallData;
        this.floorGeometry = floorGeometry;
    }

    get mesh() {
        return this.cachedMesh ?? this.getMesh();
    }

    /**
     * @returns {Mesh3D}
     */
    getMesh() {
        const swapMatrix = Mat4.identity;

        swapMatrix[5] = 0;
        swapMatrix[6] = 1;
        swapMatrix[9] = 1;
        swapMatrix[10] = 0;

        swapMatrix.transform(0, 0, this.floorHeight);

        const finalMesh = Mesh3D.fromMesh2D(this.floorGeometry.mesh, swapMatrix);
        const ceilingMesh = finalMesh.copy();
        ceilingMesh.invert();

        const sectorHeight = this.ceilingHeight - this.floorHeight;

        ceilingMesh.transform(Mat4.getTransformation(0, sectorHeight, 0));

        finalMesh.combine(ceilingMesh);

        const wallMesh = new Mesh3D([]);
        
        for (let i = 0; i < this.wallGeometry.length; i++) {
            switch (this.wallData[i].data.type) {
                case 0: // Normal wall, standard stuff
                    wallMesh.combine(this.wallGeometry[i].extrude(0, sectorHeight));
                    break;
                case 1: // Connection to other sector
                    const otherSector = this.level.sectors[this.wallData[i].data.connection];
                    const floorDifference = otherSector.floorHeight - this.floorHeight;
                    if (floorDifference > 0) {
                        console.log(0, floorDifference);
                        wallMesh.combine(this.wallGeometry[i].extrude(0, floorDifference));
                    }
                    const ceilingDifference = this.ceilingHeight - otherSector.ceilingHeight;
                    if (ceilingDifference > 0) {
                        console.log(otherSector.ceilingHeight, this.ceilingHeight);
                        wallMesh.combine(this.wallGeometry[i].extrude(otherSector.ceilingHeight - this.floorHeight, this.ceilingHeight - this.floorHeight));
                    }
                    break;
                default:
                    throw new Error('Invalid wall data type');
                
            }
        }

        wallMesh.transform(swapMatrix);

        finalMesh.combine(wallMesh);

        this.cachedMesh = finalMesh;

        return finalMesh;
    }

    /**
     * THIS FUNCTION FAILS FOR SO MANY EDGE CASES! :sob:
     * TODO: FIX THIS MESS
     * @param {Level} level
     * @param {Vec2[]} points 
     * @param {Vec2[]} lines Pairs of indexes into the points array
     * @param {SectorWallData[]} wallData Each element in this array corresponds to the element with the same index in `lines`
     * @param {number} floorHeight 
     * @param {number} ceilingHeight 
     * @returns {Sector} floorData -> Guaranteed to be clockwise
     */
    static fromPointLineData(level, points, lines, wallData, floorHeight, ceilingHeight) {
        if (points.length === 0 || lines.length === 0 || lines.length !== wallData.length) {
            throw new Error('Invalid level geometry');
        }

        /**
         * @type {SectorNodeData[]}
         */
        const nodeData = [];

        for (let i = 0; i < points.length; i++) {
            nodeData.push(new SectorNodeData(points[i]));
        }

        // Save a reference to each node to retrieve wall data
        const savedPointOrder = [];

        for (let i = 0; i < nodeData.length; i++) {
            savedPointOrder.push(nodeData[i]);
        }

        // Remove duplicate lines
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const min = Math.min(line.x, line.y);
            const max = Math.max(line.x, line.y);
            if (min === max) {
                lines.splice(i, 1);
                wallData.splice(i, 1);
                i--;
                continue;
            }

            for (let j = i + 1; j < lines.length; j++) {
                const other = lines[j];
                const otherMin = Math.min(other.x, other.y);
                const otherMax = Math.max(other.x, other.y);
                if (min === otherMin && max === otherMax) {
                    lines.splice(j, 1);
                    wallData.splice(j, 1);
                    j--;
                }
            }
        }

        // Generate graph
        for (let i = 0; i < lines.length; i++) {
            const ix = lines[i].x;
            const iy = lines[i].y;
            const start = nodeData[ix];
            const end = nodeData[iy];
            start.connections.push(end);
            end.connections.push(start);
            start.connectionInfo.push(wallData[i]);
            end.connectionInfo.push(wallData[i]);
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

            polygonDataLists.push(currentPolygon);
        }

        let largestPolygonIndex = -1;
        let maxPolygonArea = -1;

        const polygonAreas = [];

        // Order largest polygon ahead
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
        const wallOutputData = []; // I mean I can't call it `wallData` again, can I?

        for (let i = 0; i < polygonDataLists.length; i++) {
            const orderedLoopNodes = [];
            const polygonNodes = [];

            let currentNode = null;

            const polygonData = polygonDataLists[i];

            for (let j = 0; j < polygonData.length; j++) {
                if (polygonData[j].tag === SectorNodeData.CLEARED) {
                    currentNode = polygonData[j];
                    break;
                }
            }

            if (currentNode === null) {
                continue;
            }

            polygonNodes.push(new PolygonNode(currentNode.pos));

            let endData = null;

            for (let j = currentNode.connections.length - 1; j >= 0; j--) {
                if (currentNode.connections[j].tag === SectorNodeData.CLEARED) {
                    endData = currentNode.connectionInfo[j];
                    break;
                }
            }

            while (true) {
                currentNode.tag = SectorNodeData.UNEXPLORED;
                orderedLoopNodes.push(currentNode);

                let foundClear = false;

                for (let j = 0; j < currentNode.connections.length; j++) {
                    const connection = currentNode.connections[j];

                    if (connection.tag === SectorNodeData.CLEARED) {
                        wallOutputData.push(currentNode.connectionInfo[j]);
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
                node.tag = SectorNodeData.CLEARED;
            }

            if (endData) {
                wallOutputData.push(endData);
            }

            const polygon = new Polygon(polygonNodes);

            polygons.push(polygon);
        }

        const largestPolygon = polygons[largestPolygonIndex];

        // Ensure it's clockwise
        if (largestPolygon.winding < 0) {
            largestPolygon.invert();
        }

        const wallGeometry = [];

        for (let i = 0; i < polygons.length; i++) {
            const currentPolygon = polygons[i];

            const currentWinding = currentPolygon.winding;

            if (currentWinding === 0) {
                continue;
            }

            if (i !== largestPolygonIndex && currentWinding > 0) {
                currentPolygon.invert();
            }

            const vertexCount = currentPolygon.nodes.length;
            for (let j = 0; j < vertexCount; j++) {
                const currentNode = currentPolygon.nodes[j];
                const nextNode = currentNode.next;
                wallGeometry.push(new Line2D(currentNode.pos, nextNode.pos));
            }
        }

        for (let i = 0; i < nodeData.length; i++) {
            const node = nodeData[i];
            if (node.tag === SectorNodeData.WALL_ONLY) {
                for (let j = 0; j < node.connections.length; j++) {
                    const connection = node.connections[j];

                    wallGeometry.push(new Line2D(node.pos, connection.pos));
                    wallOutputData.push(node.connectionInfo[j]);

                    if (connection.tag !== SectorNodeData.WALL_ONLY) {
                        wallGeometry.push(new Line2D(connection.pos, node.pos));
                        wallOutputData.push(node.connectionInfo[j]);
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

        largestPolygon.removeCollinearVertexes();

        return new Sector(level, floorHeight, ceilingHeight, wallGeometry, wallOutputData, largestPolygon);
    }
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
     * @type {SectorWallData[]}
     */
    connectionInfo = [];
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

class SectorWallData {
    /**
     * @type {*}
     */
    data;

    /**
     * @param {*} data 
     */
    constructor(data) {
        this.data = data;
    }
}