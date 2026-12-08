import { test } from "node:test";
import assert from "node:assert/strict";
import { FONTS, cleanWords, letterLines, loadFont } from "../public/src/lettering.js";
import { boundsOf } from "../public/src/paths.js";

test("every font loads and writes", async () => {
    for (const font of FONTS) {
        const glyphs = await loadFont(font.id);
        assert.ok(glyphs.a && glyphs.Z && glyphs[" "], font.id);
        const letters = letterLines("Hi there", font.id, 100);
        assert.equal(letters.length, 7, font.id);
        const box = boundsOf(letters.flat());
        assert.ok(Math.abs(box.left + box.right) < 30, `${font.id} is centred`);
    }
});

test("words are cleaned to what the font can write", async () => {
    const glyphs = await loadFont("clean");
    assert.equal(cleanWords("  hello   wörld \u{1F600} ", glyphs), "hello wörld");
    assert.equal(cleanWords("x".repeat(40), glyphs).length, 24);
    assert.equal(cleanWords(undefined, glyphs), "");
});

test("an unknown font falls back to the first", async () => {
    assert.equal(await loadFont("nope"), await loadFont(FONTS[0].id));
});
