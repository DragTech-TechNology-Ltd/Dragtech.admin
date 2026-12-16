import type { Slot } from "./types";

export type BridgeFit = "full" | "partial" | "operator";

export type Platform = {
  id: string;
  slot: Slot;
  name: string;
  region: string;
  moves: string;
  regime: string;
  bridgeFit?: BridgeFit;
  bridgeNote?: string;
};

export const PLATFORMS: Platform[] = [
  {
    id: "salesforce",
    slot: "crm",
    name: "Salesforce",
    region: "Worldwide",
    moves: "Contact, account, phone, and the last activity. Not attachments or a full export.",
    regime: "UK GDPR or GDPR, under a data processing agreement. The agent uses the record to recognise who is calling.",
  },
  {
    id: "hubspot",
    slot: "crm",
    name: "HubSpot",
    region: "Worldwide",
    moves: "Contact, company, phone, and the last engagement.",
    regime: "UK GDPR or GDPR, under a data processing agreement.",
  },
  {
    id: "dynamics",
    slot: "crm",
    name: "Microsoft Dynamics 365",
    region: "Worldwide",
    moves: "Contact, account, phone, and the open activity.",
    regime: "UK GDPR or GDPR, under a data processing agreement.",
  },
  {
    id: "zoho",
    slot: "crm",
    name: "Zoho CRM",
    region: "Worldwide",
    moves: "Contact, account, phone, and the last activity.",
    regime: "UK GDPR or GDPR, under a data processing agreement.",
  },
  {
    id: "pipedrive",
    slot: "crm",
    name: "Pipedrive",
    region: "Worldwide",
    moves: "Person, organisation, phone, and the open deal title.",
    regime: "UK GDPR or GDPR, under a data processing agreement.",
  },
  {
    id: "freshsales",
    slot: "crm",
    name: "Freshsales",
    region: "Worldwide",
    moves: "Contact, account, phone, and the last activity.",
    regime: "UK GDPR or GDPR, under a data processing agreement.",
  },
  {
    id: "emis",
    slot: "medical",
    name: "EMIS Web",
    region: "UK general practice",
    moves: "Appointment time, visit type, clinician name, and site. Clinical notes stay in EMIS.",
    regime: "UK GDPR special category data, the common-law duty of confidence, and the NHS DSPT where the practice faces the NHS. Access is through EMIS's partner programme.",
  },
  {
    id: "systmone",
    slot: "medical",
    name: "SystmOne",
    region: "UK general practice",
    moves: "Appointment time, visit type, clinician name, and site. Clinical notes stay in SystmOne.",
    regime: "UK GDPR special category data, the duty of confidence, and the DSPT where it applies. Access is through TPP's partner programme.",
  },
  {
    id: "vision",
    slot: "medical",
    name: "Vision",
    region: "UK general practice",
    moves: "Appointment time, visit type, clinician name, and site.",
    regime: "UK GDPR special category data and the duty of confidence. Access is through the supplier's partner programme.",
  },
  {
    id: "epic",
    slot: "medical",
    name: "Epic",
    region: "Hospitals, FHIR R4",
    moves: "Booked appointment only, via the FHIR interface the organisation enables.",
    regime: "HIPAA where the record is a US patient's, and UK GDPR where the patient is in the UK. A business associate agreement is required for US patient data.",
  },
  {
    id: "oracle-health",
    slot: "medical",
    name: "Oracle Health",
    region: "Hospitals",
    moves: "Booked appointment only, via the interface the organisation enables.",
    regime: "HIPAA for US patient data, UK GDPR for UK patient data, each with the contract that regime requires.",
  },
  {
    id: "athenahealth",
    slot: "medical",
    name: "athenahealth",
    region: "US clinics",
    moves: "Booked appointment only, via athenahealth's API.",
    regime: "HIPAA, with a business associate agreement before any live patient data.",
  },
  {
    id: "cliniko",
    slot: "medical",
    name: "Cliniko",
    region: "Allied health",
    moves: "Appointment time, service name, practitioner, and location.",
    regime: "UK GDPR special category data for a UK practice. HIPAA and a business associate agreement if the account holds US patient data.",
  },
  {
    id: "jane",
    slot: "medical",
    name: "Jane App",
    region: "Allied health",
    moves: "Appointment time, service name, practitioner, and location.",
    regime: "UK GDPR special category data for a UK practice. HIPAA and a business associate agreement if the account holds US patient data.",
  },
  {
    id: "dentally",
    slot: "medical",
    name: "Dentally",
    region: "UK dental",
    moves: "Appointment time, appointment type, clinician, and site. Chart notes stay in Dentally.",
    regime: "UK GDPR special category data and the duty of confidence.",
  },
  {
    id: "twilio",
    slot: "telephony",
    name: "Twilio",
    region: "Programmable voice",
    moves: "The business number to present, the caller's number, and your authorised mobile as a joined leg.",
    regime: "PECR in the UK and TCPA in the US. Service calls and reminder calls are recorded separately. Your mobile is not the presented caller ID.",
    bridgeFit: "full",
    bridgeNote: "Programmable Voice can join the caller, the agent, and your mobile, and present the Twilio number.",
  },
  {
    id: "vonage",
    slot: "telephony",
    name: "Vonage",
    region: "Programmable voice",
    moves: "The business number, the caller's number, and your mobile as a joined leg.",
    regime: "PECR in the UK and TCPA in the US. The business number stays the presented identity.",
    bridgeFit: "full",
    bridgeNote: "The Voice API can run the same kind of bridge. This copy still uses the sample line until that account is the one you name.",
  },
  {
    id: "ringcentral",
    slot: "telephony",
    name: "RingCentral",
    region: "Hosted PBX",
    moves: "Click-to-call and transfer on the extension you choose.",
    regime: "PECR in the UK and TCPA in the US.",
    bridgeFit: "partial",
    bridgeNote: "Call control can place and transfer. A three-way bridge depends on the account.",
  },
  {
    id: "aircall",
    slot: "telephony",
    name: "Aircall",
    region: "Hosted PBX",
    moves: "Click-to-call and the caller's number for the screen.",
    regime: "PECR in the UK and TCPA in the US.",
    bridgeFit: "partial",
    bridgeNote: "The public API covers click-to-call. A third leg is not a general conference API.",
  },
  {
    id: "eightbyeight",
    slot: "telephony",
    name: "8x8",
    region: "Hosted PBX",
    moves: "Click-to-dial and call events.",
    regime: "PECR in the UK and TCPA in the US.",
    bridgeFit: "partial",
    bridgeNote: "Three-way calling depends on the 8x8 product on the account.",
  },
  {
    id: "dialpad",
    slot: "telephony",
    name: "Dialpad",
    region: "Hosted PBX",
    moves: "Call launch and call events.",
    regime: "PECR in the UK and TCPA in the US.",
    bridgeFit: "partial",
    bridgeNote: "Three-way calling depends on the Dialpad plan.",
  },
  {
    id: "gamma",
    slot: "telephony",
    name: "Gamma Horizon",
    region: "UK hosted voice",
    moves: "The business DDI, once Gamma's call-control option is on the account.",
    regime: "PECR. The presented number is the Horizon DDI.",
    bridgeFit: "operator",
    bridgeNote: "Horizon is a hosted PBX. The bridge needs Gamma's call-control or SIP add-on.",
  },
  {
    id: "bt-cloud",
    slot: "telephony",
    name: "BT Cloud Voice",
    region: "UK hosted voice",
    moves: "The business DDI, once BT's call-control option is on the account.",
    regime: "PECR. The presented number is the Cloud Voice DDI.",
    bridgeFit: "operator",
    bridgeNote: "The bridge needs BT's call-control option for the account.",
  },
];

export function platformById(id: string): Platform | undefined {
  return PLATFORMS.find((platform) => platform.id === id);
}

export function platformsFor(slot: Slot): Platform[] {
  return PLATFORMS.filter((platform) => platform.slot === slot);
}

export const FIT_LABEL: Record<BridgeFit, string> = {
  full: "Full bridge",
  partial: "Transfer and click-to-call",
  operator: "Needs the operator add-on",
};
