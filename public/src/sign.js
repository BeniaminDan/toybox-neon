import { MIXED, nextColour } from "./colours.js";
import { letterLines } from "./lettering.js";
import { boundsOf, distanceToLine, smooth } from "./paths.js";
import { stampParts } from "./stamps.js";

// A sign is a list of items: lines you drew, words you typed and ready-made signs. Each item
// turns into pieces, one tube of one colour each, in "sign units" around the middle of the wall.

export const SIZES = { small: 70, medium: 110, big: 170 }; // sign units to the em of typed words
const STAMP_SCALE = 1.3; // a ready-made sign is this many ems across
export const MOST_ITEMS = 120;

export function piecesOf(item) {
    const { x = 0, y = 0 } = item;
    const place = (lines) => lines.map((line) => line.map((value, i) => value + (i % 2 ? y : x)));
    if (item.type === "line") return [{ colour: item.colour, lines: place([smooth(item.line)]) }];
    if (item.type === "words") {
        let colour = item.colour === MIXED ? "pink" : item.colour;
        return letterLines(item.text, item.font, SIZES[item.size]).map((lines) => {
            const piece = { colour, lines: place(lines) };
            if (item.colour === MIXED) colour = nextColour(colour);
            return piece;
        });
    }
    return stampParts(item.stamp, SIZES[item.size] * STAMP_SCALE).map((part) => ({
        colour: part.colour ?? item.colour,
        lines: place(part.lines),
    }));
}

export const boxOf = (pieces) => boundsOf(pieces.flatMap((piece) => piece.lines));

// The item nearest (x, y), if one is within `reach`. Later items sit on top.
export function itemAt(items, piecesFor, x, y, reach) {
    let best = null;
    let nearest = reach;
    for (const item of items) {
        for (const piece of piecesFor(item)) {
            for (const line of piece.lines) {
                const distance = distanceToLine(x, y, line);
                if (distance <= nearest) {
                    nearest = distance;
                    best = item;
                }
            }
        }
    }
    return best;
}

// Where a new item of this width and height covers the least of the others (with a little
// room round each), nearest the middle of the space when several spots are clear.
export function freeSpot(boxes, width, height, space) {
    const ROOM = 14; // sign units kept between items
    const overlap = (x, y) => {
        let total = 0;
        for (const box of boxes) {
            const across = Math.min(x + width / 2, box.right + ROOM) - Math.max(x - width / 2, box.left - ROOM);
            const down = Math.min(y + height / 2, box.bottom + ROOM) - Math.max(y - height / 2, box.top - ROOM);
            if (across > 0 && down > 0) total += across * down;
        }
        return total;
    };
    const middleX = (space.left + space.right) / 2;
    const middleY = (space.top + space.bottom) / 2;
    const spreadX = Math.max(0, (space.right - space.left - width) / 2);
    const spreadY = Math.max(0, (space.bottom - space.top - height) / 2);
    let best = null;
    const STEPS = 12;
    for (let i = -STEPS; i <= STEPS; i++) {
        for (let j = -STEPS; j <= STEPS; j++) {
            const x = middleX + (spreadX * i) / STEPS;
            const y = middleY + (spreadY * j) / STEPS;
            const score = overlap(x, y) * 1000 + Math.hypot(x - middleX, (y - middleY) * 1.5);
            if (!best || score < best.score) best = { x, y, score };
        }
    }
    return { x: Math.round(best.x), y: Math.round(best.y) };
}
