import { assertWrite, json, logSafe, readBody } from "../../../lib/http";
import { buildState, createCall, GateStop } from "../../../lib/store";
import { viewer } from "../../../lib/viewer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = assertWrite(request);
  if (blocked) return blocked;
  const who = await viewer(request);
  if (who instanceof Response) return who;
  const body = await readBody(request);
  if (body instanceof Response) return body;
  try {
    const callId = await createCall(who, body);
    return json({ state: await buildState(who), callId });
  } catch (error) {
    if (error instanceof GateStop) return json({ error: error.reasons[0], reasons: error.reasons }, 409);
    logSafe(error);
    return json({ error: "Comparison Dragon Assistant could not open the call." }, 500);
  }
}
