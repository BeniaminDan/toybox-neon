// How many canvas pixels per screen pixel. Starts as sharp as the screen allows (up to 2) and
// can be lowered when a phone struggles to keep up.
export let RATIO = Math.min(2, globalThis.devicePixelRatio || 1);

export function lowerRatio() {
    if (RATIO <= 1) return false;
    RATIO = Math.max(1, RATIO - 0.25);
    return true;
}

// A canvas off the page for things painted once, `sharpness` canvas pixels per screen pixel.
export function offscreen(width, height, sharpness = RATIO) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * sharpness));
    canvas.height = Math.max(1, Math.round(height * sharpness));
    const ctx = canvas.getContext("2d");
    ctx.setTransform(sharpness, 0, 0, sharpness, 0, 0);
    return { canvas, ctx };
}
