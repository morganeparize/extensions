import { execFileSync } from "node:child_process";

function systemLocale() {
  try {
    return execFileSync("/usr/bin/defaults", ["read", "-g", "AppleLocale"], { encoding: "utf8" }).trim();
  } catch {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  }
}

export function storefrontCountry(override?: string, locale?: string) {
  const country = override?.trim().toLowerCase();
  if (country && /^[a-z]{2}$/.test(country)) return country;
  try {
    const region = new Intl.Locale((locale ?? systemLocale()).split("@")[0].replaceAll("_", "-")).region;
    if (region?.length === 2) return region.toLowerCase();
  } catch {
    // Older locale identifiers may not be valid language tags.
  }
  return "us";
}
