import assert from "node:assert/strict";
import test from "node:test";
import { districtAt, districtMatches } from "../admin-area.js";

test("pin Surabaya, Bangkalan dan Gresik memakai poligon yang berbeda", () => {
  assert.equal(districtAt(-7.2575, 112.7521), "Kota Surabaya");
  assert.equal(districtAt(-7.031, 112.747), "Bangkalan");
  assert.equal(districtAt(-7.156, 112.655), "Gresik");
  assert.equal(districtAt(0, 0), "");
  assert.ok(districtMatches("Kota Surabaya", "SURABAYA"));
  assert.equal(districtMatches("Kota Surabaya", "BANGKALAN"), false);
});
