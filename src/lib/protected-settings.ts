import { GIVING_SETTING_KEYS } from "@/lib/giving-settings";
import { HERO_SETTINGS_KEY } from "@/lib/hero-slides";
import { SITE_CONFIG_KEY_LIST } from "@/lib/site-config";

/** Keys with dedicated validated editors; the raw key/value editor must not bypass them. */
export const MANAGED_SITE_SETTING_KEYS = new Set<string>([
  HERO_SETTINGS_KEY,
  ...GIVING_SETTING_KEYS,
  ...SITE_CONFIG_KEY_LIST,
]);

export function isManagedSiteSetting(key: string) {
  return MANAGED_SITE_SETTING_KEYS.has(key);
}
