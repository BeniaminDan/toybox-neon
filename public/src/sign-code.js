import { MIXED, isColour } from "./colours.js";
import { MOST_LETTERS, isFont } from "./lettering.js";
import { MOST_ITEMS, SIZES } from "./sign.js";
import { isStamp } from "./stamps.js";

// A sign as short text, for saving it and for links. Items are split by "~" and their parts
// by "."; a drawn line is its points as small steps packed into URL-safe base64.
//   line:  l.colour.off.points
//   words: w.colour.off.x.y.font.size.text
//   stamp: s.colour.off.x.y.stamp.size

const MOST_POINTS = 1500; // per drawn line
const FAR = 100000; // sign units; anything further out is broken

export function encodeSign(items) {
    return items
        .map((item) => {
            const head = [item.type[0], item.colour, item.off ? 1 : 0];
            if (item.type === "line") return [...head, packLine(item.line)].join(".");
            const at = [Math.round(item.x), Math.round(item.y)];
            if (item.type === "words") return [...head, ...at, item.font, item.size, toBase64(item.text)].join(".");
            return [...head, ...at, item.stamp, item.size].join(".");
        })
        .join("~");
}

// Anything that doesn't read back cleanly is left out, so an old or mangled link can't break the toy.
export function decodeSign(text) {
    if (typeof text !== "string" || !text) return [];
    const items = [];
    for (const chunk of text.split("~")) {
        if (items.length >= MOST_ITEMS) break;
        try {
            const item = readItem(chunk.split("."));
            if (item) items.push(item);
        } catch {
            // a broken item is skipped
        }
    }
    return items;
}

function readItem([kind, colour, off, ...rest]) {
    const okColour = isColour(colour) || (kind === "w" && colour === MIXED);
    if (!okColour || (off !== "0" && off !== "1")) return null;
    const base = { colour, off: off === "1" };
    if (kind === "l") {
        const line = unpackLine(rest[0]);
        return line.length >= 4 ? { type: "line", ...base, line } : null;
    }
    const x = Number(rest[0]);
    const y = Number(rest[1]);
    if (!near(x) || !near(y) || !Object.hasOwn(SIZES, rest[3])) return null;
    if (kind === "w") {
        const text = fromBase64(rest[4]).slice(0, MOST_LETTERS);
        return isFont(rest[2]) && text.trim()
            ? { type: "words", ...base, x, y, font: rest[2], size: rest[3], text }
            : null;
    }
    if (kind === "s") return isStamp(rest[2]) ? { type: "stamp", ...base, x, y, stamp: rest[2], size: rest[3] } : null;
    return null;
}

const near = (value) => Number.isInteger(value) && Math.abs(value) < FAR;

// Points as steps from the one before, each a zigzag varint (small steps take one byte).
export function packLine(line) {
    const bytes = [];
    let lastX = 0;
    let lastY = 0;
    for (let i = 0; i < line.length; i += 2) {
        const x = Math.round(line[i]);
        const y = Math.round(line[i + 1]);
        writeNumber(bytes, x - lastX);
        writeNumber(bytes, y - lastY);
        lastX = x;
        lastY = y;
    }
    return bytesToBase64(bytes);
}

export function unpackLine(text) {
    const bytes = base64ToBytes(text);
    const values = [];
    let at = 0;
    let last = [0, 0];
    while (at < bytes.length && values.length < MOST_POINTS * 2) {
        let result = 0;
        let shift = 0;
        let byte;
        do {
            byte = bytes[at++];
            if (byte === undefined || shift > 28) return values.length % 2 ? values.slice(0, -1) : values;
            result |= (byte & 0x7f) << shift;
            shift += 7;
        } while (byte & 0x80);
        const step = result & 1 ? -((result + 1) >>> 1) : result >>> 1;
        const axis = values.length % 2;
        last[axis] += step;
        if (!near(last[axis])) return [];
        values.push(last[axis]);
    }
    return values.length % 2 ? values.slice(0, -1) : values;
}

function writeNumber(bytes, value) {
    let zigzag = value < 0 ? -value * 2 - 1 : value * 2;
    while (zigzag > 0x7f) {
        bytes.push((zigzag & 0x7f) | 0x80);
        zigzag = Math.floor(zigzag / 128);
    }
    bytes.push(zigzag);
}

const bytesToBase64 = (bytes) =>
    btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");

function base64ToBytes(text) {
    if (typeof text !== "string" || !/^[\w-]*$/.test(text)) return [];
    const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    return Array.from(binary, (letter) => letter.charCodeAt(0));
}

const toBase64 = (text) => bytesToBase64([...new TextEncoder().encode(text)]);
const fromBase64 = (text) => new TextDecoder().decode(new Uint8Array(base64ToBytes(text)));
