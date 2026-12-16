import "server-only";
import { isFictionNumber } from "./phone";

export type BridgeMode = "bridge" | "whisper" | "handoff";

export type BridgeResult = {
  provider: string;
  bridgeId: string;
  sample: boolean;
  note: string;
};

export function twilioConfigured(): boolean {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim() ?? "";
  const token = process.env.TWILIO_AUTH_TOKEN?.trim() ?? "";
  const from = process.env.TWILIO_FROM_NUMBER?.trim() ?? "";
  return /^AC[0-9a-fA-F]{32}$/.test(sid) && token.length >= 16 && /^\+[1-9]\d{7,14}$/.test(from);
}

export async function openBridge(input: {
  callId: string;
  mode: BridgeMode;
  hostedCli: string;
  remoteE164: string;
  mobileE164: string;
  platformId: string;
  ringForReal: boolean;
  brief: string;
}): Promise<BridgeResult> {
  const live =
    input.ringForReal &&
    input.platformId === "twilio" &&
    twilioConfigured() &&
    !isFictionNumber(input.remoteE164) &&
    !isFictionNumber(input.mobileE164) &&
    !isFictionNumber(input.hostedCli);
  if (live) {
    try {
      return await twilioBridge(input);
    } catch {
      return sampleResult(input, "Twilio did not place the leg. The bridge stayed on the sample line.");
    }
  }
  const why = input.ringForReal
    ? "Live dialling was asked for, and this call stayed on the sample line."
    : "Sample line. No call left this network.";
  return sampleResult(input, why);
}

function sampleResult(
  input: { callId: string; mode: BridgeMode },
  note: string,
): BridgeResult {
  return {
    provider: "sample",
    bridgeId: `sample_${input.callId.slice(0, 8)}_${input.mode}`,
    sample: true,
    note,
  };
}

async function twilioBridge(input: {
  callId: string;
  mode: BridgeMode;
  remoteE164: string;
  mobileE164: string;
  brief: string;
}): Promise<BridgeResult> {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim() ?? "";
  const token = process.env.TWILIO_AUTH_TOKEN?.trim() ?? "";
  const from = process.env.TWILIO_FROM_NUMBER?.trim() ?? "";
  const conference = `handline_${input.callId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 24)}`;
  if (input.mode === "whisper") {
    await placeCall(sid, token, {
      to: input.mobileE164,
      from,
      twiml: `<Response><Say>${xml(input.brief)}</Say></Response>`,
    });
    return {
      provider: "twilio",
      bridgeId: conference,
      sample: false,
      note: "Twilio rang your mobile with the brief. The caller was not joined to that leg.",
    };
  }
  const room = `<Response><Dial><Conference startConferenceOnEnter="true" endConferenceOnExit="false">${xml(conference)}</Conference></Dial></Response>`;
  await placeCall(sid, token, { to: input.remoteE164, from, twiml: room });
  await placeCall(sid, token, { to: input.mobileE164, from, twiml: room });
  return {
    provider: "twilio",
    bridgeId: conference,
    sample: false,
    note: "Twilio joined the caller and your mobile. The presented number is the Twilio number. Drax remains the call controller in Comparison Dragon Assistant.",
  };
}

async function placeCall(
  sid: string,
  token: string,
  input: { to: string; from: string; twiml: string },
): Promise<void> {
  const body = new URLSearchParams({ To: input.to, From: input.from, Twiml: input.twiml });
  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Calls.json`,
    {
      method: "POST",
      headers: {
        authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
        "content-type": "application/x-www-form-urlencoded",
      },
      body,
    },
  );
  if (!response.ok) {
    throw new Error("Twilio could not place the leg");
  }
  await response.json().catch(() => undefined);
}

function xml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
