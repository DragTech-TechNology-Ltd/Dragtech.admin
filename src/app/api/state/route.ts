import { json, logSafe } from "../../../lib/http";
import { buildState } from "../../../lib/store";
import { viewer } from "../../../lib/viewer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const who = await viewer(request);
  if (who instanceof Response) return who;
  try {
    return json(await buildState(who));
  } catch (error) {
    logSafe(error);
    return json({ error: "Comparison Dragon Assistant could not open your records." }, 500);
  }
}
