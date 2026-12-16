import "server-only";

export function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

export function assertWrite(request: Request): Response | null {
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return null;
  if (site === null) {
    const origin = request.headers.get("origin");
    if (origin === null || origin === "null") {
      return json({ error: "This action has to come from Comparison Dragon Assistant." }, 403);
    }
    return null;
  }
  return json({ error: "This action has to come from Comparison Dragon Assistant." }, 403);
}

export async function readBody(request: Request): Promise<Record<string, unknown> | Response> {
  let value: unknown;
  try {
    value = await request.json();
  } catch {
    return json({ error: "The request was empty." }, 400);
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return json({ error: "The request was not understood." }, 400);
  }
  return value as Record<string, unknown>;
}

export function logSafe(error: unknown): void {
  const message = error instanceof Error ? error.message : "error";
  if (/postgres:\/\//i.test(message) || /DATABASE_URL/i.test(message) || /TWILIO/i.test(message)) return;
  console.error(message);
}
