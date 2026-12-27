export type Slot = "crm" | "medical" | "telephony";

export type Sector = "clinical" | "other";

export type CallState = "with_agent" | "whisper" | "bridged" | "handoff" | "ended";

export type Audience = "call" | "you";

export type Speaker = "caller" | "agent" | "you" | "system";

export type TranscriptLine = {
  id: string;
  from: Speaker;
  audience: Audience;
  text: string;
};

export type BusinessView = {
  legalName: string;
  tradingName: string;
  countryCode: string;
  companyNumber: string;
  sector: Sector;
  roleTitle: string;
  agentName: string;
  reminderConsent: boolean;
  attestedAt: string;
};

export type ConnectorView = {
  slot: Slot;
  platformId: string;
  platformName: string;
  contractsConfirmed: boolean;
  presentedE164: string;
  presentedDisplay: string;
  bridgeFit: "full" | "partial" | "operator" | null;
};

export type MobileView = {
  e164: string;
  display: string;
  label: string;
  authorisedAt: string;
};

export type RecordCard =
  | { locked: false; status: string; last: string }
  | { locked: true; reason: string };

export type MedicalCard =
  | { locked: false; service: string; when: string; clinician: string; site: string }
  | { locked: true; reason: string };

export type CallView = {
  id: string;
  direction: "inbound" | "outbound";
  purpose: string;
  purposeLabel: string;
  state: CallState;
  remoteName: string;
  remoteDisplay: string;
  hostedDisplay: string;
  hostedIsSample: boolean;
  mobileDisplay: string;
  sample: boolean;
  matched: boolean;
  crm: RecordCard | null;
  medical: MedicalCard | null;
  transcript: TranscriptLine[];
  bridgeBlockers: string[];
  platformName: string;
  bridgeFit: "full" | "partial" | "operator" | "sample";
  fitNote: string;
  createdAt: string;
};

export type AuditView = {
  id: string;
  action: string;
  detail: string;
  at: string;
};

export type AppState = {
  viewer: {
    name: string;
    kind: "person" | "key";
    simulated: boolean;
    preview: boolean;
  };
  business: BusinessView | null;
  connectors: Record<Slot, ConnectorView | null>;
  mobile: MobileView | null;
  calls: CallView[];
  audit: AuditView[];
  liveTelephony: boolean;
  sampleBanner: string;
};
