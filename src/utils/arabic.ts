import { FormErrors, MasterFormData, SubmissionRecord } from '../types';

const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

/**
 * Converts Arabic-Indic (٠-٩) and Persian/Eastern Arabic (۰-۹) digits
 * into standard English ASCII digits (0-9). Also normalizes Arabic decimal separator.
 */
export function toEnglishDigits(input: string): string {
  if (!input) return '';
  let result = input;

  for (let i = 0; i < 10; i++) {
    result = result.replaceAll(ARABIC_INDIC_DIGITS[i], String(i));
    result = result.replaceAll(PERSIAN_DIGITS[i], String(i));
  }

  return result.replaceAll('٫', '.').replaceAll('،', ',');
}

/**
 * Keeps only normalized English digits and an optional leading plus sign while typing.
 */
export function sanitizePhoneInput(raw: string): string {
  const english = toEnglishDigits(raw);
  const trimmed = english.replace(/[^\d+]/g, '');
  if (trimmed.startsWith('+')) {
    return '+' + trimmed.slice(1).replace(/\+/g, '').slice(0, 14);
  }
  return trimmed.replace(/\+/g, '').slice(0, 15);
}

/**
 * Normalizes Iraqi phone inputs (+9647..., 009647..., 9647..., 7...) into 07XXXXXXXXX.
 */
export function normalizeIraqiPhone(raw: string): string {
  let digits = toEnglishDigits(raw).replace(/\D/g, '');
  if (!digits) return '';

  if (digits.startsWith('00964')) {
    digits = digits.slice(5);
  } else if (digits.startsWith('964')) {
    digits = digits.slice(3);
  }

  if (digits.length === 10 && digits.startsWith('7')) {
    digits = '0' + digits;
  }

  return digits;
}

/**
 * Validates standard Iraqi mobile numbers (11 digits: 07[3-9]XXXXXXXX).
 */
export function isValidIraqiPhone(raw: string): boolean {
  const normalized = normalizeIraqiPhone(raw);
  return /^07[3-9]\d{8}$/.test(normalized);
}

/**
 * Sanitizes disability percentage input while converting Arabic/Persian numerals
 * and allowing integers or up to 2 decimal places between 0 and 100.
 */
export function sanitizePercentageInput(raw: string): string {
  const english = toEnglishDigits(raw).replace(/%/g, '').replace(/\s+/g, '');
  let cleaned = english.replace(/[^\d.]/g, '');

  const firstDot = cleaned.indexOf('.');
  if (firstDot !== -1) {
    cleaned =
      cleaned.slice(0, firstDot + 1) +
      cleaned.slice(firstDot + 1).replace(/\./g, '').slice(0, 2);
  }

  if (cleaned.length > 6) {
    cleaned = cleaned.slice(0, 6);
  }

  return cleaned;
}

