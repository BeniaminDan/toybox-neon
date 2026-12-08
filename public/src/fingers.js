import { lengthOf, simplify } from "./paths.js";

const REACH = 16; // px from a tube that still counts as touching it
const MOVE = 8; // px a finger has to travel on a tube before it drags it
const STEP = 3; // px between points of a line being drawn
const SHORTEST = 12; // px; a line shorter than this was a tap
const NEATNESS = 1.1; // px of wobble taken out of a drawn line

// What each finger (or the mouse) is doing: drawing a new tube, or touching one to switch it
// or drag it somewhere else. Everything is in sign units except the thresholds above.
export class Fingers {
    #touches = new Map();
    used = false; // browsers only allow a buzz once you've touched the page

    constructor(toy) {
        this.toy = toy;
    }

    get drawing() {
        return [...this.#touches.values()].filter((touch) => touch.line);
    }

    press(at) {
        const { toy } = this;
        this.used = true;
        toy.sound.wake();
        const point = toy.toSign(at);
        const scale = toy.view.scale;
        const item = toy.itemAt(point.x, point.y, REACH / scale);
        if (item) this.#touches.set(at.id, { item, from: point, moved: false });
        else this.#touches.set(at.id, { line: [point.x, point.y], colour: toy.peekColour() });
    }

    drag(at) {
        const touch = this.#touches.get(at.id);
        if (!touch) return;
        const { toy } = this;
        const point = toy.toSign(at);
        const scale = toy.view.scale;
        if (touch.line) {
            const { line } = touch;
            const dx = point.x - line[line.length - 2];
            const dy = point.y - line[line.length - 1];
            if (Math.hypot(dx, dy) * scale >= STEP) line.push(point.x, point.y);
            return;
        }
        const dx = point.x - touch.from.x;
        const dy = point.y - touch.from.y;
        if (!touch.moved && Math.hypot(dx, dy) * scale < MOVE) return;
        touch.moved = true;
        toy.drag(touch.item, dx, dy);
    }

    release(at, cancelled) {
        const touch = this.#touches.get(at.id);
        if (!touch) return;
        this.#touches.delete(at.id);
        const { toy } = this;
        const scale = toy.view.scale;
        if (touch.line) {
            if (!cancelled && lengthOf(touch.line) * scale >= SHORTEST) {
                toy.addLine(simplify(touch.line, NEATNESS / scale).map(Math.round));
            }
            return;
        }
        if (touch.moved) toy.drop(touch.item);
        else if (!cancelled) toy.toggle(touch.item);
    }
}
