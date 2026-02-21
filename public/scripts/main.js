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
            colorBuffer.push(vec.x, vec.y, vec.z, vec.w);
            colorBuffer.push(vec.x, vec.y, vec.z, vec.w);
            colorBuffer.push(vec.x, vec.y, vec.z, vec.w);
        }
    }

    // Mouse.lock(); // Editor switch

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

Canvas.init(document.querySelector('canvas.game'));
const editor = new Editor(document.querySelector('canvas.ui'));
editor.enabled = true;
Keys.init();
Mouse.init(editor.canvas); // Editor switch
main(editor);
editor.activeMode.enable(); // Editor switch