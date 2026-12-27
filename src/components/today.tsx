"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { SCENARIO_CHOICES } from "../lib/choices";
import { greeting } from "../lib/time";
import { CallMobile } from "./call-mobile";
import { Reasons } from "./reasons";
import { useHandline } from "./use-handline";

export function Today() {
  const router = useRouter();
  const { state, error, loading, busy, send } = useHandline();
  const [reasons, setReasons] = useState<string[]>([]);
  const [form, setForm] = useState({
    legalName: "",
    tradingName: "",
    countryCode: "GB",
    companyNumber: "",
    sector: "clinical",
    roleTitle: "",
    agentName: "Drax",
    reminderConsent: false,
    actingForBusiness: false,
  });

  if (loading) return <p className="h-page h-quiet">Opening Comparison Dragon Assistant…</p>;
  if (error || !state) return <p className="h-page h-quiet">{error ?? "Comparison Dragon Assistant could not open."}</p>;

  async function saveBusiness(event: FormEvent) {
    event.preventDefault();
    const result = await send("/api/business", form);
    setReasons(result.ok ? [] : result.reasons);
  }

  async function start(scenarioId: string) {
    const result = await send("/api/calls", { scenarioId });
    if (!result.ok) {
      setReasons(result.reasons);
      return;
    }
    if (result.callId) router.push(`/line?call=${result.callId}`);
  }

  if (!state.business) {
    return (
      <main className="h-page">
        <CallMobile />
        <p className="h-kicker" style={{ marginTop: 28 }}>For businesses</p>
        <h1 className="h-title">Comparison Dragon Assistant keeps Drax, the hosted line, and your mobile on one call.</h1>
        <p className="h-lead">
          It is for a small business that can connect a CRM and, where it keeps patient records, a medical platform.
          It is a business line, with the contracts those systems require confirmed before their data joins a call.
        </p>
        <form className="h-card h-form" onSubmit={saveBusiness}>
          <div className="h-split">
            <label className="h-field">
              <span>Legal name</span>
              <input value={form.legalName} onChange={(event) => setForm({ ...form, legalName: event.target.value })} required />
            </label>
            <label className="h-field">
              <span>Name callers should hear</span>
              <input value={form.tradingName} onChange={(event) => setForm({ ...form, tradingName: event.target.value })} required />
            </label>
          </div>
          <div className="h-split">
            <label className="h-field">
              <span>Country</span>
              <select value={form.countryCode} onChange={(event) => setForm({ ...form, countryCode: event.target.value })}>
                <option value="GB">United Kingdom</option>
                <option value="IE">Ireland</option>
                <option value="US">United States</option>
                <option value="OTHER">Other — use + numbers</option>
              </select>
            </label>
            <label className="h-field">
              <span>Company number, if you have one</span>
              <input value={form.companyNumber} onChange={(event) => setForm({ ...form, companyNumber: event.target.value })} />
            </label>
          </div>
          <div className="h-split">
            <label className="h-field">
              <span>Your role</span>
              <input value={form.roleTitle} onChange={(event) => setForm({ ...form, roleTitle: event.target.value })} placeholder="Practice manager" required />
            </label>
            <label className="h-field">
              <span>Agent name</span>
              <input value={form.agentName} onChange={(event) => setForm({ ...form, agentName: event.target.value })} required />
            </label>
          </div>
          <label className="h-field">
            <span>What this business keeps</span>
            <select value={form.sector} onChange={(event) => setForm({ ...form, sector: event.target.value })}>
              <option value="clinical">A clinical or care record, as well as a CRM</option>
              <option value="other">A CRM, and no patient record</option>
            </select>
          </label>
          <label className="h-check">
            <input
              type="checkbox"
              checked={form.reminderConsent}
              onChange={(event) => setForm({ ...form, reminderConsent: event.target.checked })}
            />
            <span>This business already has a PECR or TCPA basis for appointment reminder calls.</span>
          </label>
          <label className="h-check">
            <input
              type="checkbox"
              checked={form.actingForBusiness}
              onChange={(event) => setForm({ ...form, actingForBusiness: event.target.checked })}
              required
            />
            <span>I am acting for this business. This is not a personal calling app.</span>
          </label>
          <div>
            <button className="h-button" disabled={busy} type="submit">Save the business</button>
            <Reasons reasons={reasons} />
          </div>
        </form>
      </main>
    );
  }

  const business = state.business;
  const lineReady = Boolean(state.connectors.crm?.contractsConfirmed)
    && (business.sector !== "clinical" || Boolean(state.connectors.medical?.contractsConfirmed))
    && Boolean(state.connectors.telephony?.contractsConfirmed)
    && Boolean(state.mobile);
  const readyBits = [
    state.connectors.crm?.contractsConfirmed ? "CRM contract confirmed" : "CRM contract still open",
    business.sector === "clinical"
      ? state.connectors.medical?.contractsConfirmed
        ? "Medical contracts confirmed"
        : "Medical contracts still open"
      : "No patient record on this line",
    state.connectors.telephony?.contractsConfirmed ? "Hosted line confirmed" : "Hosted line still open",
    state.mobile ? "Mobile authorised" : "Mobile still to authorise",
  ];

  return (
    <main className="h-page">
      <CallMobile />
      <p className="h-kicker" style={{ marginTop: 28 }}>{greeting()}</p>
      <h1 className="h-title">{business.tradingName}</h1>
      <p className="h-lead">
        {business.agentName} answers on the business line. Your mobile can join that call, and callers keep seeing the business number.
      </p>
      <div className="h-grid">
        <section className="h-card">
          <h2>Open a sample call</h2>
          <p className="h-quiet">These callers are fictional. Nothing is dialled.</p>
          <div className="h-list">
            {SCENARIO_CHOICES.map((choice) => (
              <button key={choice.id} className="h-choice" type="button" disabled={busy} onClick={() => start(choice.id)}>
                {choice.title}
                <small>{choice.blurb}</small>
              </button>
            ))}
          </div>
          <Reasons reasons={reasons} />
        </section>
        <section className="h-panel">
          <h2>Before a live account</h2>
          <ul className="h-status">
            {readyBits.map((bit) => (
              <li key={bit}>
                <span>{bit}</span>
              </li>
            ))}
          </ul>
          <p className="h-quiet">
            {lineReady ? (
              <>The sample line can bridge your mobile. A live CRM, medical platform, or phone network stays on sample data until you name that account.</>
            ) : (
              <><Link href="/connections">Set the connections</Link>. The bridge stays shut until the ones a call needs are confirmed.</>
            )}
          </p>
          {state.calls.length > 0 && (
            <>
              <h3>Recent calls</h3>
              <ul className="h-list">
                {state.calls.slice(0, 4).map((call) => (
                  <li key={call.id}>
                    <Link href={`/line?call=${call.id}`}>
                      {call.remoteName}
                      <small>{call.createdAt} · {call.state === "ended" ? "Ended" : "On the line"}</small>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
