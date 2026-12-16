import { greeting } from "./time";

export type DraftLine = {
  from: "caller" | "agent" | "you" | "system";
  audience: "call" | "you";
  text: string;
};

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

export type AgentContext = {
  tradingName: string;
  agentName: string;
  callerName: string;
  direction: "inbound" | "outbound";
  callerOpening: string | null;
  matched: boolean;
  crm: CrmFact | null;
  crmLocked: boolean;
  medical: MedicalFact | null;
  medicalLocked: boolean;
  hostedDisplay: string;
  mobileDisplay: string;
};

export function openingLines(ctx: AgentContext): DraftLine[] {
  const lines: DraftLine[] = [];
  if (ctx.callerOpening) {
    lines.push({ from: "caller", audience: "call", text: ctx.callerOpening });
  }
  lines.push({ from: "agent", audience: "call", text: spokenOpening(ctx) });
  if (ctx.matched && ctx.crmLocked) {
    lines.push({
      from: "agent",
      audience: "you",
      text: "A CRM match exists for this number. It stays off the call until the data processing agreement is confirmed.",
    });
  }
  if (ctx.medical && ctx.medicalLocked) {
    lines.push({
      from: "agent",
      audience: "you",
      text: "An appointment exists for this caller. It stays off the call until the medical platform contracts are confirmed.",
    });
  }
  return lines;
}

function spokenOpening(ctx: AgentContext): string {
  if (ctx.direction === "outbound" && ctx.medical && !ctx.medicalLocked) {
    return `Hello, this is ${ctx.agentName} calling from ${ctx.tradingName} with an appointment reminder. ${ctx.callerName}, you have a ${spokenService(ctx.medical.service)} on ${ctx.medical.when} with ${ctx.medical.clinician} at ${ctx.medical.site}.`;
  }
  if (ctx.direction === "outbound") {
    return `Hello, this is ${ctx.agentName} calling from ${ctx.tradingName} on the business line. I don't have a record I can read for this number, so I won't quote an appointment.`;
  }
  const hello = greeting();
  if (!ctx.matched) {
    return `${hello}, ${ctx.tradingName}, you're through to ${ctx.agentName}. I can't find this number on the practice list. I can take a message. I don't open or create a clinical record from a phone call.`;
  }
  if (ctx.medical && !ctx.medicalLocked) {
    return `${hello}, ${ctx.tradingName}, you're through to ${ctx.agentName}. ${ctx.callerName}, your ${spokenService(ctx.medical.service)} is still booked for ${ctx.medical.when} with ${ctx.medical.clinician} at ${ctx.medical.site}.`;
  }
  if (ctx.medical && ctx.medicalLocked) {
    return `${hello}, ${ctx.tradingName}, you're through to ${ctx.agentName}. I can take a message about the booking. The appointment record stays off this call until the practice confirms the medical platform contracts.`;
  }
  return `${hello}, ${ctx.tradingName}, you're through to ${ctx.agentName}. I can take a message.`;
}

function spokenService(service: string): string {
  return service.charAt(0).toLowerCase() + service.slice(1);
}

