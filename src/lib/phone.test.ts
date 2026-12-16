import assert from "node:assert/strict";
import test from "node:test";
import { formatPhone, isFictionNumber, toE164 } from "./phone";

test("UK mobiles and London lines become E.164", () => {
  assert.equal(toE164("07700 900482", "GB"), "+447700900482");
  assert.equal(toE164("020 7946 0180", "GB"), "+442079460180");
  assert.equal(toE164("+44 7700 900214", "GB"), "+447700900214");
});

test("a US local number needs the US country", () => {
  assert.equal(toE164("2025550143", "US"), "+12025550143");
  assert.equal(toE164("2025550143", "GB"), null);
});

test("fiction ranges are recognised and formatted", () => {
  assert.equal(isFictionNumber("+447700900214"), true);
  assert.equal(isFictionNumber("+442079460180"), true);
  assert.equal(isFictionNumber("+447911123456"), false);
  assert.equal(formatPhone("+442079460180"), "+44 20 7946 0180");
  assert.equal(formatPhone("+447700900214"), "+44 7700 900214");
});
