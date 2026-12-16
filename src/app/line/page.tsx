import { Suspense } from "react";
import { LineDesk } from "../../components/line-desk";

export default function Page() {
  return (
    <Suspense fallback={<p className="h-page h-quiet">Opening the line…</p>}>
      <LineDesk />
    </Suspense>
  );
}
