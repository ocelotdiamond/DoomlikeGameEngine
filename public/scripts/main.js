const camera = {
    xPos: 0,
    yPos: 0,
    zPos: -1.5,
    xRot: 0,
    yRot: 0
};

let ptrLocked = false;

let mouse = {
    movementX: 0,
    movementY: 0
};

async function main() {
    const mainWrapper = await Canvas.createProgramFromURLs('shaders/color.vert', 'shaders/color.frag');
    const lightingWrapper = await Canvas.createProgramFromURLs('shaders/color.vert', 'shaders/color.frag');

    Canvas.doBackfaceCulling();
    Canvas.doDepthTest();
    Canvas.setBlendingDefault(); // Transparency

    const posBuffer = mainWrapper.getBuffer('a_position', 3, true);
    const colorBuffer = mainWrapper.getBuffer('a_color', 4, true);

    const lightPosBuffer = lightingWrapper.getBuffer('a_position', 3, true);
    const lightColorBuffer = lightingWrapper.getBuffer('a_color', 4, true);

    const size = 1.0625;

    const points = Shape.cube(0, 0, 0, -size, -size, -size);
    const colors = [];

    const presetColors = [[0, 1, 1, 1], [1, 0, 1, 1], [1, 1, 0, 1], [1, 0, 0, 1], [0, 1, 0, 1], [0, 0, 1, 1]];

    for (let i = 0; i < points.length; i += 3) {
        colors.push(0, 0, 0, 1);
    }

    for (let i = 0; i < points.length; i += 3) {
        colors.push(...(presetColors[Math.floor(i / 18)]));
    }

    points.push(...Shape.cube(0, 0, 0));

    posBuffer.push(...points);
    colorBuffer.push(...colors);

    lightPosBuffer.push(...Shape.cube(0, 0, 0.25, 0.5, 0.5, 0.5));

    for (let i = 0; i < 36; i++) {
        const color = presetColors[Math.ceil(presetColors.length - i / 6 - 1)];
        lightColorBuffer.push(color[0]);
        lightColorBuffer.push(color[1]);
        lightColorBuffer.push(color[2]);
        lightColorBuffer.push(color[3] * 0.5);
    }

    console.log(lightColorBuffer.data);

    Canvas.canvas.addEventListener('click', async () => {
        await Canvas.canvas.requestPointerLock();
    });

    document.addEventListener('pointerlockchange', () => {
        ptrLocked = document.pointerLockElement === Canvas.canvas;
    });

    Canvas.canvas.addEventListener('mousemove', e => {
        mouse.movementX += e.movementX;
        mouse.movementY += e.movementY;
    });

    posBuffer.updateData();
    colorBuffer.updateData();

    lightPosBuffer.updateData();
    lightColorBuffer.updateData();

    // Allows the polygonOffset trickery later
    Canvas.gl.enable(Canvas.gl.POLYGON_OFFSET_FILL);

    loop(0, 0, mainWrapper, lightingWrapper);
}

/**
 * @param {number} time 
 * @param {number} lastTime 
 * @param {ProgramWrapper} mainWrapper 
 * @param {ProgramWrapper} lightingWrapper 
 */
function loop(time, lastTime, mainWrapper, lightingWrapper) {
    requestAnimationFrame(now => {loop(now, time, mainWrapper, lightingWrapper)});

    const deltaTime = time - lastTime;

    getInput(deltaTime);

    const cameraMatrix = Mat4.getPerspective(0.5 * Math.PI, Canvas.aspectRatio, 1e-2, 1e+2).rotateX(camera.xRot).rotateY(camera.yRot).transform(camera.xPos, camera.yPos, camera.zPos);
    const modelMatrix = Mat4.getTransformation(0, 0, 0);

    const matrix = cameraMatrix.multiply(modelMatrix);

    mainWrapper.setUniformM4('u_matrix', matrix, true);
    lightingWrapper.setUniformM4('u_matrix', matrix, true);

    Canvas.clear(0, 0, 0, 0);

    mainWrapper.draw();

    Canvas.gl.depthMask(false); // DON'T write to depth buffer during this - otherwise will mess up further light draws
    Canvas.gl.depthFunc(Canvas.gl.LEQUAL); // Helps a little with z-fighting
    // Push light geometry a little towards camera in camera-space
    // Further reading:
    // https://stackoverflow.com/a/45317626
    // https://registry.khronos.org/OpenGL-Refpages/gl4/html/glPolygonOffset.xhtml
    Canvas.gl.polygonOffset(-1, -4);

    lightingWrapper.draw();

    // Reset everything :)
    Canvas.gl.depthMask(true);
    Canvas.gl.depthFunc(Canvas.gl.LESS);
    Canvas.gl.polygonOffset(0, 0);
}

