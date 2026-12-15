/* Story and save regressions. Run these before the browser visits. */
import assert from "node:assert/strict";
import { readTales, speak, tie, hasGift, ALL } from "../site/game/tales.js";

const start = readTales();
assert.deepEqual(readTales(null), start);
assert.deepEqual(readTales({ gifts: 16, fox: "no", bends: 5, wind: -2, seam: 1.5, chorus: true }), start);
const s = readTales({ chime: true });
speak("fox", s, {});
assert.ok(s.fox && s.gate);
assert.equal(s.gifts, 0);
s.star = true;
speak("fox", s, { watch: true, night: false });
assert.equal(s.gifts, 0);
speak("fox", s, { watch: true, night: true });
assert.ok(hasGift(s, "fox"));
s.wind = 2;
speak("kite", s, { wind: true });
assert.ok(!hasGift(s, "kite"));
s.wind++;
speak("kite", s, { wind: true });
assert.ok(hasGift(s, "kite"));

// A wrong touch and a saved journey between correct touches should
// leave the rest of each solution playable. No gift until you return.
for (const [person, name, key, order] of [
  ["boat", "moon", "bends", [0, 1, 2, 1]],
  ["spider", "eye", "seam", [0, 2, 1]],
]) {
  tie(s, name + order[0]);
  assert.equal(s[key], 0);
  speak(person, s, {});
  for (const [n, index] of order.entries()) {
    tie(s, name + (index + 1) % 3);
    assert.equal(s[key], n);
    tie(s, name + index);
    Object.assign(s, readTales(JSON.parse(JSON.stringify(s))));
    assert.equal(s[key], n + 1);
    assert.ok(!hasGift(s, person));
  }
  speak(person, s, {});
  assert.ok(hasGift(s, person));
  const mask = s.gifts;
  speak(person, s, {});
  assert.equal(s.gifts, mask);
}
assert.equal(s.gifts, ALL);
assert.ok(readTales({ ...s, chorus: true }).chorus);
