import Link from "next/link";

export default function NotFound() {
  return (
    <main className="h-page">
      <p className="h-kicker">Handline</p>
      <h1 className="h-title">That page is not on the line.</h1>
      <p className="h-lead">
        <Link href="/">Back to today</Link>
      </p>
    </main>
  );
}
