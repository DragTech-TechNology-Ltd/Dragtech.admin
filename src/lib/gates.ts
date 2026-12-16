export type BridgeInput = {
  hasBusiness: boolean;
  hasMobile: boolean;
  telephonyReady: boolean;
  purpose: string;
  matched: boolean;
  crmReady: boolean;
  clinical: boolean;
  hasMedical: boolean;
  medicalReady: boolean;
  reminderConsent: boolean;
};

export function bridgeGate(input: BridgeInput): string[] {
  const reasons: string[] = [];
  if (!input.hasBusiness) reasons.push("Set the business up first.");
  if (!input.telephonyReady) {
    reasons.push("Choose the hosted phone platform and confirm this business may place calls on it.");
  }
  if (!input.hasMobile) reasons.push("Authorise the mobile number that may join the agent's call.");
  if (input.matched && !input.crmReady) {
    reasons.push("Confirm the CRM data processing agreement before this caller is joined to your mobile.");
  }
  if (input.clinical && input.hasMedical && !input.medicalReady) {
    reasons.push("Confirm the medical platform contracts before this appointment can be on a bridged call.");
  }
  if (input.purpose === "appointment_reminder" && !input.reminderConsent) {
    reasons.push("Confirm a PECR or TCPA basis before a reminder call is bridged.");
  }
  return reasons;
}

export function reminderGate(input: {
  hasBusiness: boolean;
  clinical: boolean;
  crmReady: boolean;
  medicalReady: boolean;
  reminderConsent: boolean;
}): string[] {
  const reasons: string[] = [];
  if (!input.hasBusiness) reasons.push("Set the business up first.");
  if (!input.reminderConsent) {
    reasons.push("Confirm a PECR or TCPA basis for appointment reminders before this call is placed.");
  }
  if (!input.crmReady) reasons.push("Confirm the CRM data processing agreement before the reminder is placed.");
  if (input.clinical && !input.medicalReady) {
    reasons.push("Confirm the medical platform contracts before an appointment time is spoken.");
  }
  return reasons;
}
