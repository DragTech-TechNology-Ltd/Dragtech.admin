import "server-only";
import { requireIdentity } from "../../cursor/identity.js";
import { json } from "./http";

export type Viewer = {
  sub: string;
  name: string;
  email: string;
  kind: "person" | "key";
  stage: "production" | "preview";
  simulated: boolean;
};

type RawIdentity = {
  verified?: boolean;
  sub?: string;
  name?: string;
  email?: string;
  kind?: string;
  stage?: string;
  simulated?: boolean;
};

export async function viewer(request: Request): Promise<Viewer | Response> {
  const identity = (await requireIdentity(request)) as RawIdentity | Response;
  if (identity instanceof Response) return identity;
  if (!identity.verified || typeof identity.sub !== "string" || identity.sub.length === 0) {
    return json({ error: "Sign-in is required." }, 401);
  }
  const kind = identity.kind === "key" ? "key" : "person";
  const name = typeof identity.name === "string" ? identity.name.trim() : "";
  return {
    sub: identity.sub,
    name: name || (kind === "key" ? "API key" : "there"),
    email: typeof identity.email === "string" ? identity.email : "",
    kind,
    stage: identity.stage === "preview" ? "preview" : "production",
    simulated: identity.simulated === true,
  };
}
