import { assertWrite, json, logSafe, readBody } from "../../../../lib/http";
import { actOnCall, buildState, GateStop } from "../../../../lib/store";
import { viewer } from "../../../../lib/viewer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = assertWrite(request);
  if (blocked) return blocked;
  const who = await viewer(request);
  if (who instanceof Response) return who;
  const body = await readBody(request);
  if (body instanceof Response) return body;
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "That call is not on your line." }, 404);
  try {
    await actOnCall(who, id, body);
    return json({ state: await buildState(who) });
  } catch (error) {
    if (error instanceof GateStop) return json({ error: error.reasons[0], reasons: error.reasons }, 409);
    logSafe(error);
    return json({ error: "Comparison Dragon Assistant could not update the call." }, 500);
  }
}
