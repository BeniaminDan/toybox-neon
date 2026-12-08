import { MIXED, nextColour } from "./colours.js";
import { verseFor } from "./faith.js";
import { Fingers } from "./fingers.js";
import { cleanWords, loadFont } from "./lettering.js";
import { clamp } from "./maths.js";
import { Painter } from "./painter.js";
import { moveLine } from "./paths.js";
import { Pointer } from "./pointer.js";
import { Rain } from "./rain.js";
import { freshSeed, seeded } from "./random.js";
import { MOST_ITEMS, boxOf, freeSpot, itemAt, piecesOf } from "./sign.js";
import { decodeSign, encodeSign } from "./sign-code.js";
import { NeonSound } from "./sound.js";
import { Switches } from "./switches.js";
import { makeBar } from "./toy-bar.js";
import { Verse } from "./verse.js";
import { piecePaths } from "./tube-art.js";
import { floorHeight } from "./walls.js";

const BASE_SIZE = 520; // px; on a screen this size the sign is drawn at its natural size
const TOP = 64; // px kept clear at the top for the corner buttons
const MARGIN = 18; // px kept clear round the sign
const LETTER_GAP = 0.07; // seconds between letters striking when words go up
const START_GAP = 0.18; // seconds between items lighting when the toy opens

// The toy: a wall, the pavement under it, and the sign you make on it.
// Sizes are in CSS pixels; the sign itself is in sign units round the middle of the wall.
export class NeonToy {
    #entries = new Map(); // item -> its pieces, ready to draw
    #dragging = null;
    #versesSeen = new Set();

    constructor(host, canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");
        this.rng = seeded(freshSeed());
        this.wallSeed = freshSeed();
        this.W = this.H = this.floor = 1;
        this.view = { x: 0, y: 0, scale: 1 };
        this.time = 0;
        this.items = [];
        this.mixed = "pink";
        this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

        this.sound = new NeonSound();
        this.rain = new Rain(this.rng);
        this.verse = new Verse(host);
        this.bar = makeBar(this, host);
        this.fingers = new Fingers(this);
        this.painter = new Painter(this);
        this.switches = new Switches(this);
        new Pointer(canvas, {
            press: (at) => this.fingers.press(at),
            drag: (at) => this.fingers.drag(at),
            release: (at, cancelled) => this.fingers.release(at, cancelled),
        });
        this.#load(this.bar.get("sign"));
    }

    // Opening: fetch the fonts the sign needs, then light it up an item at a time.
    async #load(code) {
        const items = decodeSign(code);
        const fonts = new Set(items.filter((item) => item.type === "words").map((item) => item.font));
        await Promise.all([...fonts].map((font) => loadFont(font).catch(() => {})));
        items.forEach((item, i) => this.#enter(item, 0.4 + i * START_GAP));
        this.items = [...items, ...this.items]; // anything drawn while the fonts came in goes on top
        this.#fit();
    }

    resize(W, H) {
        Object.assign(this, { W, H, floor: H - floorHeight(H) });
        this.#fit();
        this.repaint();
    }

