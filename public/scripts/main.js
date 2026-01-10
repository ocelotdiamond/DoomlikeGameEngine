const camera = {
    xPos: 0,
    yPos: 0,
    zPos: 0,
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
        console.log(sector.wallData);
        const floorLength = sector.floorGeometry.mesh.length;
        for (let j = 0; j < floorLength * 2; j++) {
            const h = j / (floorLength * 2);
            const vec = new Vec4(h, 1, 1, 1);
            vec.toRGB();
            colorBuffer.push(vec[0], vec[1], vec[2], vec[3]);
            colorBuffer.push(vec[0], vec[1], vec[2], vec[3]);
            colorBuffer.push(vec[0], vec[1], vec[2], vec[3]);
        }
        for (let j = 0; j < sector.wallData.length; j++) {
            const power = Math.pow(sector.wallData[j].data / (sector.wallData.length - 1), 2);
            colorBuffer.push(power, power, power, 1);
            colorBuffer.push(power, power, power, 1);
            colorBuffer.push(power, power, power, 1);
            colorBuffer.push(power, power, power, 1);
            colorBuffer.push(power, power, power, 1);
            colorBuffer.push(power, power, power, 1);
        }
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

    mainWrapper.setUniformM4('u_matrix', cameraMatrix, true);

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

main();