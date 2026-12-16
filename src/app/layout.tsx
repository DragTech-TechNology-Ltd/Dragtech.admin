import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { headers } from "next/headers";
import { getIdentity } from "../../cursor/identity.js";
import { Shell, type ShellViewer } from "../components/shell";
import "./globals.css";

const display = Fraunces({ subsets: ["latin"], variable: "--font-display" });
const sans = Outfit({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Comparison Dragon Assistant",
  description: "Drax, the Comparison Dragon assistant, on your business phone line and your mobile.",
};

export const dynamic = "force-dynamic";

type RawIdentity = {
  verified?: boolean;
  name?: string;
  email?: string;
  kind?: string;
  stage?: string;
  simulated?: boolean;
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const headerList = await headers();
  const identity = (await getIdentity(headerList)) as RawIdentity;
  const signedIn = identity.verified === true;
  const viewer: ShellViewer | null = signedIn
    ? {
        name: identity.name?.trim() || (identity.kind === "key" ? "API key" : "there"),
        detail: identity.kind === "key" ? "API key" : identity.email || "",
        simulated: identity.simulated === true,
        preview: identity.stage === "preview",
      }
    : null;

  return (
    <html lang="en-GB">
      <body className={`${display.variable} ${sans.variable}`}>
        {viewer ? (
          <Shell viewer={viewer}>{children}</Shell>
        ) : (
          <main className="h-signed-out">
            <p className="h-kicker">Comparison Dragon</p>
            <h1 className="h-title">Sign-in is required.</h1>
            <p className="h-lead">
              Comparison Dragon Assistant is for a business. It opens for the person signed in to Grok Build. This page has no signed-in viewer. Support is support@comparethedragon.com.
            </p>
          </main>
        )}
      </body>
    </html>
  );
}
