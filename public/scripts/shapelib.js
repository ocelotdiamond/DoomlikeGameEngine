class Shape {
    /**
     * @param {number} x 
     * @param {number} y 
     * @param {number} z 
     * @param {number} [sx=1] 
     * @param {number} [sy=1] 
     * @param {number} [sz=1] 
     * @returns {number[]}
     */
    static cube(x, y, z, sx = 1, sy = 1, sz = 1) {
        const points = [];

        const squareData = [
            0.5, 0.5, 0.5,
            0.5, -.5, 0.5,
            -.5, 0.5, 0.5,
            -.5, 0.5, 0.5,
            0.5, -.5, 0.5,
            -.5, -.5, 0.5
        ];

        for (let i = 0; i < 6; i++) {
            for (let j = 0; j < 6; j++) {
                let f = i<3||j%3<1?j:j+3-j%3*2; // Swaps vertex 2 and 3 in triangles composing quads 4, 5, 6
                points.push(squareData[f*3+(0+i)%3]*Math.sign(i-2.5)*sx+x);
                points.push(squareData[f*3+(1+i)%3]*Math.sign(i-2.5)*sy+y);
                points.push(squareData[f*3+(2+i)%3]*Math.sign(i-2.5)*sz+z);
            }
        }

        return points;
    }
}