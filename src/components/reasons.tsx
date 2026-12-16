export function Reasons({ reasons, tone = "stop" }: { reasons: string[]; tone?: "stop" | "wait" }) {
  if (reasons.length === 0) return null;
  return (
    <ul className={tone === "wait" ? "h-pending" : "h-reasons"}>
      {reasons.map((reason) => (
        <li key={reason}>{reason}</li>
      ))}
    </ul>
  );
}
