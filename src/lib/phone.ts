const E164 = /^\+[1-9]\d{7,14}$/;

export function toE164(input: string, country: string): string | null {
  const raw = input.trim().replace(/[\s()-]/g, "");
  if (raw === "") return null;
  if (E164.test(raw)) return raw;
  if (country === "GB" && /^0\d{9,10}$/.test(raw)) return `+44${raw.slice(1)}`;
  if (country === "IE" && /^0\d{8,10}$/.test(raw)) return `+353${raw.slice(1)}`;
  if (country === "US" && /^[2-9]\d{9}$/.test(raw)) return `+1${raw}`;
  return null;
}

export function formatPhone(e164: string): string {
  if (/^\+4420\d{8}$/.test(e164)) return `+44 20 ${e164.slice(5, 9)} ${e164.slice(9)}`;
  if (/^\+447\d{9}$/.test(e164)) return `+44 ${e164.slice(3, 7)} ${e164.slice(7)}`;
  if (/^\+1\d{10}$/.test(e164)) return `+1 ${e164.slice(2, 5)} ${e164.slice(5, 8)} ${e164.slice(8)}`;
  return e164;
}

/** Ofcom drama ranges. These are never placed as real calls. */
export function isFictionNumber(e164: string): boolean {
  return /^\+447700900\d{3}$/.test(e164) || /^\+442079460\d{3}$/.test(e164);
}

export function cleanText(input: unknown, min: number, max: number): string | null {
  if (typeof input !== "string") return null;
  const text = input.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
  if (text.length < min || text.length > max) return null;
  return text;
}
