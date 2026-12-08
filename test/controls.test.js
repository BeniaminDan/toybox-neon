import { test } from "node:test";
import assert from "node:assert/strict";
import { barItems } from "../public/src/controls.js";

const flat = (items) => items.flatMap((item) => (item.type === "menu" ? flat(item.items) : [item]));

test("each control is defined once, except Size, shared by Write and Signs", () => {
    const ids = flat(barItems())
        .map((item) => item.id)
        .filter(Boolean);
    const twice = ids.filter((id, i) => ids.indexOf(id) !== i);
    assert.deepEqual(twice, ["size"]);
});
