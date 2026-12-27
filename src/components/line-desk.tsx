"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { SCENARIO_CHOICES } from "../lib/choices";
import type { CallView } from "../lib/types";
import { Reasons } from "./reasons";
import { useHandline } from "./use-handline";

const STATE_LABEL: Record<CallView["state"], string> = {
  with_agent: "Speaking to the caller",
  whisper: "Briefing you",
  bridged: "On the bridge with you",
  handoff: "Writing the outcome",
  ended: "Call ended",
};

const MOBILE_LABEL: Record<CallView["state"], string> = {
  with_agent: "Standing by",
  whisper: "On a whisper",
  bridged: "On the bridge",
  handoff: "Speaking",
  ended: "Clear",
};

export function LineDesk() {
  const params = useSearchParams();
  const router = useRouter();
  const focus = params.get("call");
  const { state, error, loading, busy, send } = useHandline();
  const [reasons, setReasons] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [remoteName, setRemoteName] = useState("");
  const [remoteNumber, setRemoteNumber] = useState("");
  const bottom = useRef<HTMLDivElement | null>(null);

  const call = state?.calls.find((item) => item.id === focus) ?? null;

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [call?.transcript.length, call?.state]);

  if (loading) return <p className="h-page h-quiet">Opening the line…</p>;
  if (error || !state) return <p className="h-page h-quiet">{error ?? "Comparison Dragon Assistant could not open."}</p>;
  if (!state.business) {
    return (
      <main className="h-page">
        <h1 className="h-title">Set the business up first.</h1>
        <p className="h-lead"><Link href="/">Today</Link> names the business before the line opens.</p>
      </main>
    );
  }

  async function start(scenarioId: string) {
    const result = await send("/api/calls", { scenarioId });
    setReasons(result.ok ? [] : result.reasons);
    if (result.ok && result.callId) router.push(`/line?call=${result.callId}`);
  }

  async function place(event: FormEvent) {
    event.preventDefault();
    const result = await send("/api/calls", { scenarioId: "custom", remoteName, remoteNumber });
    setReasons(result.ok ? [] : result.reasons);
    if (result.ok && result.callId) router.push(`/line?call=${result.callId}`);
  }

  async function act(action: string, text?: string) {
    if (!call) return;
    const result = await send(`/api/calls/${call.id}`, { action, text, ringForReal: false });
    setReasons(result.ok ? [] : result.reasons);
    if (action === "say") setNote("");
  }

  if (!call) {
    return (
      <main className="h-page">
        <p className="h-kicker">{state.connectors.telephony?.platformName ?? "Sample line"}</p>
        <h1 className="h-title">The line is clear.</h1>
        <p className="h-lead">{state.business.agentName} can answer a sample call, or place a service call back. Nothing is dialled in this copy.</p>
        <div className="h-grid">
          <section className="h-card">
            <h2>Sample callers</h2>
            <div className="h-list">
              {SCENARIO_CHOICES.map((choice) => (
                <button key={choice.id} className="h-choice" type="button" disabled={busy} onClick={() => start(choice.id)}>
                  {choice.title}
                  <small>{choice.blurb}</small>
                </button>
              ))}
            </div>
          </section>
          <form className="h-panel h-form" onSubmit={place}>
            <h2>Call a number back</h2>
            <p className="h-quiet">A service call, with no appointment attached. It stays on the sample line.</p>
            <label className="h-field">
              <span>Who you are calling</span>
              <input value={remoteName} onChange={(event) => setRemoteName(event.target.value)} />
            </label>
            <label className="h-field">
              <span>Number</span>
              <input value={remoteNumber} onChange={(event) => setRemoteNumber(event.target.value)} placeholder="07700 900901" />
            </label>
            <button className="h-button" disabled={busy} type="submit">Place the sample call</button>
          </form>
        </div>
        <Reasons reasons={reasons} />
      </main>
    );
  }

  const agentOn = call.state !== "ended";
  const mobileOn = call.state === "whisper" || call.state === "bridged" || call.state === "handoff";

  return (
    <main className="h-page">
      <p className="h-kicker">{call.purposeLabel} · {call.sample ? "Sample line" : "Live line"}</p>
      <h1 className="h-title">{call.hostedDisplay}</h1>
      <p className="h-lead">
        {call.hostedIsSample ? "Sample business number. " : "Number callers see. "}
        {call.fitNote}
      </p>
      <section className="h-parties" aria-label="Parties on the call">
        <article className="h-party is-on">
          <span className="h-role">Caller</span>
          <strong>{call.remoteName}</strong>
          <span>{call.remoteDisplay}</span>
        </article>
        <article className={agentOn ? "h-party is-on" : "h-party"}>
          <span className="h-role">Agent</span>
          <strong>{state.business.agentName}</strong>
          <span>{STATE_LABEL[call.state]}</span>
        </article>
        <article className={mobileOn ? "h-party is-mobile is-on" : "h-party is-mobile"}>
          <span className="h-role">Your mobile</span>
          <strong>{call.mobileDisplay || "Not authorised"}</strong>
          <span>{MOBILE_LABEL[call.state]}</span>
        </article>
      </section>
      <div className="h-row">
        <section>
          <div className="h-transcript" aria-live="polite">
            {call.transcript.map((line) => (
              <div className="h-bubble" data-audience={line.audience} key={line.id}>
                <span className="h-who">
                  {line.from === "caller" ? call.remoteName : line.from === "agent" ? state.business?.agentName : line.from === "you" ? "You" : "Line"}
                  {line.audience === "you" && line.from !== "you" ? " · only you" : ""}
                </span>
                <p>{line.text}</p>
              </div>
            ))}
            <div ref={bottom} />
          </div>
          {call.state !== "ended" && (
            <form
              className="h-form"
              onSubmit={(event) => {
                event.preventDefault();
                void act("say", note);
              }}
            >
              <label className="h-field">
                <span>Tell {state.business.agentName}</span>
                <input
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="What time is the appointment?"
                />
              </label>
              <button className="h-button-ghost" disabled={busy || note.trim() === ""} type="submit">Send</button>
            </form>
          )}
        </section>
        <aside className="h-panel">
          <h2>On this call</h2>
          {call.crm && (
            <div className={call.crm.locked ? "h-seal" : ""}>
              <span className="h-role">CRM · sample</span>
              {call.crm.locked ? <p>{call.crm.reason}</p> : <p>{call.crm.status}. {call.crm.last}</p>}
            </div>
          )}
          {call.medical && (
            <div className={call.medical.locked ? "h-seal" : ""}>
              <span className="h-role">Appointment · sample</span>
              {call.medical.locked ? (
                <p>{call.medical.reason}</p>
              ) : (
                <p>{call.medical.service}. {call.medical.when}. {call.medical.clinician}, {call.medical.site}.</p>
              )}
            </div>
          )}
          {!call.crm && !call.medical && <p className="h-quiet">No CRM or appointment is attached to this call.</p>}
          {call.state !== "ended" && (
            <div className="h-actions" style={{ marginTop: 16 }}>
              <button className="h-button-copper" type="button" disabled={busy || call.bridgeBlockers.length > 0 || call.state === "bridged"} onClick={() => act("bridge")}>Bridge my mobile</button>
              <button className="h-button-ghost" type="button" disabled={busy || call.bridgeBlockers.length > 0 || call.state === "whisper"} onClick={() => act("whisper")}>Whisper</button>
              <button className="h-button-ghost" type="button" disabled={busy || call.bridgeBlockers.length > 0 || call.state === "handoff"} onClick={() => act("handoff")}>Hand over</button>
              <button className="h-button-ghost" type="button" disabled={busy} onClick={() => act("end")}>End call</button>
            </div>
          )}
          <Reasons reasons={reasons.length > 0 ? reasons : call.state === "ended" ? [] : []} />
          {reasons.length === 0 && call.bridgeBlockers.length > 0 && call.state === "with_agent" && (
            <Reasons reasons={call.bridgeBlockers} tone="wait" />
          )}
          <p className="h-quiet">
            <Link href="/line">Clear this call from the desk</Link>
          </p>
        </aside>
      </div>
    </main>
  );
}