export function replyToPractice(text: string, ctx: AgentContext): DraftLine[] {
  const q = text.toLowerCase();
  if (/full (notes|record)|diagnosis|medication|prescription|clinical notes|what.s wrong|symptoms/.test(q)) {
    return [
      {
        from: "agent",
        audience: "you",
        text: "The line carries the appointment time, the type of visit, the clinician, and the site. Clinical notes, a diagnosis, and medication stay in the medical platform.",
      },
    ];
  }
  if (/whisper/.test(q)) {
    return [
      {
        from: "agent",
        audience: "you",
        text: "Whisper rings your mobile so you can hear me. The caller does not hear that leg. Use Whisper when you want that.",
      },
    ];
  }
  if (/hand\s?over|take over|transfer to me/.test(q)) {
    return [
      {
        from: "agent",
        audience: "you",
        text: "Handover tells the caller a person from the practice is joining, then you speak and I stay on to write the outcome. Use Hand over.",
      },
    ];
  }
  if (/bridge|my mobile|put me on|add me|conference/.test(q)) {
    return [
      {
        from: "agent",
        audience: "you",
        text: `I can bridge your mobile into this call. Callers keep seeing ${ctx.hostedDisplay}. Your mobile is not the caller ID. Use Bridge my mobile.`,
      },
    ];
  }
  if (/appointment|thursday|monday|when is|booked|what time/.test(q)) {
    if (!ctx.medical) {
      return [
        {
          from: "agent",
          audience: "call",
          text: "I don't have an appointment on this call, so I can't confirm a time. I can take a message.",
        },
      ];
    }
    if (ctx.medicalLocked) {
      return [
        {
          from: "agent",
          audience: "you",
          text: "The appointment stays off this call until the medical platform contracts are confirmed.",
        },
      ];
    }
    return [
      {
        from: "agent",
        audience: "call",
        text: `Your ${spokenService(ctx.medical.service)} is booked for ${ctx.medical.when} with ${ctx.medical.clinician} at ${ctx.medical.site}.`,
      },
    ];
  }
  if (/who is|who's calling|crm|recognise|recognize/.test(q)) {
    if (!ctx.matched || !ctx.crm) {
      return [
        {
          from: "agent",
          audience: "you",
          text: "This number is not on the sample practice list. I won't invent a match.",
        },
      ];
    }
    if (ctx.crmLocked) {
      return [
        {
          from: "agent",
          audience: "you",
          text: "I can hear the caller. The CRM match stays hidden until the data processing agreement is confirmed.",
        },
      ];
    }
    return [
      {
        from: "agent",
        audience: "you",
        text: `${ctx.callerName} is on the sample CRM as ${ctx.crm.status}. Last activity: ${ctx.crm.last}`,
      },
    ];
  }
  return [
    {
      from: "agent",
      audience: "you",
      text: `I'm ${ctx.agentName} on the ${ctx.tradingName} line. I can confirm an appointment I am allowed to see, take a message, or bridge your mobile.`,
    },
  ];
}

export function bridgeLines(
  mode: "bridge" | "whisper" | "handoff",
  ctx: AgentContext,
  note: string,
): DraftLine[] {
  if (mode === "whisper") {
    return [
      {
        from: "system",
        audience: "you",
        text: `Your mobile ${ctx.mobileDisplay} is on a whisper. The caller cannot hear it. Callers still see ${ctx.hostedDisplay}. ${note}`,
      },
      { from: "agent", audience: "you", text: whisperBrief(ctx) },
    ];
  }
  if (mode === "handoff") {
    return [
      {
        from: "agent",
        audience: "call",
        text: "I'm going to bring someone from the practice onto this call. You'll stay on the same number.",
      },
      {
        from: "system",
        audience: "you",
        text: `Your mobile has the call. ${ctx.agentName} stays on to write the outcome. Your mobile number is not shown to the caller. ${note}`,
      },
    ];
  }
  return [
    {
      from: "agent",
      audience: "call",
      text: "I'm adding a colleague from the practice. The number you're calling doesn't change.",
    },
    {
      from: "system",
      audience: "you",
      text: `Your mobile is on the bridge with the agent and the caller. Presented number: ${ctx.hostedDisplay}. Your mobile is a joined leg, not the caller ID. ${note}`,
    },
  ];
}

function whisperBrief(ctx: AgentContext): string {
  const who = ctx.matched ? ctx.callerName : "An unmatched caller";
  if (ctx.medical && !ctx.medicalLocked) {
    return `${who}. ${ctx.medical.service} on ${ctx.medical.when} with ${ctx.medical.clinician}. You are on a whisper.`;
  }
  if (ctx.medical && ctx.medicalLocked) {
    return `${who}. The appointment is still sealed. You are on a whisper.`;
  }
  return `${who}. There is no appointment on this call. You are on a whisper.`;
}

export function endLines(ctx: AgentContext): DraftLine[] {
  const about = ctx.matched ? ctx.callerName : "the caller";
  return [
    {
      from: "system",
      audience: "you",
      text: `Call ended. Sample outcome, not written to a live CRM: ${ctx.agentName} handled ${about} on ${ctx.hostedDisplay}.`,
    },
  ];
}

export function withIds<T extends DraftLine>(lines: T[], start: number): Array<T & { id: string }> {
  return lines.map((line, index) => ({ ...line, id: `l${start + index}` }));
}