    // The scale and middle of the sign: as big as the screen allows, shrunk if the sign
    // wouldn't fit (say, a laptop's sign opened on a phone).
    #fit() {
        const { W, floor } = this;
        const top = TOP;
        const bottom = floor - MARGIN;
        let scale = clamp(Math.min(W, bottom - top) / BASE_SIZE, 0.5, 1.6);
        const box = this.#signBox();
        if (box) {
            const half = (bottom - top) / 2;
            const across = Math.max(-box.left, box.right, 1);
            const down = Math.max(-box.top, box.bottom, 1);
            scale = Math.min(scale, (W / 2 - MARGIN) / across, (half - MARGIN) / down);
        }
        this.view = { x: W / 2, y: (top + bottom) / 2, scale };
        this.restyle();
    }

    #signBox() {
        if (!this.items.length) return null;
        const boxes = this.items.map((item) => this.#entry(item).box);
        return {
            left: Math.min(...boxes.map((box) => box.left)),
            right: Math.max(...boxes.map((box) => box.right)),
            top: Math.min(...boxes.map((box) => box.top)),
            bottom: Math.max(...boxes.map((box) => box.bottom)),
        };
    }

    // The wall, painted once for this size, wall and weather.
    repaint() {
        const { W, H } = this;
        const wet = this.bar.get("rain") === true;
        this.painter.resize(this.bar.get("wall"), wet, this.wallSeed);
        this.rain.resize(W, H, this.floor);
        this.sound.rain(wet && !this.calm);
        this.restyle();
    }

    // Tube thickness, glow or wetness changed: every glow needs painting again.
    restyle() {
        for (const entry of this.#entries.values()) for (const piece of entry.pieces) piece.glow = null;
        this.painter.glassChanged();
    }

    style() {
        const { width, glow, rain } = this.bar.state();
        return { width: width / 100, glow: glow / 100, wet: rain === true };
    }

    // ---- The sign ----

    // The pieces an item is drawn as.
    pieces(item) {
        return this.#entry(item).pieces;
    }

    // The item being dragged and how far, if any.
    get dragging() {
        return this.#dragging;
    }

    toSign({ x, y }) {
        const { view } = this;
        return { x: (x - view.x) / view.scale, y: (y - view.y) / view.scale };
    }

    itemAt(x, y, reach) {
        return itemAt([...this.items].reverse(), (item) => this.#entry(item).pieces, x, y, reach);
    }

    // The colour a new tube will be: Mixed moves on one colour per tube.
    peekColour() {
        const colour = this.bar.get("colour");
        return colour === MIXED ? this.mixed : colour;
    }

    #takeColour() {
        const colour = this.peekColour();
        if (this.bar.get("colour") === MIXED) this.mixed = nextColour(this.mixed);
        return colour;
    }

    addLine(line) {
        this.#add({ type: "line", colour: this.#takeColour(), off: false, line });
    }

    async putUpWords() {
        const font = this.bar.get("font");
        const glyphs = await loadFont(font);
        const text = cleanWords(this.bar.get("words"), glyphs);
        if (!text) {
            this.bar.toast("Type some words first");
            return;
        }
        const colour = this.bar.get("colour") === MIXED ? MIXED : this.#takeColour();
        this.#place({ type: "words", colour, off: false, x: 0, y: 0, font, size: this.bar.get("size"), text });
    }

    putUpStamp(stamp) {
        this.#place({
            type: "stamp",
            colour: this.#takeColour(),
            off: false,
            x: 0,
            y: 0,
            stamp,
            size: this.bar.get("size"),
        });
    }

    // Puts a new item where it covers the least of the sign.
    #place(item) {
        const box = boxOf(piecesOf(item));
        const space = this.#space();
        const boxes = this.items.map((other) => this.#entry(other).box);
        const spot = freeSpot(boxes, box.right - box.left, box.bottom - box.top, space);
        item.x = Math.round(spot.x - (box.left + box.right) / 2);
        item.y = Math.round(spot.y - (box.top + box.bottom) / 2);
        if (!this.#add(item)) return;
        this.bar.toast("Drag it to move it");
        const verse = verseFor(item);
        if (verse && !this.#versesSeen.has(verse)) {
            this.#versesSeen.add(verse);
            this.verse.show(verse);
        }
    }

    #add(item) {
        if (this.items.length >= MOST_ITEMS) {
            this.bar.toast("The wall is full. Undo or Clear to make room.");
            return false;
        }
        this.items.push(item);
        this.#enter(item, 0);
        this.#changed();
        return true;
    }

    undo() {
        const item = this.items.pop();
        if (!item) return;
        this.#entries.delete(item);
        this.sound.click();
        this.#changed();
    }

    clear() {
        if (!this.items.length) return;
        this.items = [];
        this.#entries.clear();
        this.sound.click();
        this.#changed();
    }

    toggle(item) {
        item.off = !item.off;
        if (item.off) this.sound.click(this.pan(item));
        else this.#enter(item, 0);
        this.#changed();
    }

    // Dragging a tube: it follows the finger (but stays on the wall), and settles on drop.
    drag(item, dx, dy) {
        if (this.#dragging?.item !== item) this.painter.glassChanged();
        const { box } = this.#entry(item);
        const space = this.#space();
        // A tube already partly off the wall (the screen got smaller) may still come back.
        dx = clamp(dx, Math.min(space.left - box.left, 0), Math.max(space.right - box.right, 0));
        dy = clamp(dy, Math.min(space.top - box.top, 0), Math.max(space.bottom - box.bottom, 0));
        this.#dragging = { item, dx, dy };
    }

    // The part of the wall the sign may use, in sign units.
    #space() {
        const { view, W, floor } = this;
        return {
            left: (MARGIN - view.x) / view.scale,
            right: (W - MARGIN - view.x) / view.scale,
            top: (TOP - view.y) / view.scale,
            bottom: (floor - MARGIN - view.y) / view.scale,
        };
    }

    drop(item) {
        const moved = this.#dragging;
        this.#dragging = null;
        if (!moved || moved.item !== item) return;
        const dx = Math.round(moved.dx);
        const dy = Math.round(moved.dy);
        if (item.type === "line") item.line = moveLine(item.line, dx, dy);
        else Object.assign(item, { x: item.x + dx, y: item.y + dy });
        const old = this.#entries.get(item);
        this.#entries.delete(item);
        const entry = this.#entry(item);
        entry.pieces.forEach((piece, i) => Object.assign(piece, { since: old?.pieces[i]?.since ?? -Infinity }));
        this.#changed();
    }

    #changed() {
        this.painter.glassChanged();
        this.bar.set("sign", encodeSign(this.items));
    }

    // Starts an item's pieces striking `delay` seconds from now, a letter at a time.
    #enter(item, delay) {
        const entry = this.#entry(item);
        entry.pieces.forEach((piece, i) => {
            piece.since = this.calm ? -Infinity : this.time + delay + i * LETTER_GAP;
        });
    }

    #entry(item) {
        let entry = this.#entries.get(item);
        if (!entry) {
            const pieces = piecesOf(item).map((piece) => ({
                ...piece,
                paths: piecePaths(piece),
                box: boxOf([piece]),
                glow: null,
                since: -Infinity,
                stutterUntil: 0,
                steady: false,
                bright: false,
            }));
            const box = pieces.length ? boxOf(pieces) : { left: 0, right: 0, top: 0, bottom: 0 };
            entry = { pieces, box };
            this.#entries.set(item, entry);
        }
        return entry;
    }

    // Where an item sits, from -1 (left edge) to 1 (right edge), to place its sounds.
    pan(item) {
        const box = this.#entry(item).box;
        return clamp((((box.left + box.right) / 2) * this.view.scale) / (this.W / 2), -1, 1);
    }

    // ---- Each frame ----

    frame(seconds) {
        this.time += seconds;
        const raining = this.bar.get("rain") === true;
        if (raining && !this.calm) this.rain.update(seconds);
        this.switches.maybeStutter();
        const { live, whole } = this.switches.levels();
        this.painter.draw(this.ctx, live, whole, raining);
        this.switches.hum(live, whole);
    }
}