export function cleanSpaces(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

export function validateQuadName(value: string, label: string): string | undefined {
  const cleaned = cleanSpaces(value);
  if (!cleaned) {
    return `يرجى إدخال ${label}.`;
  }
  const parts = cleaned.split(' ').filter(Boolean);
  if (parts.length < 4) {
    return `يرجى كتابة ${label} كاملاً (أربع مقاطع على الأقل).`;
  }
  const hasTooShortPart = parts.every((part) => part.length < 2);
  if (hasTooShortPart) {
    return `يرجى التأكد من صحة ${label}.`;
  }
  return undefined;
}

export function validateForm(data: MasterFormData): FormErrors {
  const errors: FormErrors = {};

  const disabledNameErr = validateQuadName(data.disabledFullName, 'اسم المعاق الرباعي');
  if (disabledNameErr) errors.disabledFullName = disabledNameErr;

  const caregiverNameErr = validateQuadName(data.caregiverFullName, 'اسم المعين الرباعي');
  if (caregiverNameErr) errors.caregiverFullName = caregiverNameErr;

  const primaryRaw = toEnglishDigits(data.primaryPhone).trim();
  if (!primaryRaw) {
    errors.primaryPhone = 'يرجى إدخال رقم الهاتف الأول.';
  } else if (!isValidIraqiPhone(primaryRaw)) {
    errors.primaryPhone =
      'صيغة الرقم العراقي غير صحيحة. يرجى إدخال رقم مكون من 11 مرتبة يبدأ بـ 07 (مثال: 07701234567).';
  }

  const secondaryRaw = toEnglishDigits(data.secondaryPhone).trim();
  if (secondaryRaw && !isValidIraqiPhone(secondaryRaw)) {
    errors.secondaryPhone =
      'صيغة رقم الهاتف الآخر غير صحيحة. اتركه فارغاً أو أدخل رقماً عراقياً يبدأ بـ 07.';
  }

  const addressClean = cleanSpaces(data.address);
  if (!addressClean) {
    errors.address = 'يرجى إدخال عنوان السكن.';
  } else if (addressClean.length < 5) {
    errors.address = 'يرجى كتابة عنوان سكن أوضح (المحافظة / القضاء / الحي أو أقرب نقطة دالة).';
  }

  const identifierClean = cleanSpaces(data.identifier);
  if (!identifierClean) {
    errors.identifier = 'يرجى إدخال المعرف / رقم الهوية الوطنية.';
  }

  const pctRaw = toEnglishDigits(data.disabilityPercentage).trim();
  if (!pctRaw) {
    errors.disabilityPercentage = 'يرجى إدخال نسبة العجز.';
  } else {
    const pctNum = Number(pctRaw);
    if (Number.isNaN(pctNum) || pctNum < 0 || pctNum > 100) {
      errors.disabilityPercentage = 'يجب أن تكون نسبة العجز رقماً بين 0 و 100.';
    }
  }

  return errors;
}

export function generateReferenceNumber(): string {
  const now = new Date();
  const y = now.getFullYear().toString();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');

  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const randomValues = new Uint32Array(5);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(randomValues);
    for (let i = 0; i < 5; i++) {
      suffix += alphabet[randomValues[i] % alphabet.length];
    }
  } else {
    for (let i = 0; i < 5; i++) {
      suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }

  return `IQ-${y}${m}${d}-${suffix}`;
}

export function formatBaghdadDateTime(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('ar-IQ', {
      timeZone: 'Asia/Baghdad',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
      .format(date)
      .replace(/[٠-٩۰-۹]/g, (ch) => toEnglishDigits(ch));
  } catch {
    return toEnglishDigits(date.toLocaleString('ar'));
  }
}

export function buildWhatsAppMessage(record: SubmissionRecord): string {
  const lines = [
    '*جمهورية العراق - مكتب النائب علا الناشي*',
    '*استمارة إصدار بطاقة الماستر كارد*',
    '━━━━━━━━━━━━━━━━━━━━',
    `رقم المرجع: ${record.referenceNumber}`,
    `تاريخ الإرسال: ${record.formattedDateTime}`,
    '━━━━━━━━━━━━━━━━━━━━',
    `• اسم المعاق الرباعي: ${record.disabledFullName}`,
    `• اسم المعين الرباعي: ${record.caregiverFullName}`,
    `• رقم الهاتف الأول: ${record.primaryPhone}`,
    `• رقم الهاتف الثاني: ${record.secondaryPhone ? record.secondaryPhone : 'غير متوفر'}`,
    `• عنوان السكن الحالي: ${record.address}`,
    `• المعرف / رقم الهوية الوطنية: ${record.identifier}`,
    `• نسبة العجز: ${record.disabilityPercentage}%`,
    '━━━━━━━━━━━━━━━━━━━━',
    'تم التوثيق بنجاح عبر الاستمارة الإلكترونية الرسمية.',
  ];

  return lines.join('\n');
}

export function buildWhatsAppUrl(record: SubmissionRecord, targetPhone?: string): string {
  const text = encodeURIComponent(buildWhatsAppMessage(record));
  const rawPhone = (targetPhone || '').trim();
  if (!rawPhone) {
    return `https://wa.me/?text=${text}`;
  }

  let digits = toEnglishDigits(rawPhone).replace(/\D/g, '');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('07') && digits.length === 11) {
    digits = '964' + digits.slice(1);
  }

  return digits ? `https://wa.me/${digits}?text=${text}` : `https://wa.me/?text=${text}`;
}
