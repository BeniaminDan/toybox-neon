import { test } from "node:test";
import assert from "node:assert/strict";
import { loadFont } from "../public/src/lettering.js";
import { boxOf, freeSpot, itemAt, piecesOf } from "../public/src/sign.js";
import { STAMP_IDS, stampParts } from "../public/src/stamps.js";
import { STARTER } from "../public/src/starter.js";
import { decodeSign, encodeSign } from "../public/src/sign-code.js";

test("words become one piece per letter, Mixed in turning colours", async () => {
    await loadFont("clean");
    const pieces = piecesOf({ type: "words", colour: "mixed", x: 0, y: 0, font: "clean", size: "medium", text: "a b" });
    assert.equal(pieces.length, 2);
    assert.notEqual(pieces[0].colour, pieces[1].colour);
});

test("ready-made signs keep their own colours for some parts", () => {
    const pieces = piecesOf({ type: "stamp", colour: "blue", x: 10, y: 10, stamp: "cocktail", size: "medium" });
    assert.deepEqual(
        pieces.map((piece) => piece.colour),
        ["blue", "ice", "green", "white"],
    );
});

test("every ready-made sign fits its box", () => {
    for (const id of STAMP_IDS) {
        const box = boxOf(stampParts(id, 100));
        for (const side of Object.values(box)) assert.ok(Math.abs(side) <= 56, `${id} ${side}`);
    }
});

test("the item under a finger is found, the top one first", () => {
    const low = { type: "line", colour: "pink", line: [0, 0, 100, 0] };
    const high = { type: "line", colour: "blue", line: [0, 2, 100, 2] };
    const piecesFor = (item) => piecesOf(item);
    assert.equal(itemAt([high, low], piecesFor, 50, 3, 10), high);
    assert.equal(itemAt([high, low], piecesFor, 50, 40, 10), null);
});

test("a new item goes where it covers nothing if it can", () => {
    const taken = [{ left: -100, right: 100, top: -50, bottom: 50 }];
    const spot = freeSpot(taken, 80, 40, { left: -400, right: 400, top: -300, bottom: 300 });
    const clear = spot.y - 20 > 50 || spot.y + 20 < -50 || spot.x - 40 > 100 || spot.x + 40 < -100;
    assert.ok(clear, JSON.stringify(spot));
});

test("the starter sign survives a round trip", () => {
    assert.deepEqual(decodeSign(encodeSign(STARTER)), STARTER);
});

test("faith signs and a few words bring a verse, other things don't", async () => {
    const { verseFor } = await import("../public/src/faith.js");
    assert.equal(verseFor({ type: "stamp", stamp: "cross" })[1], "Galatians 6:14");
    assert.equal(verseFor({ type: "words", text: "  open late! " })[1], "Revelation 3:20");
    assert.equal(verseFor({ type: "words", text: "pizza" }), null);
    assert.equal(verseFor({ type: "stamp", stamp: "cat" }), null);
    assert.equal(verseFor({ type: "line", line: [] }), null);
});
