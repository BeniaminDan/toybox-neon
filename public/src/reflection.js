const SQUASH = 0.3; // the pavement is seen at a slant, so its reflection is squashed
const STRIP = 3; // px per strip of rippled reflection

// The sign mirrored in the pavement: faint when it's dry, bright and rippling in the rain.
// `light` is the sign's glow at half size.
export function drawReflection(ctx, light, floor, W, H, wet, time) {
    const depth = H - floor;
    ctx.globalCompositeOperation = "lighter";
    for (let y = 0; y < depth; y += STRIP) {
        const fade = 1 - y / depth;
        const sourceY = floor - y / SQUASH;
        if (sourceY < 0) break;
        const wobble = wet ? Math.sin(y * 0.35 + time * 5) * (1.5 + y * 0.05) : 0;
        ctx.globalAlpha = (wet ? 0.6 : 0.2) * fade;
        ctx.drawImage(
            light,
            0,
            sourceY * 0.5 - (STRIP / SQUASH) * 0.5,
            light.width,
            (STRIP / SQUASH) * 0.5,
            wobble,
            floor + y,
            W,
            STRIP,
        );
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
}
