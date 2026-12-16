"use client";

import { useHandline } from "./use-handline";

export function Invention() {
  const { state, error, loading } = useHandline();
  if (loading) return <p className="h-page h-quiet">Opening the invention record…</p>;
  if (error || !state) return <p className="h-page h-quiet">{error ?? "Comparison Dragon Assistant could not open."}</p>;
  const business = state.business;

  return (
    <main className="h-page">
      <p className="h-kicker">Draft for counsel · 16 December 2026</p>
      <h1 className="h-title">The Assistant bridge</h1>
      <p className="h-lead">
        An invention record for your patent attorney. This is not a filed application, not a filing receipt, and not a granted patent.
        Comparison Dragon Assistant cannot file at the UK IPO or anywhere else.
      </p>
      <p>
        Prepared for the signed-in viewer{state.viewer.simulated ? " of this local preview" : `, ${state.viewer.name}`}.
        {business ? ` The business named in this copy is ${business.legalName}.` : " Name the business on Today and it will appear here."}
        {" "}The product is Comparison Dragon Assistant, from Comparison Dragon at comparethedragon.com. Support is support@comparethedragon.com. Whether the applicant is you or Comparison Dragon is for counsel, and for an assignment if one is needed.
      </p>
      <section className="h-panel">
        <h2>The method</h2>
        <ol className="h-steps">
          <li>A call is handled on a hosted telephony platform under the business number.</li>
          <li>An AI agent is a participant that controls the call and may speak.</li>
          <li>A mobile number, authorised for a named person at the business, can be joined as a further leg.</li>
          <li>The caller continues to see the hosted business number. The mobile is not presented as the caller ID.</li>
          <li>Before that leg is created, the line checks the business, the mobile, the hosted platform, the purpose of the call, and the CRM or medical contract if that context would be on the call.</li>
        </ol>
        <p>Three ways the mobile joins:</p>
        <ul className="h-steps">
          <li>Supervise. You hear and speak. The agent stays.</li>
          <li>Whisper. You and the agent hear each other. The caller does not hear you.</li>
          <li>Handover. You speak. The agent stays quiet and writes the outcome.</li>
        </ul>
      </section>
      <section style={{ marginTop: 18 }}>
        <h2>What is already ordinary</h2>
        <p className="h-lead">
          Conference calls, warm transfer, click-to-call, and an assistant that answers and transfers are known.
          Counsel should treat them as such and run a prior-art search. The question to put to them is whether this combination is new:
          the agent creates the mobile leg during the call, the hosted business number stays the only presented identity, and a data-category gate runs before the mobile is joined.
        </p>
      </section>
      <section style={{ marginTop: 18 }}>
        <h2>Draft method, for counsel to rewrite</h2>
        <div className="h-claim">
          A computer-implemented method comprising: receiving a telephony call at a hosted communications platform under a business caller identity;
          attaching an automated agent as a call-control participant; retrieving a minimum-necessary context record from a customer system or a clinical system only after a stored contract attestation for that system is present, the context record excluding free-text clinical notes;
          and, responsive to an authorisation from an enrolled mobile station, originating a further call leg from the hosted platform to the enrolled mobile station and joining that leg to the call such that the business caller identity remains the identity presented to the remote party.
        </div>
        <p className="h-quiet">
          The technical effect to point at is in the signalling: which identity is asserted, which station is joined, and which media path the remote party can hear.
          It is a method of joining a call, not a claim to “an AI receptionist” in the abstract.
        </p>
      </section>
      <p>
        UK filings are made through a patent attorney at the{" "}
        <a href="https://www.gov.uk/patent-your-invention" rel="noreferrer">UK Intellectual Property Office</a>.
        A US filing is made at the USPTO. Ask counsel which route fits, and do not file this page as it stands.
      </p>
      <button className="h-button-ghost h-noprint" type="button" onClick={() => window.print()}>
        Print or save this record
      </button>
    </main>
  );
}
