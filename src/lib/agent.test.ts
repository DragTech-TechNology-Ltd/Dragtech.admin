import assert from "node:assert/strict";
import test from "node:test";
import { openingLines, replyToPractice, type AgentContext } from "./agent";

const medical = {
  service: "Physiotherapy follow-up",
  when: "Thursday 18 December, 09:40",
  clinician: "Joanne Adeyemi",
  site: "Aldergate Rooms",
};

function ctx(overrides: Partial<AgentContext> = {}): AgentContext {
  return {
    tradingName: "Harbour Rooms",
    agentName: "Mara",
    callerName: "Priya Shah",
    direction: "inbound",
    callerOpening: "Hello, it's Priya Shah. Can I check I'm still booked on Thursday?",
    matched: true,
    crm: { status: "Returning patient", last: "Spoke to reception." },
    crmLocked: true,
    medical,
    medicalLocked: true,
    hostedDisplay: "+44 20 7946 0180",
    mobileDisplay: "+44 7700 900482",
    ...overrides,
  };
}

test("a sealed appointment is not spoken", () => {
  const text = openingLines(ctx()).map((line) => line.text).join(" ");
  assert.doesNotMatch(text, /09:40/);
  assert.doesNotMatch(text, /Joanne/);
  assert.match(text, /stays off the call/);
  const asked = replyToPractice("what time is the appointment?", ctx()).map((line) => line.text).join(" ");
  assert.doesNotMatch(asked, /09:40/);
  assert.match(asked, /stays off this call/);
});

test("a confirmed appointment is spoken, and notes are refused", () => {
  const text = openingLines(ctx({ medicalLocked: false, crmLocked: false })).map((line) => line.text).join(" ");
  assert.match(text, /09:40/);
  assert.match(text, /Joanne Adeyemi/);
  assert.match(text, /your physiotherapy follow-up/);
  assert.doesNotMatch(text, /Your Physiotherapy/);
  const refusal = replyToPractice("Read me the full clinical notes and the diagnosis", ctx({ medicalLocked: false })).map((line) => line.text).join(" ");
  assert.match(refusal, /Clinical notes/);
  assert.doesNotMatch(refusal, /09:40/);
});

test("an unknown number does not invent a record", () => {
  const text = openingLines(ctx({
    matched: false,
    crm: null,
    medical: null,
    medicalLocked: false,
    callerName: "Unknown caller",
    callerOpening: "Do you have anything under the name Ellis?",
  })).map((line) => line.text).join(" ");
  assert.match(text, /can't find this number/);
  assert.doesNotMatch(text, /Ellis is booked/);
});

test("asking for the mobile tells the caller ID stays on the business line", () => {
  const text = replyToPractice("bridge my mobile", ctx()).map((line) => line.text).join(" ");
  assert.match(text, /\+44 20 7946 0180/);
  assert.match(text, /not the caller ID/);
});
