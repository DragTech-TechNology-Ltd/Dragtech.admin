import "server-only";
import { randomUUID } from "node:crypto";
import {
  bridgeLines,
  endLines,
  openingLines,
  replyToPractice,
  withIds,
  type AgentContext,
  type DraftLine,
} from "./agent";
import { FIT_LABEL, platformById } from "./catalog";
import { sql } from "./db";
import { bridgeGate, reminderGate } from "./gates";
import { cleanText, formatPhone, toE164 } from "./phone";
import { SAMPLE_CLI, SCENARIOS, type Scenario } from "./sample";
import { twilioConfigured, openBridge } from "./telephony";
import { londonStamp } from "./time";
import type {
  AppState,
  AuditView,
  BusinessView,
  CallState,
  CallView,
  ConnectorView,
  MedicalCard,
  MobileView,
  RecordCard,
  Sector,
  Slot,
  TranscriptLine,
} from "./types";
import type { Viewer } from "./viewer";

type BusinessRow = {
  legal_name: string;
  trading_name: string;
  country_code: string;
  company_number: string;
  sector: string;
  role_title: string;
  agent_name: string;
  reminder_consent: unknown;
  attested_at: unknown;
};

type ConnectorRow = {
  slot: string;
  platform_id: string;
  contracts_confirmed: unknown;
  presented_e164: string;
  updated_at: unknown;
};

type MobileRow = { e164: string; label: string; authorised_at: unknown };

type CallRow = {
  id: string;
  direction: string;
  purpose: string;
  state: string;
  scenario_id: string;
  remote_name: string;
  remote_e164: string;
  hosted_cli: string;
  mobile_e164: string;
  bridge_mode: string;
  transcript: string;
  created_at: unknown;
};

type AuditRow = { id: string; action: string; detail: string; at: unknown };

const PURPOSES: Record<string, string> = {
  inbound_service: "Existing relationship, they called you",
  inbound_new: "New caller",
  appointment_reminder: "Appointment reminder",
  service_callback: "Service call back",
};

export class GateStop extends Error {
  reasons: string[];
  constructor(reasons: string[]) {
    super(reasons[0] ?? "That action is not open yet.");
    this.name = "GateStop";
    this.reasons = reasons;
  }
}

export async function buildState(viewer: Viewer): Promise<AppState> {
  const business = await loadBusiness(viewer);
  const connectors = await loadConnectors(viewer);
  const mobile = await loadMobile(viewer);
  const calls = await loadCalls(viewer, business, connectors, mobile);
  const audit = await loadAudit(viewer);
  return {
    viewer: {
      name: viewer.name,
      kind: viewer.kind,
      simulated: viewer.simulated,
      preview: viewer.stage === "preview",
    },
    business,
    connectors,
    mobile,
    calls,
    audit,
    liveTelephony: twilioConfigured(),
    sampleBanner:
      "Sample practice records. No live CRM, medical platform, or phone network is connected until you name the account.",
  };
}

