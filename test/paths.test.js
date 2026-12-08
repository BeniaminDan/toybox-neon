import { test } from "node:test";
import assert from "node:assert/strict";
import { boundsOf, distanceToLine, lengthOf, moveLine, pointsAlong, simplify, smooth } from "../public/src/paths.js";

test("simplify drops points on a straight line but keeps the ends", () => {
    const line = [0, 0, 10, 0.2, 20, -0.1, 30, 0];
    assert.deepEqual(simplify(line, 1), [0, 0, 30, 0]);
});

test("simplify keeps a real corner", () => {
    assert.deepEqual(simplify([0, 0, 10, 10, 20, 0], 1), [0, 0, 10, 10, 20, 0]);
});

test("smooth rounds corners and keeps the ends where they were", () => {
    const line = smooth([0, 0, 10, 10, 20, 0]);
    assert.deepEqual(line.slice(0, 2), [0, 0]);
    assert.deepEqual(line.slice(-2), [20, 0]);
    assert.ok(Math.max(...line.filter((_, i) => i % 2)) < 10);
});

test("lengths, distances, boxes and moves", () => {
    assert.equal(lengthOf([0, 0, 3, 4, 3, 10]), 11);
    assert.equal(distanceToLine(5, 5, [0, 0, 10, 0]), 5);
    assert.equal(distanceToLine(3, 4, [0, 0]), 5);
    assert.deepEqual(
        boundsOf([
            [0, 5, 10, -2],
            [-3, 1],
        ]),
        { left: -3, top: -2, right: 10, bottom: 5 },
    );
    assert.deepEqual(moveLine([1, 2, 3, 4], 10, 20), [11, 22, 13, 24]);
});

test("points along a line are evenly spaced", () => {
    const points = pointsAlong([0, 0, 100, 0], 20);
    assert.deepEqual(
        points.map(([x]) => x),
        [10, 30, 50, 70, 90],
    );
});
