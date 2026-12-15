import { getAngleLabel } from "../utils/angleUtils";

export default function AngleBadge({ angle, size = "sm" }) {
  const label = getAngleLabel(angle);
  const sizeClass =
    size === "sm" ? "text-[10px] px-2 py-0.5" : "text-[11px] px-2.5 py-1";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-border bg-surface-2 text-text-muted font-semibold whitespace-nowrap ${sizeClass}`}
    >
      {label.en}
    </span>
  );
}
