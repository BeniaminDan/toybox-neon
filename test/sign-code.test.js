import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeSign, encodeSign, packLine, unpackLine } from "../public/src/sign-code.js";

const SIGN = [
    { type: "line", colour: "pink", off: false, line: [-120, 52, -60, 46, 0, 50, 300, -2000] },
    { type: "words", colour: "mixed", off: true, x: 12, y: -40, font: "retro", size: "big", text: "Café ☕ ok" },
    { type: "stamp", colour: "ice", off: false, x: -300, y: 80, stamp: "cocktail", size: "small" },
];

test("a sign reads back exactly", () => {
    assert.deepEqual(decodeSign(encodeSign(SIGN)), SIGN);
});

test("a sign's text is safe in a link", () => {
    assert.match(encodeSign(SIGN), /^[\w.~-]+$/);
});

test("lines pack small", () => {
    const line = [];
    for (let i = 0; i < 100; i++) line.push(i * 3, Math.round(Math.sin(i / 5) * 20));
    assert.deepEqual(unpackLine(packLine(line)), line);
    assert.ok(packLine(line).length < 300);
});

test("broken or old text never throws and keeps what it can", () => {
    for (const text of [
        undefined,
        null,
        42,
        "",
        "~~~",
        "x.y.z",
        "l.pink.0.@@@",
        "w.pink.0.1.2.nofont.big.aGk",
        "s.pink.0.a.b.heart.big",
    ]) {
        assert.deepEqual(decodeSign(text), []);
    }
    const good = encodeSign([SIGN[2]]);
    assert.deepEqual(decodeSign(`junk~${good}~l.blue.1.A`), [SIGN[2]]);
});

test("far away points and unknown things are left out", () => {
    assert.deepEqual(decodeSign("s.pink.0.9999999.0.heart.big"), []);
    assert.deepEqual(decodeSign("s.gold.0.0.0.heart.big"), []);
    assert.deepEqual(decodeSign("s.pink.0.0.0.dragon.big"), []);
    assert.deepEqual(decodeSign("s.pink.0.0.0.heart.huge"), []);
});
