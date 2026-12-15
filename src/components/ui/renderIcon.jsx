import { isValidElement } from "react";

/**
 * Safely renders an icon passed either as a JSX element (<Icon />)
 * or as a component reference (e.g. Lucide forwardRef icon `Icon`).
 */
export function renderIcon(icon, size = 16, className = "") {
  if (!icon) return null;
  if (isValidElement(icon)) return icon;
  if (
    typeof icon === "function" ||
    (typeof icon === "object" && "$$typeof" in icon)
  ) {
    const IconComp = icon;
    return <IconComp size={size} className={className} aria-hidden="true" />;
  }
  return icon;
}
