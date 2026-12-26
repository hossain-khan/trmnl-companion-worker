import { raw } from "hono/html";
import { ICONS, WORKS_WITH_TRMNL_BADGE_HTML } from "../../portal/theme.js";

// These SVGs and the badge are fixed, repository-owned markup.
export function Icon({ name }: { name: keyof typeof ICONS }) {
  return raw(ICONS[name]);
}

export function WorksWithTrmnlBadge() {
  return raw(WORKS_WITH_TRMNL_BADGE_HTML);
}
