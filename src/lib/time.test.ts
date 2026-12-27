import assert from "node:assert/strict";
import test from "node:test";
import { greeting, londonStamp } from "./time";

test("winter timestamps are labelled in London", () => {
  const stamp = londonStamp("2026-12-16T21:40:00Z");
  assert.match(stamp, /16 Dec/);
  assert.match(stamp, /21:40/);
  assert.match(stamp, /London/);
});

test("evening in London greets as evening", () => {
  assert.equal(greeting(new Date("2026-12-16T21:40:00Z")), "Good evening");
  assert.equal(greeting(new Date("2026-12-16T09:15:00Z")), "Good morning");
});
