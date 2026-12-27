"use client";

import { useState, type FormEvent } from "react";
import { formatPhone, toE164 } from "../lib/phone";

export function CallMobile() {
  const [country, setCountry] = useState("GB");
  const [number, setNumber] = useState("");
  const [ready, setReady] = useState<string | null>(null);
  const [error, setError] = useState("");

  function prepare(event: FormEvent) {
    event.preventDefault();
    if (number.trim() === "") {
      setReady(null);
      setError("Enter the number you want to call.");
      return;
    }
    const e164 = toE164(number, country);
    if (!e164) {
      setReady(null);
      setError("That is not a phone number. Start with +, or use a local number for the country you chose.");
      return;
    }
    setError("");
    setReady(e164);
  }

  return (
    <section className="h-card">
      <h2>Call from your mobile</h2>
      <p className="h-quiet">
        Open this page on your phone. Enter the number, then tap Call. Your phone places the call from your own mobile number.
      </p>
      <form className="h-form" onSubmit={prepare}>
        <div className="h-split">
          <label className="h-field">
            <span>Country</span>
            <select value={country} onChange={(event) => { setCountry(event.target.value); setReady(null); }}>
              <option value="GB">United Kingdom</option>
              <option value="IE">Ireland</option>
              <option value="US">United States</option>
              <option value="OTHER">Other — start with +</option>
            </select>
          </label>
          <label className="h-field">
            <span>Number to call</span>
            <input
              value={number}
              onChange={(event) => { setNumber(event.target.value); setReady(null); }}
              inputMode="tel"
              autoComplete="tel"
              placeholder="07700 900123"
            />
          </label>
        </div>
        <button className="h-button" type="submit">Prepare the call</button>
        {error && <p className="h-open" role="alert">{error}</p>}
        {ready && (
          <p>
            <a className="h-button h-call" href={`tel:${ready}`}>Call {formatPhone(ready)}</a>
          </p>
        )}
      </form>
    </section>
  );
}
