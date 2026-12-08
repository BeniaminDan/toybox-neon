import { offscreen } from "./canvas.js";
import { seeded } from "./random.js";
import { drawReflection } from "./reflection.js";
import { GLOW_SHARPNESS, drawGlass, drawLight, glowPicture, piecePaths } from "./tube-art.js";
import { paintWall } from "./walls.js";

// Draws the toy each frame. What rarely changes (the wall, the glass, the steady lights) is
// painted into pictures once, so most frames only copy those and draw the tubes that change.
export class Painter {
    #layers = {};
    #glassDirty = true; // the wall and the glass of every tube need painting again
    #lightsDirty = true; // the steady lights need painting again
    #baked = false; // whether the steady lights hold the reflection too

    constructor(toy) {
        this.toy = toy;
    }

    // The wall, painted once for this size, wall and weather.
    resize(wall, wet, seed) {
        const { W, H } = this.toy;
        this.#layers.wall = offscreen(W, H);
        paintWall(this.#layers.wall.ctx, W, H, wall, wet, seeded(seed));
        this.#layers.scene = offscreen(W, H);
        this.#layers.lights = offscreen(W, H);
        this.#layers.steadyGlow = offscreen(W, H, GLOW_SHARPNESS);
        this.#layers.light = offscreen(W, H, GLOW_SHARPNESS);
        this.glassChanged();
    }

    glassChanged() {
        this.#glassDirty = this.#lightsDirty = true;
    }

    lightsChanged() {
        this.#lightsDirty = true;
    }

    // `live` holds the pieces drawn one by one as [piece, level, offset]; `whole` is how
    // bright the steady pieces are.
    draw(ctx, live, whole, raining) {
        const { W, H, floor, rain, calm, time } = this.toy;
        // A still, dry sign keeps its reflection with its lights; anything moving draws it each frame.
        const bake = !raining && !live.length;
        if (bake !== this.#baked) this.#lightsDirty = true;
        if (this.#glassDirty) this.#paintGlass();
        if (this.#lightsDirty) this.#paintLights(bake);

        ctx.drawImage(this.#layers.scene.canvas, 0, 0, W, H);
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = whole;
        ctx.drawImage(this.#layers.lights.canvas, 0, 0, W, H);
        ctx.globalAlpha = 1;
        for (const [piece, level, offset] of live) this.#drawPiece(ctx, piece, level, offset);
        ctx.globalCompositeOperation = "source-over";
        this.#drawDragged(ctx);
        this.#drawDrawing(ctx);

        if (bake) return;
        const light = this.#lightMap(live, whole);
        drawReflection(ctx, light, floor, W, H, raining, calm ? 0 : time);
        if (raining) rain.draw(ctx, light);
    }

    #glowOf(piece) {
        piece.glow ??= glowPicture(piece, piece.box, this.toy.view.scale, this.toy.style());
        return piece.glow;
    }

    #drawGlow(ctx, piece, level, offset) {
        const { view } = this.toy;
        const glow = this.#glowOf(piece);
        ctx.globalAlpha = Math.min(1, level);
        ctx.drawImage(
            glow.canvas,
            view.x + (glow.x + (offset?.dx ?? 0)) * view.scale,
            view.y + (glow.y + (offset?.dy ?? 0)) * view.scale,
            glow.w * view.scale,
            glow.h * view.scale,
        );
        ctx.globalAlpha = 1;
    }

    // One piece's glow and tube, at some brightness, maybe moved by a drag.
    #drawPiece(ctx, piece, level, offset) {
        const { view } = this.toy;
        this.#drawGlow(ctx, piece, level, offset);
        ctx.save();
        ctx.translate(view.x + (offset?.dx ?? 0) * view.scale, view.y + (offset?.dy ?? 0) * view.scale);
        ctx.scale(view.scale, view.scale);
        drawLight(ctx, piece, level, this.toy.style().width);
        ctx.restore();
    }

    #inSign(ctx, draw) {
        const { view } = this.toy;
        ctx.save();
        ctx.translate(view.x, view.y);
        ctx.scale(view.scale, view.scale);
        draw();
        ctx.restore();
    }

    // The wall with the glass and brackets of every tube, whether lit or not.
    #paintGlass() {
        this.#glassDirty = false;
        const { toy } = this;
        const { ctx } = this.#layers.scene;
        const { width } = toy.style();
        ctx.drawImage(this.#layers.wall.canvas, 0, 0, toy.W, toy.H);
        this.#inSign(ctx, () => {
            for (const item of toy.items) {
                if (toy.dragging?.item === item) continue;
                for (const piece of toy.pieces(item)) drawGlass(ctx, piece, width);
            }
        });
    }

    // Every steady piece's light, painted together: most frames draw just this and the wall.
    #paintLights(bake) {
        this.#lightsDirty = false;
        this.#baked = bake;
        const { toy } = this;
        const { lights, steadyGlow } = this.#layers;
        steadyGlow.ctx.clearRect(0, 0, toy.W, toy.H);
        lights.ctx.clearRect(0, 0, toy.W, toy.H);
        lights.ctx.globalCompositeOperation = steadyGlow.ctx.globalCompositeOperation = "lighter";
        for (const item of toy.items) {
            for (const piece of toy.pieces(item)) {
                if (!piece.steady) continue;
                this.#drawPiece(lights.ctx, piece, 1, null);
                this.#drawGlow(steadyGlow.ctx, piece, 1, null);
            }
        }
        if (bake) drawReflection(lights.ctx, steadyGlow.canvas, toy.floor, toy.W, toy.H, false, 0);
        lights.ctx.globalCompositeOperation = "source-over";
    }

    // The sign's light at half size, for its reflection and the rain.
    #lightMap(live, whole) {
        if (!live.length && whole === 1) return this.#layers.steadyGlow.canvas;
        const { ctx, canvas } = this.#layers.light;
        const { W, H } = this.toy;
        ctx.globalCompositeOperation = "source-over";
        ctx.clearRect(0, 0, W, H);
        ctx.globalAlpha = whole;
        ctx.drawImage(this.#layers.steadyGlow.canvas, 0, 0, W, H);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "lighter";
        for (const [piece, level, offset] of live) this.#drawGlow(ctx, piece, level, offset);
        return canvas;
    }

    #drawDragged(ctx) {
        const dragging = this.toy.dragging;
        if (!dragging) return;
        const { width } = this.toy.style();
        this.#inSign(ctx, () => {
            ctx.translate(dragging.dx, dragging.dy);
            for (const piece of this.toy.pieces(dragging.item)) drawGlass(ctx, piece, width);
        });
    }

    // Lines still being drawn: bare glass with a faint glow of the colour they'll be.
    #drawDrawing(ctx) {
        const { width } = this.toy.style();
        for (const touch of this.toy.fingers.drawing) {
            if (touch.line.length < 4) continue;
            const piece = { colour: touch.colour, lines: [touch.line] };
            piece.paths = piecePaths(piece);
            this.#inSign(ctx, () => {
                drawGlass(ctx, piece, width);
                ctx.globalCompositeOperation = "lighter";
                drawLight(ctx, piece, 0.3, width);
                ctx.globalCompositeOperation = "source-over";
            });
        }
    }
}
