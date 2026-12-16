"use client";

import Link from "next/link";
import { useState } from "react";
import { Reasons } from "./reasons";
import { useHandline } from "./use-handline";

export function Compliance() {
  const { state, error, loading, busy, send } = useHandline();
  const [reasons, setReasons] = useState<string[]>([]);
  if (loading) return <p className="h-page h-quiet">Opening the control list…</p>;
  if (error || !state) return <p className="h-page h-quiet">{error ?? "Comparison Dragon Assistant could not open."}</p>;

  const business = state.business;
  const medicalUsed = business?.sector === "clinical";
  const rows: { label: string; word: string; done: boolean }[] = [
    { label: "Business attestation", word: business ? "In place" : "Still open", done: Boolean(business) },
    {
      label: "CRM data processing agreement",
      word: state.connectors.crm?.contractsConfirmed ? "In place" : "Still open",
      done: Boolean(state.connectors.crm?.contractsConfirmed),
    },
    {
      label: "Medical platform contracts",
      word: !medicalUsed ? "Not used" : state.connectors.medical?.contractsConfirmed ? "In place" : "Still open",
      done: !medicalUsed || Boolean(state.connectors.medical?.contractsConfirmed),
    },
    {
      label: "Hosted line authorised",
      word: state.connectors.telephony?.contractsConfirmed ? "In place" : "Still open",
      done: Boolean(state.connectors.telephony?.contractsConfirmed),
    },
    {
      label: "Mobile authorised as a joined leg",
      word: state.mobile ? "In place" : "Still open",
      done: Boolean(state.mobile),
    },
    {
      label: "Reminder calls have a PECR or TCPA basis",
      word: business?.reminderConsent ? "In place" : "Still open",
      done: Boolean(business?.reminderConsent),
    },
  ];

  async function setReminder(reminderConsent: boolean) {
    if (!business) return;
    const result = await send("/api/business", {
      legalName: business.legalName,
      tradingName: business.tradingName,
      countryCode: business.countryCode,
      companyNumber: business.companyNumber,
      sector: business.sector,
      roleTitle: business.roleTitle,
      agentName: business.agentName,
      reminderConsent,
      actingForBusiness: true,
    });
    setReasons(result.ok ? [] : result.reasons);
  }

  return (
    <main className="h-page">
      <p className="h-kicker">Compliance</p>
      <h1 className="h-title">What the line will carry.</h1>
      <p className="h-lead">
        This is the product’s control list, not a legal opinion and not a certificate.
        Confirming a contract here records your word. It does not create a data processing agreement, a business associate agreement, or a HIPAA certification.
      </p>
      {!business && (
        <p className="h-quiet"><Link href="/">Set the business up</Link> to start the list.</p>
      )}
      <ul className="h-card h-status">
        {rows.map((row) => (
          <li key={row.label}>
            <span>{row.label}</span>
            <strong className={row.word === "Still open" ? "h-open" : "h-ok"}>{row.word}</strong>
          </li>
        ))}
      </ul>
      {business && (
        <div className="h-actions" style={{ marginTop: 16 }}>
          <button
            className="h-button-ghost"
            type="button"
            disabled={busy}
            onClick={() => setReminder(!business.reminderConsent)}
          >
            {business.reminderConsent ? "Clear the reminder basis" : "Confirm a basis for reminder calls"}
          </button>
          <Reasons reasons={reasons} />
        </div>
      )}
      <section className="h-panel" style={{ marginTop: 18 }}>
        <h2>What stays off a call</h2>
        <ul className="h-steps">
          <li>Clinical notes, a diagnosis, medication, and attachments stay in the medical platform.</li>
          <li>The line may carry an appointment time, the type of visit, the clinician’s name, and the site, and only after the medical contracts are confirmed.</li>
          <li>Your mobile is never the number presented to the caller. The hosted business number is.</li>
          <li>A reminder is placed only after you confirm a PECR or TCPA basis. Someone calling you is a different purpose.</li>
          <li>Sample names and 07700 or 020 7946 numbers are fictional. They are not written to a live CRM.</li>
        </ul>
      </section>
      <section style={{ marginTop: 18 }}>
        <h2>Audit</h2>
        {state.audit.length === 0 ? (
          <p className="h-quiet">Nothing has been recorded for this sign-in yet.</p>
        ) : (
          <ul className="h-list">
            {state.audit.map((event) => (
              <li key={event.id} className="h-choice">
                {event.detail}
                <small>{event.at} · {event.action}</small>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
