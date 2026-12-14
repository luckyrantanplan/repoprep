import type { Locale } from './types';
import { FRENCH_TRANSLATIONS } from './translations';

export function translate(text: string, locale: Locale): string {
  return locale === 'fr' ? (FRENCH_TRANSLATIONS[text] ?? text) : text;
}
