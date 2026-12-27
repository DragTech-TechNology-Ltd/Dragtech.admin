import "server-only";

export const SAMPLE_CLI = "+442079460180";

export type MedicalFact = {
  service: string;
  when: string;
  clinician: string;
  site: string;
};

export type CrmFact = {
  status: string;
  last: string;
};

export type Scenario = {
  id: string;
  direction: "inbound" | "outbound";
  purpose: "inbound_service" | "inbound_new" | "appointment_reminder" | "service_callback";
  remoteName: string;
  remoteE164: string;
  matched: boolean;
  crm: CrmFact | null;
  medical: MedicalFact | null;
  callerOpening: string | null;
};

export const SCENARIOS: Record<string, Scenario> = {
  "priya-inbound": {
    id: "priya-inbound",
    direction: "inbound",
    purpose: "inbound_service",
    remoteName: "Priya Shah",
    remoteE164: "+447700900214",
    matched: true,
    crm: {
      status: "Returning patient",
      last: "Spoke to reception about a knee follow-up on 2 December.",
    },
    medical: {
      service: "Physiotherapy follow-up",
      when: "Thursday 18 December, 09:40",
      clinician: "Joanne Adeyemi",
      site: "Aldergate Rooms",
    },
    callerOpening: "Hello, it's Priya Shah. Can I check I'm still booked on Thursday?",
  },
  "unknown-inbound": {
    id: "unknown-inbound",
    direction: "inbound",
    purpose: "inbound_new",
    remoteName: "Unknown caller",
    remoteE164: "+447700900558",
    matched: false,
    crm: null,
    medical: null,
    callerOpening: "Hi, I was given this number. Do you have anything under the name Ellis?",
  },
  "daniel-outbound": {
    id: "daniel-outbound",
    direction: "outbound",
    purpose: "appointment_reminder",
    remoteName: "Daniel Okonkwo",
    remoteE164: "+447700900773",
    matched: true,
    crm: {
      status: "New assessment",
      last: "Referred in by the practice and booked for Monday.",
    },
    medical: {
      service: "New assessment",
      when: "Monday 22 December, 14:10",
      clinician: "Joanne Adeyemi",
      site: "Aldergate Rooms",
    },
    callerOpening: null,
  },
};
