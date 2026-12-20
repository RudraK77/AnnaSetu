import { match, sample } from "./engine.ts";
import assert from "node:assert/strict";
import test from "node:test";
const b = sample(),
  t = Date.now();
test("full allocation and cancellation", () => {
  const m = match(b, [], 0, t);
  assert.equal(m.total, 300);
  const i = m.plan[0].i,
    r = match(b, [i], 0, t);
  assert(!r.plan.some((a) => a.i === i));
  assert.equal(r.total, 280 + (r.all[6].reason ? 0 : 20));
});
test("expiry and delays", () => {
  assert.equal(match(b, [], 0, b.end).total, 0);
  assert.equal(match(b, [], 90, t).total, 0);
});
test("capacity and quantity limits", () => {
  for (let q = 1; q <= 600; q += 7)
    for (let delay = 0; delay < 90; delay += 10) {
      const m = match({ ...b, q }, [], delay, t);
      assert.equal(
        m.total,
        Math.min(
          q,
          m.ranked
            .map((a) => a.cap)
            .sort((a, b) => b - a)
            .slice(0, 3)
            .reduce((a, b) => a + b, 0),
        ),
      );
      assert(m.plan.every((p) => p.n <= m.all[p.i].cap && !m.all[p.i].reason));
    }
});
