"use client";

import { useCallback, useEffect, useState } from "react";
import type { AppState } from "../lib/types";

export type SendResult =
  | { ok: true; callId?: string }
  | { ok: false; error: string; reasons: string[] };

export function useHandline() {
  const [state, setState] = useState<AppState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      const response = await fetch("/api/state", { headers: { accept: "application/json" } });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok || !data || typeof data !== "object") {
        setError(response.status === 401 ? "Your sign-in needs a refresh." : "Comparison Dragon Assistant could not open your records.");
        return;
      }
      setState(data as AppState);
      setError(null);
    } catch {
      setError("Comparison Dragon Assistant could not open your records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const send = useCallback(async (url: string, body: unknown): Promise<SendResult> => {
    setBusy(true);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        reasons?: string[];
        state?: AppState;
        callId?: string;
      };
      if (!response.ok || !data.state) {
        const reasons = data.reasons?.length ? data.reasons : [data.error || "That didn't save."];
        return { ok: false, error: reasons[0] ?? "That didn't save.", reasons };
      }
      setState(data.state);
      setError(null);
      return { ok: true, callId: data.callId };
    } catch {
      return { ok: false, error: "Comparison Dragon Assistant could not reach the line.", reasons: ["Comparison Dragon Assistant could not reach the line."] };
    } finally {
      setBusy(false);
    }
  }, []);

  return { state, error, loading, busy, send };
}
