import { test } from "node:test";
import assert from "node:assert/strict";
import { SHOWS, WARM_UP, showLevel, warmUp } from "../public/src/lights.js";

test("a tube stutters on, then settles", () => {
    assert.equal(warmUp(-1), 0);
    const levels = Array.from({ length: 19 }, (_, i) => warmUp(i * 0.05));
    assert.ok(levels.some((level) => level > 0.5) && levels.some((level) => level < 0.1));
    assert.equal(warmUp(WARM_UP), null);
});

test("every show stays between dark and full", () => {
    for (const { id } of SHOWS) {
        for (let t = 0; t < 20; t += 0.07) {
            for (let i = 0; i < 5; i++) {
                const level = showLevel(id, i, 5, t);
                assert.ok(level >= 0 && level <= 1, `${id} ${level}`);
            }
        }
    }
});

test("one by one lights pieces in order and then holds them all", () => {
    const lit = (t) => [0, 1, 2, 3].map((i) => showLevel("spell", i, 4, t));
    assert.deepEqual(lit(0.4), [1, 1, 0, 0]);
    assert.deepEqual(lit(1.5), [1, 1, 1, 1]);
});

test("chase lights a few at a time, even on a tiny sign", () => {
    const count = (n, t) => Array.from({ length: n }, (_, i) => showLevel("chase", i, n, t)).filter(Boolean).length;
    assert.equal(count(10, 1), 3);
    assert.equal(count(2, 1), 1);
    assert.equal(count(1, 1), 1);
});

test("a flash's sound lasts as long as the flash", async () => {
    const { flashLeft } = await import("../public/src/lights.js");
    assert.ok(Math.abs(flashLeft(0.06) - 0.06) < 1e-9);
    assert.equal(flashLeft(0.15), 0);
    assert.ok(flashLeft(0.6) > 0.3);
});
