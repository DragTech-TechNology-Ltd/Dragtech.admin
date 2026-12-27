export const SCENARIO_CHOICES = [
  {
    id: "priya-inbound",
    title: "Answer Priya Shah",
    blurb: "A returning caller asking about Thursday.",
  },
  {
    id: "unknown-inbound",
    title: "Answer an unknown number",
    blurb: "No match on the practice list. The agent takes a message and does not invent a record.",
  },
  {
    id: "daniel-outbound",
    title: "Reminder for Daniel Okonkwo",
    blurb: "Placed only after a reminder basis, the CRM contract, and the medical contract are confirmed.",
  },
] as const;