/**
 * @param {number} deltaTime
 */
function getInput(deltaTime) {
    const movementSpeed = 0.005 * deltaTime;
    const turningSpeed = 0.0075;

    const halfPI = Math.PI * 0.5;
    const twoPI = Math.PI * 2;

    if (Keys.w) {
        camera.zPos += movementSpeed * Math.cos(camera.yRot);
        camera.xPos -= movementSpeed * Math.sin(camera.yRot);
    }
    if (Keys.s) {
        camera.zPos -= movementSpeed * Math.cos(camera.yRot);
        camera.xPos += movementSpeed * Math.sin(camera.yRot);
    }
    if (Keys.a) {
        camera.xPos += movementSpeed * Math.cos(camera.yRot);
        camera.zPos += movementSpeed * Math.sin(camera.yRot);
    }
    if (Keys.d) {
        camera.xPos -= movementSpeed * Math.cos(camera.yRot);
        camera.zPos -= movementSpeed * Math.sin(camera.yRot);
    }
    if (Keys[' ']) {
        camera.yPos -= movementSpeed;
    }
    if (Keys.shift) {
        camera.yPos += movementSpeed;
    }

    if (ptrLocked) {
        camera.xRot = Math.min(Math.max(camera.xRot + mouse.movementY * turningSpeed, -halfPI), halfPI);
        camera.yRot = ((camera.yRot + mouse.movementX * turningSpeed) % twoPI + twoPI) % twoPI;
    }

    mouse.movementX = 0;
    mouse.movementY = 0;
}

// main();

// const sect = Sector.fromPointLineData([new Vec2(0, 0)], [new Vec2(0, 0)]);
// const sect = Sector.fromPointLineData([new Vec2(0, 0), new Vec2(1, 0), new Vec2(0, 1), new Vec2(1, 1)], [new Vec2(0, 1), new Vec2(1, 3), new Vec2(3, 2), new Vec2(2, 0)]);
/*const sect = Sector.fromPointLineData([
    new Vec2(2, 0),
    new Vec2(5, 0),
    new Vec2(7, 2),
    new Vec2(7, 5),
    new Vec2(5, 7),
    new Vec2(2, 7),
    new Vec2(0, 5),
    new Vec2(0, 2),
    new Vec2(3, 3),
    new Vec2(4, 3),
    new Vec2(4, 4),
    new Vec2(3, 4)
], [
    new Vec2(0, 1),
    new Vec2(1, 2),
    new Vec2(2, 3),
    new Vec2(3, 4),
    new Vec2(4, 5),
    new Vec2(5, 6),
    new Vec2(6, 7),
    new Vec2(7, 0),
    new Vec2(8, 9),
    new Vec2(9, 10),
    new Vec2(10, 11),
    new Vec2(11, 8),
    new Vec2(7, 8)
], 5, 10);*/
const sect = Sector.fromPointLineData([
    new Vec2(0, 0),
    new Vec2(2, 0),
    new Vec2(4, 0),
    new Vec2(4, 2),
    new Vec2(0, 2),
    new Vec2(2, 1),
    new Vec2(1, 1),
    new Vec2(3, 1),
], [
    new Vec2(0, 1),
    new Vec2(1, 2),
    new Vec2(2, 3),
    new Vec2(3, 4),
    new Vec2(4, 0),
    new Vec2(5, 1),
    new Vec2(5, 6),
    new Vec2(5, 7),
]);

console.log(sect);