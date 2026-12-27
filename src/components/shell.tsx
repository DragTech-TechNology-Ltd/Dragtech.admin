"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const LINKS = [
  { href: "/", label: "Today" },
  { href: "/line", label: "The line" },
  { href: "/connections", label: "Connections" },
  { href: "/compliance", label: "Compliance" },
  { href: "/invention", label: "Invention" },
];

export type ShellViewer = {
  name: string;
  detail: string;
  simulated: boolean;
  preview: boolean;
};

export function Shell({ viewer, children }: { viewer: ShellViewer; children: ReactNode }) {
  const path = usePathname();
  return (
    <div className="h-shell">
      <aside className="h-rail">
        <Link href="/" className="h-brand">
          <small>Comparison Dragon</small>
          <strong>Assistant</strong>
        </Link>
        <p className="h-strap">Drax, on your business line and your mobile.</p>
        <nav className="h-nav" aria-label="Comparison Dragon Assistant">
          {LINKS.map((link) => {
            const current = link.href === "/" ? path === "/" : path.startsWith(link.href);
            return (
              <Link key={link.href} href={link.href} aria-current={current ? "page" : undefined}>
                {link.label}
              </Link>
            );
          })}
        </nav>
        <p className="h-rail-foot">
          Signed in as {viewer.name}
          {viewer.detail ? ` · ${viewer.detail}` : ""}. Saved for this sign-in.
        </p>
      </aside>
      <div className="h-main">
        <div className="h-banner">
          <strong>Comparison Dragon.</strong> comparethedragon.com · support@comparethedragon.com.
          <strong> Sample data.</strong> Callers, appointments, and the phone line are fictional until you name a live account.
          {viewer.simulated ? " This local preview is a simulated sign-in, not your account." : ""}
          {viewer.preview ? " Preview records stay separate from the live app." : ""}
        </div>
        {children}
      </div>
    </div>
  );
}
