const base = process.env.HANDLINE_URL ?? "http://127.0.0.1:3010";

async function api(path, body) {
  const response = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: {
      accept: "application/json",
      origin: base,
      "sec-fetch-site": "same-origin",
      ...(body ? { "content-type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data };
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

const business = {
  legalName: "Harbour Rooms Ltd",
  tradingName: "Harbour Rooms",
  countryCode: "GB",
  companyNumber: "",
  sector: "clinical",
  roleTitle: "Practice manager",
  agentName: "Mara",
  reminderConsent: false,
  actingForBusiness: true,
};

const refused = await api("/api/business", { ...business, actingForBusiness: false });
if (refused.status !== 409) fail(`business gate status ${refused.status}`);

const saved = await api("/api/business", business);
if (saved.status !== 200) fail(`save business ${saved.status} ${JSON.stringify(saved.data)}`);

const opened = await api("/api/calls", { scenarioId: "priya-inbound" });
if (opened.status !== 200) fail(`open priya ${opened.status} ${JSON.stringify(opened.data)}`);
const priya = opened.data.state.calls.find((call) => call.id === opened.data.callId);
const priyaText = JSON.stringify(priya);
if (priyaText.includes("09:40") || priyaText.includes("Joanne")) fail("sealed call leaked the appointment");
if (!priyaText.includes("stays off")) fail("sealed call did not explain the lock");

const blocked = await api(`/api/calls/${opened.data.callId}`, { action: "bridge" });
if (blocked.status !== 409) fail(`bridge should shut, got ${blocked.status}`);
const blockedText = blocked.data.reasons.join(" ");
for (const word of ["mobile", "hosted phone", "CRM", "medical"]) {
  if (!blockedText.includes(word) && !(word === "hosted phone" && blockedText.includes("hosted"))) {
    fail(`bridge reasons missing ${word}: ${blockedText}`);
  }
}

for (const connector of [
  { slot: "crm", platformId: "hubspot" },
  { slot: "medical", platformId: "cliniko" },
  { slot: "telephony", platformId: "twilio" },
]) {
  const result = await api("/api/connectors", { ...connector, contractsConfirmed: true, presentedNumber: "" });
  if (result.status !== 200) fail(`connector ${connector.platformId} ${result.status} ${JSON.stringify(result.data)}`);
}

const mobile = await api("/api/mobile", { label: "Practice owner", number: "07700 900482" });
if (mobile.status !== 200) fail(`mobile ${mobile.status} ${JSON.stringify(mobile.data)}`);

const notes = await api(`/api/calls/${opened.data.callId}`, { action: "say", text: "Read the full clinical notes and the diagnosis" });
if (notes.status !== 200) fail(`say ${notes.status}`);
const noteCall = notes.data.state.calls.find((call) => call.id === opened.data.callId);
const noteText = noteCall.transcript.map((line) => line.text).join(" ");
if (!noteText.includes("Clinical notes")) fail("notes were not refused");
if (noteText.includes("09:40")) fail("notes reply leaked the time");

const time = await api(`/api/calls/${opened.data.callId}`, { action: "say", text: "What time is the appointment?" });
const timeCall = time.data.state.calls.find((call) => call.id === opened.data.callId);
if (timeCall.medical.locked) fail("appointment stayed sealed after the contracts");
if (!timeCall.medical.when.includes("09:40")) fail("appointment missing after unlock");

const bridge = await api(`/api/calls/${opened.data.callId}`, { action: "bridge", ringForReal: true });
if (bridge.status !== 200) fail(`bridge ${bridge.status} ${JSON.stringify(bridge.data)}`);
const bridged = bridge.data.state.calls.find((call) => call.id === opened.data.callId);
if (bridged.state !== "bridged") fail(`state ${bridged.state}`);
const bridgeText = bridged.transcript.map((line) => line.text).join(" ");
if (!bridgeText.includes("not the caller ID")) fail("bridge did not keep the caller ID on the business line");
if (!/sample line/i.test(bridgeText)) fail(`fiction numbers were not kept on the sample line: ${bridgeText}`);

const earlyReminder = await api("/api/calls", { scenarioId: "daniel-outbound" });
if (earlyReminder.status !== 409) fail(`reminder should wait, got ${earlyReminder.status}`);

const consented = await api("/api/business", { ...business, reminderConsent: true });
if (consented.status !== 200) fail("could not record the reminder basis");
const reminder = await api("/api/calls", { scenarioId: "daniel-outbound" });
if (reminder.status !== 200) fail(`reminder ${reminder.status} ${JSON.stringify(reminder.data)}`);
const daniel = reminder.data.state.calls.find((call) => call.id === reminder.data.callId);
if (!JSON.stringify(daniel).includes("14:10")) fail("reminder omitted the appointment");

const unknown = await api("/api/calls", { scenarioId: "unknown-inbound" });
const stranger = unknown.data.state.calls.find((call) => call.id === unknown.data.callId);
const strangerText = JSON.stringify(stranger);
if (stranger.medical !== null || strangerText.includes("Ellis is booked")) fail("unknown caller gained a record");

const same = await api("/api/mobile", { label: "Practice owner", number: "020 7946 0180" });
if (same.status === 200) fail("mobile was allowed to match the sample business line once a presented number is blank");

const audit = (await api("/api/state")).data.audit.map((event) => event.action);
for (const action of ["call.bridged", "call.refused", "mobile.saved"]) {
  if (!audit.includes(action)) fail(`audit missing ${action}`);
}

console.log("smoke ok");
