"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { FIT_LABEL, platformsFor } from "../lib/catalog";
import type { Slot } from "../lib/types";
import { Reasons } from "./reasons";
import { useHandline } from "./use-handline";

const SLOTS: { id: Slot | "mobile"; label: string }[] = [
  { id: "crm", label: "1 · CRM" },
  { id: "medical", label: "2 · Medical record" },
  { id: "telephony", label: "3 · Hosted line" },
  { id: "mobile", label: "4 · Your mobile" },
];

export function Connections() {
  const { state, error, loading, busy, send } = useHandline();
  const [slot, setSlot] = useState<Slot | "mobile">("crm");
  const [platformId, setPlatformId] = useState("");
  const [contractsConfirmed, setContractsConfirmed] = useState(false);
  const [presentedNumber, setPresentedNumber] = useState("");
  const [mobileLabel, setMobileLabel] = useState("Practice owner");
  const [mobileNumber, setMobileNumber] = useState("");
  const [reasons, setReasons] = useState<string[]>([]);
  const [savedNote, setSavedNote] = useState("");

  useEffect(() => {
    if (!state || slot === "mobile") return;
    const current = state.connectors[slot];
    setPlatformId(current?.platformId ?? "");
    setContractsConfirmed(Boolean(current?.contractsConfirmed));
    if (slot === "telephony") setPresentedNumber(current?.presentedDisplay ?? "");
  }, [slot, state]);

  if (loading) return <p className="h-page h-quiet">Opening connections…</p>;
  if (error || !state) return <p className="h-page h-quiet">{error ?? "Comparison Dragon Assistant could not open."}</p>;
  if (!state.business) {
    return (
      <main className="h-page">
        <h1 className="h-title">Set the business up first.</h1>
        <p className="h-lead"><Link href="/">Today</Link> is where the business is named.</p>
      </main>
    );
  }

  const platforms = slot === "mobile" ? [] : platformsFor(slot);
  const selected = platforms.find((platform) => platform.id === platformId);

  async function savePlatform(event: FormEvent) {
    event.preventDefault();
    if (slot === "mobile") return;
    const result = await send("/api/connectors", {
      slot,
      platformId,
      contractsConfirmed,
      presentedNumber,
    });
    setReasons(result.ok ? [] : result.reasons);
    setSavedNote(result.ok ? `Saved ${selected?.name ?? "that connection"}.` : "");
  }

  async function saveMobile(event: FormEvent) {
    event.preventDefault();
    const result = await send("/api/mobile", { label: mobileLabel, number: mobileNumber });
    setReasons(result.ok ? [] : result.reasons);
    setSavedNote(result.ok ? "Mobile authorised." : "");
  }

  return (
    <main className="h-page">
      <p className="h-kicker">Connections</p>
      <h1 className="h-title">Name the systems this business uses.</h1>
      <p className="h-lead">
        Comparison Dragon Assistant is prepared for the major CRMs, medical platforms, and hosted phone systems below.
        This copy answers from sample records. Name the account you use and that connector can be switched on.
        A live medical connector uses only that supplier’s own partner or FHIR interface.
      </p>
      <div className="h-segments" role="tablist">
        {SLOTS.map((item) => (
          <button
            key={item.id}
            className="h-button-ghost"
            type="button"
            aria-pressed={slot === item.id}
            onClick={() => {
              setSlot(item.id);
              setPlatformId("");
              setReasons([]);
              setSavedNote("");
              setContractsConfirmed(false);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {slot === "mobile" ? (
        <form className="h-card h-form" onSubmit={saveMobile}>
          <h2>The mobile that may join the agent</h2>
          <p className="h-quiet">
            This is the Assistant bridge. The hosted platform presents the business number. Your mobile is dialled as another leg, and the caller does not see it. Drax stays on the call with you.
            For a dry run, use 07700 900482. That range is never dialled.
          </p>
          {state.mobile && <p>Authorised: {state.mobile.label}, {state.mobile.display}.</p>}
          <div className="h-split">
            <label className="h-field">
              <span>Whose mobile</span>
              <input value={mobileLabel} onChange={(event) => setMobileLabel(event.target.value)} />
            </label>
            <label className="h-field">
              <span>Number</span>
              <input value={mobileNumber} onChange={(event) => setMobileNumber(event.target.value)} placeholder="07700 900482" />
            </label>
          </div>
          <button className="h-button" disabled={busy} type="submit">Authorise this mobile</button>
          {savedNote && reasons.length === 0 && <p className="h-saved" role="status">{savedNote}</p>}
          <Reasons reasons={reasons} />
        </form>
      ) : (
        <form className="h-card h-form" onSubmit={savePlatform}>
          <h2>{slot === "crm" ? "CRM" : slot === "medical" ? "Medical platform" : "Hosted telephony"}</h2>
          {slot === "medical" && state.business.sector !== "clinical" && (
            <p className="h-seal">This business has no patient record, so appointment details stay off the line. You can still read the platforms.</p>
          )}
          <div className="h-platforms">
            {platforms.map((platform) => (
              <label key={platform.id} className={platformId === platform.id ? "h-platform is-on" : "h-platform"}>
                <input
                  type="radio"
                  name="platform"
                  checked={platformId === platform.id}
                  onChange={() => {
                    setPlatformId(platform.id);
                    const saved = state.connectors[slot];
                    setContractsConfirmed(Boolean(saved?.platformId === platform.id && saved.contractsConfirmed));
                  }}
                />
                <span>
                  <strong>{platform.name}</strong>
                  <span className="h-meta">{platform.region}. {platform.moves}</span>
                  {platform.bridgeFit && <span className="h-tag">{FIT_LABEL[platform.bridgeFit]}</span>}
                </span>
              </label>
            ))}
          </div>
          {selected && (
            <div className="h-seal">
              <p>{selected.regime}</p>
              {selected.bridgeNote && <p>{selected.bridgeNote}</p>}
              <label className="h-check">
                <input
                  type="checkbox"
                  checked={contractsConfirmed}
                  onChange={(event) => setContractsConfirmed(event.target.checked)}
                />
                <span>
                  {slot === "medical"
                    ? "I confirm the contracts for this medical platform are already in place. That is a data processing agreement, and a business associate agreement where any record is a US patient’s. Comparison Dragon Assistant does not sign those."
                    : slot === "crm"
                      ? "I confirm a data processing agreement already covers this CRM."
                      : "I confirm this business may place and join calls on this platform."}
                </span>
              </label>
            </div>
          )}
          {slot === "telephony" && (
            <label className="h-field">
              <span>Business number callers should see, optional</span>
              <input
                value={presentedNumber}
                onChange={(event) => setPresentedNumber(event.target.value)}
                placeholder="020 7946 0180"
              />
              <small className="h-quiet">Leave this blank to keep the sample line, 020 7946 0180. Calls in this copy still stay on the sample line.</small>
            </label>
          )}
          <button className="h-button" disabled={busy || platformId === ""} type="submit">Save this connection</button>
          {savedNote && reasons.length === 0 && <p className="h-saved" role="status">{savedNote}</p>}
          <Reasons reasons={reasons} />
        </form>
      )}
    </main>
  );
}
