import type { PublicBusinessSettings } from '../types/domain.ts';

export function formatWhatsAppDigits(countryCode: string, localNumber: string): string {
  const cc = countryCode.replace(/\D/g, '');
  const trimmedLocal = localNumber.trim();
  const num = trimmedLocal.replace(/\D/g, '');
  if (!num) return '';

  // Only build an international WhatsApp target when an explicit country prefix is provided
  if (trimmedLocal.startsWith('+') && num.length >= 10) {
    return num;
  }
  if (!cc) {
    return '';
  }
  if (num.startsWith(cc) && num.length > 9) {
    return num;
  }
  return `${cc}${num}`;
}

export function buildWhatsAppOrderUrl(
  settings: Pick<PublicBusinessSettings, 'whatsappCountryCode' | 'whatsappNumber' | 'whatsappEnabled'>,
  message: string,
): string | null {
  if (!settings.whatsappEnabled) return null;
  const digits = formatWhatsAppDigits(settings.whatsappCountryCode, settings.whatsappNumber);
  if (!digits || digits.length < 10) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatPhoneDisplay(countryCode: string, number: string): string {
  const cleanNumber = number.trim();
  const cleanCode = countryCode.trim();
  if (!cleanNumber) return '';
  return cleanCode ? `${cleanCode} ${cleanNumber}` : cleanNumber;
}

export function formatCurrencyAmount(amount: string | number, currency = 'GMD'): string {
  const parsed = typeof amount === 'number' ? amount : Number(amount);
  const safe = Number.isFinite(parsed) ? parsed : 0;
  return `${currency} ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
