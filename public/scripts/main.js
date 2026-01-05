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
    const level0 = await Level.loadFromFile('levels/00.json');
    //const level1 = await Level.loadFromFile('levels/01.json');

    Canvas.doBackfaceCulling();
    Canvas.doDepthTest();
    Canvas.setBlendingDefault(); // Transparency

    const posBuffer = mainWrapper.getBuffer('a_position', 3, true);
    const colorBuffer = mainWrapper.getBuffer('a_color', 4, true);

    const level0Mesh = level0.mesh;
    // const level1Mesh = level1.mesh;

    // level1Mesh.transform(Mat4.getTransformation(10, 0, 0));

    // level0Mesh.combine(level1Mesh);

    level0Mesh.transform(Mat4.getTransformation(-9, -2, -9));

    posBuffer.push(...level0Mesh.flatten());

    for (let i = 0; i < level0Mesh.length; i++) {
        const color = [Math.random(), Math.random(), Math.random(), 1];
        colorBuffer.push(...color);
        colorBuffer.push(...color);
        colorBuffer.push(...color);
    }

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

    // Allows the polygonOffset trickery later
    Canvas.gl.enable(Canvas.gl.POLYGON_OFFSET_FILL);

    loop(0, 0, mainWrapper);
}

/**
 * @param {number} time 
 * @param {number} lastTime 
 * @param {ProgramWrapper} mainWrapper  
 */
function loop(time, lastTime, mainWrapper) {
    requestAnimationFrame(now => {loop(now, time, mainWrapper)});

    const deltaTime = time - lastTime;

    getInput(deltaTime);

    const cameraMatrix = Mat4.getPerspective(0.5 * Math.PI, Canvas.aspectRatio, 1e-2, 1e+2).rotateX(camera.xRot).rotateY(camera.yRot).transform(camera.xPos, camera.yPos, camera.zPos);
    const modelMatrix = Mat4.getTransformation(0, -2, 0);

    const matrix = cameraMatrix.multiply(modelMatrix);

    mainWrapper.setUniformM4('u_matrix', matrix, true);

    Canvas.clear(0, 0, 0, 0);

    mainWrapper.draw();
}

/**
 * @param {number} deltaTime
 */
function getInput(deltaTime) {
    const movementSpeed = 0.005 * deltaTime;
    const turningSpeed = 0.0075;

    const halfPI = Math.PI * 0.5;
    const twoPI = Math.PI * 2;

    if (ptrLocked) {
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
    }

    if (ptrLocked) {
        camera.xRot = Math.min(Math.max(camera.xRot + mouse.movementY * turningSpeed, -halfPI), halfPI);
        camera.yRot = ((camera.yRot + mouse.movementX * turningSpeed) % twoPI + twoPI) % twoPI;
    }

    mouse.movementX = 0;
    mouse.movementY = 0;
}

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
    new Vec2(7, 0),
    new Vec2(6, 7),
    new Vec2(5, 6),
    new Vec2(4, 5),
    new Vec2(3, 4),
    new Vec2(2, 3),
    new Vec2(1, 2),
    new Vec2(0, 1),
    new Vec2(11, 8),
    new Vec2(10, 11),
    new Vec2(9, 10),
    new Vec2(8, 9),
], 0, 8);*/

/*const sect = Sector.fromPointLineData([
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
]);*/

main();