import assert from "node:assert/strict";
import test from "node:test";
import { bridgeGate, reminderGate } from "./gates";

const open = {
  hasBusiness: true,
  hasMobile: true,
  telephonyReady: true,
  purpose: "inbound_service",
  matched: true,
  crmReady: true,
  clinical: true,
  hasMedical: true,
  medicalReady: true,
  reminderConsent: false,
};

test("a clinical bridge waits for the mobile, the line, and both contracts", () => {
  const reasons = bridgeGate({
    ...open,
    hasMobile: false,
    telephonyReady: false,
    crmReady: false,
    medicalReady: false,
  });
  assert.equal(reasons.length, 4);
  assert.match(reasons.join(" "), /mobile/);
  assert.match(reasons.join(" "), /hosted phone/);
  assert.match(reasons.join(" "), /CRM/);
  assert.match(reasons.join(" "), /medical/);
});

test("an unknown caller can bridge without a CRM or a medical record", () => {
  const reasons = bridgeGate({
    ...open,
    matched: false,
    hasMedical: false,
    crmReady: false,
    medicalReady: false,
  });
  assert.deepEqual(reasons, []);
});

test("a reminder is refused until there is a calling basis", () => {
  const reasons = reminderGate({
    hasBusiness: true,
    clinical: true,
    crmReady: true,
    medicalReady: true,
    reminderConsent: false,
  });
  assert.match(reasons.join(" "), /PECR or TCPA/);
});
