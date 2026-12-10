export interface DetectedLocation {
  countryCode: string;
  countryName: string;
}

const REGION_DISPLAY =
  typeof Intl !== 'undefined' && typeof Intl.DisplayNames !== 'undefined'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null;

function fallbackFromBrowserLocale(): DetectedLocation {
  try {
    const locale = navigator.language || '';
    const parts = locale.split('-');
    const code = parts.length > 1 ? parts[1].toUpperCase() : '';
    if (code && code.length === 2) {
      const name = REGION_DISPLAY?.of(code) || code;
      return { countryCode: code, countryName: name };
    }
  } catch {
    // Ignore locale lookup errors
  }
  return { countryCode: 'UNKNOWN', countryName: 'Unknown' };
}

export async function detectUserCountry(): Promise<DetectedLocation> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 3500);

  try {
    const res = await fetch('https://ipwho.is/', { signal: controller.signal });
    if (res.ok) {
      const data = (await res.json()) as {
        success?: boolean;
        country?: string;
        country_code?: string;
      };
      if (data.success && data.country && data.country_code) {
        return {
          countryCode: data.country_code.toUpperCase(),
          countryName: data.country
        };
      }
    }
  } catch {
    // Fall back to locale if blocked or offline
  } finally {
    window.clearTimeout(timeout);
  }

  return fallbackFromBrowserLocale();
}
