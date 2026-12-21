import { healthState } from './health';

export function confidenceLabel(value: string, locale: string) {
  if (locale !== 'hi') return value;
  const labels: Record<string, string> = { low: 'कम', medium: 'मध्यम', high: 'अधिक' };
  return labels[value.toLowerCase()] ?? value;
}

export function conditionLabel(disease: string, confidence: string | null, locale: string) {
  const state = healthState(disease);
  if (state === 'healthy' && confidence?.toLowerCase() === 'low') {
    return locale === 'hi' ? 'फिर से जाँचें' : 'Check again';
  }
  if (locale === 'hi' && state === 'healthy') return 'स्वस्थ';
  if (locale === 'hi' && state === 'unrecognized') return 'पहचान नहीं हो सकी';
  return disease;
}
