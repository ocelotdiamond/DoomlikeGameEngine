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
    const wrapper = await Canvas.createProgramFromURLs('shaders/color.vert', 'shaders/color.frag');

    Canvas.doBackfaceCulling();
    Canvas.doDepthTest();

    const posBuffer = wrapper.getBuffer('a_position', 3, true);
    const colorBuffer = wrapper.getBuffer('a_color', 4, true);

    const radius = 0;

    for (let x = -radius; x < 1 + radius; x++) {
        for (let y = -radius; y < 1 + radius; y++) {
            for (let z = -radius; z < 1 + radius; z++) {
                const size = 1.0625;

                const points = Shape.cube(x * 2, y * 2, z * 2, -size, -size, -size);
                const colors = [];

                const presetColors = [[0, 1, 1, 1], [1, 0, 1, 1], [1, 1, 0, 1], [1, 0, 0, 1], [0, 1, 0, 1], [0, 0, 1, 1]];

                for (let i = 0; i < points.length; i += 3) {
                    colors.push(0, 0, 0, 1);
                }

                for (let i = 0; i < points.length; i += 3) {
                    colors.push(...(presetColors[Math.floor(i / 18)]));
                }

                points.push(...Shape.cube(x * 2, y * 2, z * 2));

                posBuffer.push(...points);
                colorBuffer.push(...colors);
            }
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

    loop(0, wrapper);
}

function loop(time, wrapper) {
    requestAnimationFrame(time => {loop(time, wrapper)});

    getInput();

    const cameraMatrix = Mat4.getPerspective(0.5 * Math.PI, Canvas.aspectRatio, 1e-2, 1e+2).rotateX(camera.xRot).rotateY(camera.yRot).transform(camera.xPos, camera.yPos, camera.zPos);
    const modelMatrix = Mat4.getTransformation(0, 0, 0);

    const matrix = cameraMatrix.multiply(modelMatrix);

    wrapper.setUniformM4('u_matrix', matrix, true);

    Canvas.clear(0, 0, 0, 0);

    wrapper.updateDraw();
}

function getInput() {
    const movementSpeed = 0.075;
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

main();