export async function saveBusiness(viewer: Viewer, body: Record<string, unknown>): Promise<void> {
  const legalName = cleanText(body.legalName, 2, 80);
  const tradingName = cleanText(body.tradingName, 2, 80);
  const roleTitle = cleanText(body.roleTitle, 2, 60);
  const agentName = cleanText(body.agentName, 2, 24);
  const companyNumber = typeof body.companyNumber === "string" ? body.companyNumber.trim() : "";
  const countryCode = body.countryCode === "IE" || body.countryCode === "US" || body.countryCode === "OTHER"
    ? body.countryCode
    : body.countryCode === "GB"
      ? "GB"
      : null;
  const sector: Sector | null = body.sector === "clinical" || body.sector === "other" ? body.sector : null;
  const problems: string[] = [];
  if (!legalName) problems.push("Enter the legal name of the business.");
  if (!tradingName) problems.push("Enter the name callers should hear.");
  if (!roleTitle) problems.push("Enter your role at the business.");
  if (!agentName || !/^[A-Za-z][A-Za-z .'-]{1,23}$/.test(agentName)) {
    problems.push("Give the agent a name, using letters, such as Mara.");
  }
  if (!countryCode) problems.push("Choose the country of the business.");
  if (!sector) problems.push("Say whether this business keeps a medical record.");
  if (body.actingForBusiness !== true) {
    problems.push("Confirm you are acting for this business.");
  }
  if (companyNumber !== "" && !/^[A-Za-z0-9 ]{2,20}$/.test(companyNumber)) {
    problems.push("The company number should be letters and digits, or left blank.");
  }
  if (problems.length > 0) throw new GateStop(problems);

  await sql(
    `insert into businesses (
      owner_sub, stage, legal_name, trading_name, country_code, company_number,
      sector, role_title, agent_name, reminder_consent, attested_at
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10, now())
    on conflict (owner_sub, stage) do update set
      legal_name = excluded.legal_name,
      trading_name = excluded.trading_name,
      country_code = excluded.country_code,
      company_number = excluded.company_number,
      sector = excluded.sector,
      role_title = excluded.role_title,
      agent_name = excluded.agent_name,
      reminder_consent = excluded.reminder_consent,
      attested_at = now()`,
    [
      viewer.sub,
      viewer.stage,
      legalName,
      tradingName,
      countryCode,
      companyNumber,
      sector,
      roleTitle,
      agentName,
      body.reminderConsent === true,
    ],
  );
  await audit(
    viewer,
    "business.saved",
    `${tradingName} is set up as ${sector === "clinical" ? "a clinical practice" : "a non-clinical business"}.`,
  );
}

export async function saveConnector(viewer: Viewer, body: Record<string, unknown>): Promise<void> {
  const business = await loadBusiness(viewer);
  if (!business) throw new GateStop(["Set the business up first."]);
  const slot: Slot | null = body.slot === "crm" || body.slot === "medical" || body.slot === "telephony" ? body.slot : null;
  if (!slot) throw new GateStop(["Choose CRM, medical record, or hosted line."]);
  const platform = typeof body.platformId === "string" ? platformById(body.platformId) : undefined;
  if (!platform || platform.slot !== slot) throw new GateStop(["Choose a platform from the list."]);
  let presented = "";
  if (slot === "telephony" && typeof body.presentedNumber === "string" && body.presentedNumber.trim() !== "") {
    const parsed = toE164(body.presentedNumber, business.countryCode);
    if (!parsed) throw new GateStop(["Enter the business line in international form, or leave it blank to use the sample line."]);
    presented = parsed;
  }
  const mobile = await loadMobile(viewer);
  if (presented && mobile && presented === mobile.e164) {
    throw new GateStop(["The business line and your mobile need to be different numbers. Callers see the business line."]);
  }
  await sql(
    `insert into connectors (owner_sub, stage, slot, platform_id, contracts_confirmed, presented_e164, updated_at)
     values ($1,$2,$3,$4,$5,$6, now())
     on conflict (owner_sub, stage, slot) do update set
       platform_id = excluded.platform_id,
       contracts_confirmed = excluded.contracts_confirmed,
       presented_e164 = excluded.presented_e164,
       updated_at = now()`,
    [viewer.sub, viewer.stage, slot, platform.id, body.contractsConfirmed === true, presented],
  );
  await audit(
    viewer,
    "connector.saved",
    `${platform.name} is the ${slotLabel(slot)}. Contracts ${body.contractsConfirmed === true ? "confirmed by you" : "not confirmed yet"}.`,
  );
  if (body.contractsConfirmed === true && (slot === "crm" || slot === "medical")) {
    await noteOpenCalls(viewer, slot);
  }
}

export async function saveMobile(viewer: Viewer, body: Record<string, unknown>): Promise<void> {
  const business = await loadBusiness(viewer);
  if (!business) throw new GateStop(["Set the business up first."]);
  const label = cleanText(body.label, 2, 40);
  const raw = typeof body.number === "string" ? body.number : "";
  const e164 = toE164(raw, business.countryCode);
  const problems: string[] = [];
  if (!label) problems.push("Name whose mobile this is, such as Practice owner.");
  if (!e164) problems.push("Enter a real mobile, or an 07700 drama number for a dry run.");
  if (problems.length > 0) throw new GateStop(problems);
  const connectors = await loadConnectors(viewer);
  const presented = connectors.telephony?.presentedE164 || SAMPLE_CLI;
  if (presented === e164) {
    throw new GateStop(["The business line and your mobile need to be different numbers. Callers see the business line."]);
  }
  await sql(
    `insert into mobiles (owner_sub, stage, e164, label, authorised_at)
     values ($1,$2,$3,$4, now())
     on conflict (owner_sub, stage) do update set
       e164 = excluded.e164,
       label = excluded.label,
       authorised_at = now()`,
    [viewer.sub, viewer.stage, e164, label],
  );
  await audit(viewer, "mobile.saved", `${label} authorised a mobile to join the agent. The number is stored for your sign-in only.`);
}

export async function createCall(viewer: Viewer, body: Record<string, unknown>): Promise<string> {
  const business = await loadBusiness(viewer);
  if (!business) throw new GateStop(["Set the business up first."]);
  const recent = await sql<{ n: string }>(
    `select count(*)::text as n from calls
     where owner_sub = $1 and stage = $2 and created_at > now() - interval '1 hour'`,
    [viewer.sub, viewer.stage],
  );
  if (Number(recent[0]?.n ?? "0") >= 30) {
    throw new GateStop(["The line has opened 30 calls in the last hour. Let it rest, then try again."]);
  }
  const connectors = await loadConnectors(viewer);
  const mobile = await loadMobile(viewer);
  const scenarioId = typeof body.scenarioId === "string" ? body.scenarioId : "";
  let scenario: Scenario;
  if (scenarioId === "custom") {
    const remoteName = cleanText(body.remoteName, 2, 60) ?? "Named caller";
    const remoteE164 = toE164(typeof body.remoteNumber === "string" ? body.remoteNumber : "", business.countryCode);
    if (!remoteE164) throw new GateStop(["Enter the number to call back, in international form or a local form for this country."]);
    scenario = {
      id: "custom",
      direction: "outbound",
      purpose: "service_callback",
      remoteName,
      remoteE164,
      matched: false,
      crm: null,
      medical: null,
      callerOpening: null,
    };
  } else {
    const known = SCENARIOS[scenarioId];
    if (!known) throw new GateStop(["Choose a call from the list."]);
    scenario = known;
  }
  if (scenario.purpose === "appointment_reminder") {
    const reasons = reminderGate({
      hasBusiness: true,
      clinical: business.sector === "clinical",
      crmReady: Boolean(connectors.crm?.contractsConfirmed),
      medicalReady: Boolean(connectors.medical?.contractsConfirmed),
      reminderConsent: business.reminderConsent,
    });
    if (reasons.length > 0) {
      await audit(viewer, "call.refused", reasons.join(" "));
      throw new GateStop(reasons);
    }
  }
  const hosted = connectors.telephony?.presentedE164 || SAMPLE_CLI;
  const id = randomUUID();
  const ctx = makeContext(business, connectors, mobile, scenario, hosted);
  const transcript = JSON.stringify(withIds(openingLines(ctx), 1));
  await sql(
    `insert into calls (
      id, owner_sub, stage, direction, purpose, state, scenario_id, remote_name, remote_e164,
      hosted_cli, mobile_e164, bridge_mode, transcript
    ) values ($1,$2,$3,$4,$5,'with_agent',$6,$7,$8,$9,$10,'idle',$11)`,
    [
      id,
      viewer.sub,
      viewer.stage,
      scenario.direction,
      scenario.purpose,
      scenario.id,
      scenario.remoteName,
      scenario.remoteE164,
      hosted,
      mobile?.e164 ?? "",
      transcript,
    ],
  );
  await audit(viewer, "call.started", `${scenario.direction === "inbound" ? "Answered" : "Placed"} a sample call with ${scenario.remoteName}.`);
  return id;
}

export async function actOnCall(viewer: Viewer, id: string, body: Record<string, unknown>): Promise<void> {
  const rows = await sql<CallRow>(
    `select id, direction, purpose, state, scenario_id, remote_name, remote_e164, hosted_cli, mobile_e164, bridge_mode, transcript, created_at
     from calls where id = $1 and owner_sub = $2 and stage = $3`,
    [id, viewer.sub, viewer.stage],
  );
  const row = rows[0];
  if (!row) throw new GateStop(["That call is not on your line."]);
  if (row.state === "ended") throw new GateStop(["This call has ended."]);
  const action = body.action;
  const business = await loadBusiness(viewer);
  const connectors = await loadConnectors(viewer);
  const mobile = await loadMobile(viewer);
  if (!business) throw new GateStop(["Set the business up first."]);
  const scenario = scenarioFromRow(row);
  const ctx = makeContext(business, connectors, mobile, scenario, row.hosted_cli);
  const existing = parseTranscript(row.transcript);

  if (action === "say") {
    const text = cleanText(body.text, 1, 400);
    if (!text) throw new GateStop(["Type a short instruction for the agent."]);
    const reply = replyToPractice(text, ctx);
    const next = existing.concat(withIds([{ from: "you", audience: "you", text }, ...reply], existing.length + 1));
    await saveTranscript(viewer, id, next);
    if (reply.some((line) => /Clinical notes/.test(line.text))) {
      await audit(viewer, "call.refused", "The agent kept clinical notes off the call.");
    }
    return;
  }

  if (action === "end") {
    const next = existing.concat(withIds(endLines(ctx), existing.length + 1));
    await sql(
      `update calls set state = 'ended', bridge_mode = 'ended', transcript = $1 where id = $2 and owner_sub = $3 and stage = $4`,
      [JSON.stringify(next), id, viewer.sub, viewer.stage],
    );
    await audit(viewer, "call.ended", `Ended the call with ${row.remote_name}.`);
    return;
  }

  if (action !== "bridge" && action !== "whisper" && action !== "handoff") {
    throw new GateStop(["Choose bridge, whisper, handover, or end."]);
  }
  const target: CallState = action === "bridge" ? "bridged" : action === "whisper" ? "whisper" : "handoff";
  if (row.state === target) return;
  const reasons = bridgeGate({
    hasBusiness: true,
    hasMobile: Boolean(mobile),
    telephonyReady: Boolean(connectors.telephony?.contractsConfirmed),
    purpose: row.purpose,
    matched: scenario.matched,
    crmReady: Boolean(connectors.crm?.contractsConfirmed),
    clinical: business.sector === "clinical",
    hasMedical: Boolean(scenario.medical),
    medicalReady: Boolean(connectors.medical?.contractsConfirmed),
    reminderConsent: business.reminderConsent,
  });
  if (reasons.length > 0) {
    await audit(viewer, "call.refused", reasons.join(" "));
    throw new GateStop(reasons);
  }
  const result = await openBridge({
    callId: id,
    mode: action,
    hostedCli: row.hosted_cli,
    remoteE164: row.remote_e164,
    mobileE164: mobile?.e164 ?? "",
    platformId: connectors.telephony?.platformId ?? "",
    ringForReal: body.ringForReal === true,
    brief: "Handline whisper. The caller cannot hear this.",
  });
  const lines: DraftLine[] = bridgeLines(action, ctx, result.note);
  const next = existing.concat(withIds(lines, existing.length + 1));
  await sql(
    `update calls set state = $1, bridge_mode = $1, mobile_e164 = $2, transcript = $3
     where id = $4 and owner_sub = $5 and stage = $6`,
    [target, mobile?.e164 ?? "", JSON.stringify(next), id, viewer.sub, viewer.stage],
  );
  const joined = result.sample
    ? `Your mobile joined the sample line. Callers still see ${formatPhone(row.hosted_cli)}. No call left this network.`
    : `Your mobile joined through the hosted platform. Callers still see ${formatPhone(row.hosted_cli)}.`;
  await audit(
    viewer,
    action === "bridge" ? "call.bridged" : action === "whisper" ? "call.whisper" : "call.handoff",
    joined,
  );
}

const STALE_SEAL = /stays off the call until|stays off this call until|stays hidden until/;

async function noteOpenCalls(viewer: Viewer, slot: "crm" | "medical"): Promise<void> {
  const business = await loadBusiness(viewer);
  const connectors = await loadConnectors(viewer);
  const mobile = await loadMobile(viewer);
  if (!business) return;
  const rows = await sql<CallRow>(
    `select id, direction, purpose, state, scenario_id, remote_name, remote_e164, hosted_cli, mobile_e164, bridge_mode, transcript, created_at
     from calls where owner_sub = $1 and stage = $2 and state <> 'ended'`,
    [viewer.sub, viewer.stage],
  );
  for (const row of rows) {
    const scenario = scenarioFromRow(row);
    const ctx = makeContext(business, connectors, mobile, scenario, row.hosted_cli);
    const update = slot === "medical" && ctx.medical && !ctx.medicalLocked
      ? `${ctx.callerName}, your ${ctx.medical.service.charAt(0).toLowerCase()}${ctx.medical.service.slice(1)} is booked for ${ctx.medical.when} with ${ctx.medical.clinician} at ${ctx.medical.site}.`
      : slot === "crm"
        ? "The CRM agreement is confirmed, so the match is on this call."
        : "";
    const kept = parseTranscript(row.transcript).filter((line) => !STALE_SEAL.test(line.text));
    if (!update || kept.some((line) => line.text === update)) {
      if (kept.length !== parseTranscript(row.transcript).length) {
        await saveTranscript(viewer, row.id, kept);
      }
      continue;
    }
    const audience = slot === "medical" ? "call" : "you";
    const from = slot === "medical" ? "agent" : "system";
    await saveTranscript(
      viewer,
      row.id,
      kept.concat(withIds([{ from, audience, text: update }], kept.length + 1)),
    );
  }
}

async function saveTranscript(viewer: Viewer, id: string, lines: TranscriptLine[]): Promise<void> {
  const capped = lines.slice(-80);
  await sql(
    `update calls set transcript = $1 where id = $2 and owner_sub = $3 and stage = $4`,
    [JSON.stringify(capped), id, viewer.sub, viewer.stage],
  );
}

function scenarioFromRow(row: CallRow): Scenario {
  const known = SCENARIOS[row.scenario_id];
  if (known) return known;
  return {
    id: row.scenario_id,
    direction: row.direction === "inbound" ? "inbound" : "outbound",
    purpose: "service_callback",
    remoteName: row.remote_name,
    remoteE164: row.remote_e164,
    matched: false,
    crm: null,
    medical: null,
    callerOpening: null,
  };
}

function makeContext(
  business: BusinessView,
  connectors: Record<Slot, ConnectorView | null>,
  mobile: MobileView | null,
  scenario: Scenario,
  hostedCli: string,
): AgentContext {
  const clinical = business.sector === "clinical";
  const medicalLocked = Boolean(scenario.medical) && clinical && !connectors.medical?.contractsConfirmed;
  const crmLocked = Boolean(scenario.matched) && !connectors.crm?.contractsConfirmed;
  return {
    tradingName: business.tradingName,
    agentName: business.agentName,
    callerName: scenario.remoteName,
    direction: scenario.direction,
    callerOpening: scenario.callerOpening,
    matched: scenario.matched,
    crm: scenario.crm,
    crmLocked,
    medical: clinical ? scenario.medical : null,
    medicalLocked,
    hostedDisplay: formatPhone(hostedCli),
    mobileDisplay: mobile ? formatPhone(mobile.e164) : "your mobile",
  };
}

async function loadBusiness(viewer: Viewer): Promise<BusinessView | null> {
  const rows = await sql<BusinessRow>(
    `select legal_name, trading_name, country_code, company_number, sector, role_title, agent_name, reminder_consent, attested_at
     from businesses where owner_sub = $1 and stage = $2`,
    [viewer.sub, viewer.stage],
  );
  const row = rows[0];
  if (!row) return null;
  const sector: Sector = row.sector === "clinical" ? "clinical" : "other";
  return {
    legalName: row.legal_name,
    tradingName: row.trading_name,
    countryCode: row.country_code,
    companyNumber: row.company_number,
    sector,
    roleTitle: row.role_title,
    agentName: row.agent_name,
    reminderConsent: flag(row.reminder_consent),
    attestedAt: londonStamp(row.attested_at),
  };
}

async function loadConnectors(viewer: Viewer): Promise<Record<Slot, ConnectorView | null>> {
  const rows = await sql<ConnectorRow>(
    `select slot, platform_id, contracts_confirmed, presented_e164, updated_at
     from connectors where owner_sub = $1 and stage = $2`,
    [viewer.sub, viewer.stage],
  );
  const empty: Record<Slot, ConnectorView | null> = { crm: null, medical: null, telephony: null };
  for (const row of rows) {
    if (row.slot !== "crm" && row.slot !== "medical" && row.slot !== "telephony") continue;
    const platform = platformById(row.platform_id);
    if (!platform) continue;
    empty[row.slot] = {
      slot: row.slot,
      platformId: platform.id,
      platformName: platform.name,
      contractsConfirmed: flag(row.contracts_confirmed),
      presentedE164: row.presented_e164,
      presentedDisplay: row.presented_e164 ? formatPhone(row.presented_e164) : "",
      bridgeFit: platform.bridgeFit ?? null,
    };
  }
  return empty;
}

async function loadMobile(viewer: Viewer): Promise<MobileView | null> {
  const rows = await sql<MobileRow>(
    `select e164, label, authorised_at from mobiles where owner_sub = $1 and stage = $2`,
    [viewer.sub, viewer.stage],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    e164: row.e164,
    display: formatPhone(row.e164),
    label: row.label,
    authorisedAt: londonStamp(row.authorised_at),
  };
}

async function loadCalls(
  viewer: Viewer,
  business: BusinessView | null,
  connectors: Record<Slot, ConnectorView | null>,
  mobile: MobileView | null,
): Promise<CallView[]> {
  const rows = await sql<CallRow>(
    `select id, direction, purpose, state, scenario_id, remote_name, remote_e164, hosted_cli, mobile_e164, bridge_mode, transcript, created_at
     from calls where owner_sub = $1 and stage = $2
     order by created_at desc limit 15`,
    [viewer.sub, viewer.stage],
  );
  if (!business) return [];
  return rows.map((row) => toCallView(row, business, connectors, mobile));
}

function toCallView(
  row: CallRow,
  business: BusinessView,
  connectors: Record<Slot, ConnectorView | null>,
  mobile: MobileView | null,
): CallView {
  const scenario = scenarioFromRow(row);
  const clinical = business.sector === "clinical";
  const crmReady = Boolean(connectors.crm?.contractsConfirmed);
  const medicalReady = Boolean(connectors.medical?.contractsConfirmed);
  let crm: RecordCard | null = null;
  if (scenario.matched && scenario.crm) {
    crm = crmReady
      ? { locked: false, status: scenario.crm.status, last: scenario.crm.last }
      : { locked: true, reason: "Sealed until you confirm the CRM data processing agreement." };
  }
  let medical: MedicalCard | null = null;
  if (scenario.medical && clinical) {
    medical = medicalReady
      ? { locked: false, ...scenario.medical }
      : { locked: true, reason: "Sealed until you confirm the medical platform contracts." };
  }
  const telephony = connectors.telephony;
  const platformFit = telephony?.bridgeFit ?? null;
  const blockers = bridgeGate({
    hasBusiness: true,
    hasMobile: Boolean(mobile),
    telephonyReady: Boolean(telephony?.contractsConfirmed),
    purpose: row.purpose,
    matched: scenario.matched,
    crmReady,
    clinical,
    hasMedical: Boolean(scenario.medical),
    medicalReady,
    reminderConsent: business.reminderConsent,
  });
  const fitNote = !telephony
    ? "The sample line is standing in until you choose a hosted platform."
    : platformFit === "partial" || platformFit === "operator"
      ? `${telephony.platformName} is marked ${FIT_LABEL[platformFit]}. This call uses the sample line, which shows the full bridge.`
      : `${telephony.platformName} can run the full bridge. This call still uses the sample line until live credentials are in use.`;
  const state = isState(row.state) ? row.state : "with_agent";
  return {
    id: row.id,
    direction: row.direction === "inbound" ? "inbound" : "outbound",
    purpose: row.purpose,
    purposeLabel: PURPOSES[row.purpose] ?? "Call",
    state,
    remoteName: row.remote_name,
    remoteDisplay: formatPhone(row.remote_e164),
    hostedDisplay: formatPhone(row.hosted_cli),
    hostedIsSample: row.hosted_cli === SAMPLE_CLI,
    mobileDisplay: mobile ? formatPhone(mobile.e164) : "",
    sample: true,
    matched: scenario.matched,
    crm,
    medical,
    transcript: parseTranscript(row.transcript),
    bridgeBlockers: state === "ended" ? [] : blockers,
    platformName: telephony?.platformName ?? "Sample line",
    bridgeFit: platformFit ?? "sample",
    fitNote,
    createdAt: londonStamp(row.created_at),
  };
}

function isState(value: string): value is CallState {
  return value === "with_agent" || value === "whisper" || value === "bridged" || value === "handoff" || value === "ended";
}

async function loadAudit(viewer: Viewer): Promise<AuditView[]> {
  const rows = await sql<AuditRow>(
    `select id, action, detail, at from audit_events
     where owner_sub = $1 and stage = $2 order by at desc limit 40`,
    [viewer.sub, viewer.stage],
  );
  return rows.map((row) => ({
    id: row.id,
    action: row.action,
    detail: row.detail,
    at: londonStamp(row.at),
  }));
}

async function audit(viewer: Viewer, action: string, detail: string): Promise<void> {
  await sql(
    `insert into audit_events (id, owner_sub, stage, action, detail) values ($1,$2,$3,$4,$5)`,
    [randomUUID(), viewer.sub, viewer.stage, action, detail.slice(0, 500)],
  );
}

function parseTranscript(raw: string): TranscriptLine[] {
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.flatMap((item) => {
      if (typeof item !== "object" || item === null) return [];
      const line = item as Partial<TranscriptLine>;
      if (typeof line.id !== "string" || typeof line.text !== "string") return [];
      if (line.from !== "caller" && line.from !== "agent" && line.from !== "you" && line.from !== "system") return [];
      if (line.audience !== "call" && line.audience !== "you") return [];
      return [{ id: line.id, from: line.from, audience: line.audience, text: line.text }];
    });
  } catch {
    return [];
  }
}

function flag(value: unknown): boolean {
  return value === true || value === "t" || value === "true" || value === 1;
}

function slotLabel(slot: Slot): string {
  if (slot === "crm") return "CRM";
  if (slot === "medical") return "medical platform";
  return "hosted line";
}
