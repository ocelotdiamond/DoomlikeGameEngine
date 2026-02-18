/**
 * @param {Editor} editor 
 */
async function main(editor) {
    const mainWrapper = await Canvas.createProgramFromURLs('shaders/color.vert', 'shaders/color.frag');

    const level = await Level.loadFromFile('levels/00.json');

    Canvas.doBackfaceCulling();
    Canvas.doDepthTest();
    Canvas.setBlendingDefault(); // Transparency

    const posBuffer = mainWrapper.getBuffer('a_position', 3, true);
    const colorBuffer = mainWrapper.getBuffer('a_color', 4, true);

    const levelMesh = level.mesh;

    posBuffer.push(...levelMesh.flatten());

    for (let i = 0; i < level.sectors.length; i++) {
        const sector = level.sectors[i];
        const sectorLength = sector.mesh.length;
        for (let j = 0; j < sectorLength; j++) {
            const h = j / sectorLength;
            const vec = new Vec4(h, 1, 1, 1);
            vec.toRGB();
            colorBuffer.push(vec[0], vec[1], vec[2], vec[3]);
            colorBuffer.push(vec[0], vec[1], vec[2], vec[3]);
            colorBuffer.push(vec[0], vec[1], vec[2], vec[3]);
        }
    }

    Mouse.lock();

    posBuffer.updateData();
    colorBuffer.updateData();

    // Allows the polygonOffset trickery later
    Canvas.gl.enable(Canvas.gl.POLYGON_OFFSET_FILL);

    const player = new Player();

    loop(0, 0, player, editor, mainWrapper);
}

/**
 * @param {number} time 
 * @param {number} lastTime 
 * @param {Player} player 
 * @param {Editor} editor 
 * @param {ProgramWrapper} mainWrapper  
 */
function loop(time, lastTime, player, editor, mainWrapper) {
    requestAnimationFrame(now => {loop(now, time, player, editor, mainWrapper)});

    editor.update(time - lastTime);

    if (editor.enabled) {
        editor.clear();
        editor.drawInterface();
    } else {
        player.update(time - lastTime);

        const cameraMatrix = player.getCameraPerspectiveMatrix();

        mainWrapper.setUniformM4('u_matrix', cameraMatrix, true);

        Canvas.clear(0, 0, 0, 0);

        mainWrapper.draw();
    }

    Keys.update();
    Mouse.update();
}

// Canvas.init(document.querySelector('canvas.game'));
// const editor = new Editor(document.querySelector('canvas.ui'));
// Keys.init();
// Mouse.init(Canvas.canvas);
// main(editor);

const tests = [
    // new Line2D(new Vec2(5, 0), new Vec2(0, 5)),
    // new Line2D(new Vec2(0, 5), new Vec2(5, 0)),
    // new Line2D(new Vec2(0, 0), new Vec2(5, 5)),
    // new Line2D(new Vec2(5, 5), new Vec2(0, 0)),
    // new Line2D(new Vec2(0, 0), new Vec2(5, 3)),
    // new Line2D(new Vec2(0, 0), new Vec2(3, 5)),
    // new Line2D(new Vec2(0, 0), new Vec2(5, 0)),
    // new Line2D(new Vec2(0, 0), new Vec2(0, 5)),
    // new Line2D(new Vec2(0, 0), new Vec2(0, 0)),
    // new Line2D(new Vec2(0, 3), new Vec2(3, 0)),
    // new Line2D(new Vec2(0, 0), new Vec2(0, 0.9)),
    new Line2D(new Vec2(9.23, 4.1), new Vec2(3.84, -0.2)),
    new Line2D(new Vec2(-2.05, 3.98), new Vec2(14.46, 21.33)),
    new Line2D(new Vec2(6.6, 4.91), new Vec2(2.3, -12.32)),
    new Line2D(new Vec2(-9.23, -4.1), new Vec2(6.84, -12.2)),
];

const fns = [
    // 'getIntersectingRegions',
    'getPoints',
    'bLine'
]

for (let i = 0; i < tests.length; i++) {
    console.error(`Rendering line (${tests[i].point1.x}, ${tests[i].point1.y}), (${tests[i].point2.x}, ${tests[i].point2.y})`);
    for (let j = 0; j < fns.length; j++) {
        console.warn('Using function: ' + fns[j]);
        const pts = tests[i][fns[j]]();

        const bRect = new Rect(0, 0, 0, 0);
        bRect.min.x = Number.POSITIVE_INFINITY;
        bRect.min.y = Number.POSITIVE_INFINITY;
        bRect.max.x = Number.NEGATIVE_INFINITY;
        bRect.max.y = Number.NEGATIVE_INFINITY;

        for (let i = 0; i < pts.length; i++) {
            bRect.min.x = Math.min(bRect.min.x, pts[i].x);
            bRect.min.y = Math.min(bRect.min.y, pts[i].y);
            bRect.max.x = Math.max(bRect.max.x, pts[i].x);
            bRect.max.y = Math.max(bRect.max.y, pts[i].y);
        }

        console.log('Outputs: (' + pts.map(e => `${e.x}, ${e.y}`).join('), (') + ')');

        const added = new Array((bRect.w + 1) * (bRect.h + 1));

        for (let i = 0; i < added.length; i++) {
            added[i] = ' ';
        }

        for (let i = 0; i < pts.length; i++) {
            added[(pts[i].x - bRect.min.x) + (bRect.w + 1) * (pts[i].y - bRect.min.y)] = '#';
        }

        let str = '';
        for (let i = added.length / (bRect.w + 1) - 1; i >= 0; i--) {
            str += '|'
            for (let j = 0; j < (bRect.w + 1); j++) {
                str += added[i * (bRect.w + 1) + j];
            }
            str += '\n';
        }
        str += '+' + (new Array(bRect.w + 1)).fill('-').join('');
        console.log(str);
    }
}

const r = 10;
const c = 1e+6;

const lines = [];

for (let i = 0; i < c; i++) {
    lines.push(new Line2D(
        new Vec2(Math.floor(Math.random() * r), Math.floor(Math.random() * r)),
        new Vec2(Math.floor(Math.random() * r), Math.floor(Math.random() * r))
    ));
}

const start1 = Date.now();
for (let j = 0; j < c; j++) {
    //lines[j].getIntersectingRegions();
}
console.error('getIntersectingRegions total time: ' + (Date.now() - start1) + 'ms');
console.error('getIntersectingRegions time per call: ' + (Date.now() - start1) / c +'ms');

const start2 = Date.now();
for (let j = 0; j < c; j++) {
    //lines[j].getPoints();
}
console.error('getPoints total time: ' + (Date.now() - start2) + 'ms');
console.error('getPoints time per call: ' + (Date.now() - start2) / c +'ms');

const start3 = Date.now();
for (let j = 0; j < c; j++) {
    //lines[j].bLine();
}
console.error('bLine total time: ' + (Date.now() - start3) + 'ms');
console.error('bLine time per call: ' + (Date.now() - start3) / c +'ms');

const start4 = Date.now();
let n = 0;

for (let i = 0; i < c; i++) {
    for (let j = 0; j < r; j++) {
        n = (n + c) / r;
    }
}
console.error('reference time: ' + (Date.now() - start4) + 'ms');