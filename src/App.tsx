import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Home,
  IdCard,
  Loader2,
  Percent,
  Phone,
  RotateCcw,
  User,
  UserCheck,
} from 'lucide-react';
import { IraqEmblem } from './components/IraqEmblem';
import { SuccessView } from './components/SuccessView';
import { MP_PHOTO_SRC, SCRIPT_URL, WHATSAPP_CHANNEL_URL } from './config';
import {
  FormErrors,
  FormFieldKey,
  MasterFormData,
  SubmissionRecord,
} from './types';
import {
  cleanSpaces,
  formatBaghdadDateTime,
  generateReferenceNumber,
  normalizeIraqiPhone,
  sanitizePercentageInput,
  sanitizePhoneInput,
  toEnglishDigits,
  validateForm,
} from './utils/arabic';

const EMPTY_FORM: MasterFormData = {
  disabledFullName: '',
  caregiverFullName: '',
  primaryPhone: '',
  secondaryPhone: '',
  address: '',
  identifier: '',
  disabilityPercentage: '',
};

const REQUIRED_FIELDS: FormFieldKey[] = [
  'disabledFullName',
  'caregiverFullName',
  'primaryPhone',
  'address',
  'identifier',
  'disabilityPercentage',
];

const FIELD_ORDER: FormFieldKey[] = [
  'disabledFullName',
  'caregiverFullName',
  'primaryPhone',
  'secondaryPhone',
  'identifier',
  'disabilityPercentage',
  'address',
];

const PERCENT_PRESETS = ['25', '50', '75', '100'];

export default function App() {
  const [formData, setFormData] = useState<MasterFormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Partial<Record<FormFieldKey, boolean>>>({});
  const [draftRefNumber, setDraftRefNumber] = useState<string>(() => generateReferenceNumber());

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<SubmissionRecord | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);

  const submissionLockRef = useRef(false);

  const completion = useMemo(() => {
    const filled = REQUIRED_FIELDS.filter((key) => formData[key].trim().length > 0).length;
    return {
      filled,
      total: REQUIRED_FIELDS.length,
      percent: Math.round((filled / REQUIRED_FIELDS.length) * 100),
    };
  }, [formData]);

  const validateSingleField = useCallback((nextData: MasterFormData, field: FormFieldKey) => {
    const nextErrors = validateForm(nextData);
    setErrors((prev) => ({ ...prev, [field]: nextErrors[field] }));
  }, []);

  const updateField = (field: FormFieldKey, rawValue: string) => {
    let processed = rawValue;
    if (field === 'primaryPhone' || field === 'secondaryPhone') {
      processed = sanitizePhoneInput(rawValue);
    } else if (field === 'disabilityPercentage') {
      processed = sanitizePercentageInput(rawValue);
    } else if (field === 'identifier') {
      processed = toEnglishDigits(rawValue);
    }

    const nextData: MasterFormData = { ...formData, [field]: processed };
    setFormData(nextData);
    setSubmitError(null);
    if (touched[field]) validateSingleField(nextData, field);
  };

  const handleBlur = (field: FormFieldKey) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    validateSingleField(formData, field);
  };

  const copyReference = async () => {
    const refToCopy = submittedRecord ? submittedRecord.referenceNumber : draftRefNumber;
    try {
      await navigator.clipboard.writeText(refToCopy);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = refToCopy;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedRef(true);
    window.setTimeout(() => setCopiedRef(false), 1800);
  };

  const resetForm = useCallback(() => {
    setFormData(EMPTY_FORM);
    setErrors({});
    setTouched({});
    setSubmitError(null);
    setSubmittedRecord(null);
    setDraftRefNumber(generateReferenceNumber());
    submissionLockRef.current = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const hasDraft = Object.values(formData).some((val) => val.trim().length > 0);
    if (!hasDraft || submittedRecord) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [formData, submittedRecord]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submissionLockRef.current || isSubmitting) return;

    setSubmitError(null);
    const allTouched: Partial<Record<FormFieldKey, boolean>> = {};
    for (const key of FIELD_ORDER) allTouched[key] = true;
    setTouched(allTouched);

    const validationErrors = validateForm(formData);
    setErrors(validationErrors);

    const firstInvalidField = FIELD_ORDER.find((key) => Boolean(validationErrors[key]));
    if (firstInvalidField) {
      const el = document.getElementById(`field-${firstInvalidField}`);
      if (el) {
        el.focus();
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    const normalizedPrimary = normalizeIraqiPhone(formData.primaryPhone);
    const normalizedSecondary = formData.secondaryPhone.trim()
      ? normalizeIraqiPhone(formData.secondaryPhone)
      : '';
    const cleanedPct = String(Number(toEnglishDigits(formData.disabilityPercentage)));
    const submittedAtDate = new Date();

    const payload: SubmissionRecord = {
      referenceNumber: draftRefNumber,
      submittedAt: submittedAtDate.toISOString(),
      formattedDateTime: formatBaghdadDateTime(submittedAtDate),
      sheetSyncMode: 'cors',
      disabledFullName: cleanSpaces(formData.disabledFullName),
      caregiverFullName: cleanSpaces(formData.caregiverFullName),
      primaryPhone: normalizedPrimary,
      secondaryPhone: normalizedSecondary,
      address: cleanSpaces(formData.address),
      identifier: cleanSpaces(formData.identifier),
      disabilityPercentage: cleanedPct,
    };

    submissionLockRef.current = true;
    setIsSubmitting(true);

    try {
      if (SCRIPT_URL && /^https:\/\/script\.google(usercontent)?\.com\//i.test(SCRIPT_URL)) {
        const response = await fetch(SCRIPT_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          redirect: 'follow',
          body: JSON.stringify(payload),
        });
        if (!response.ok) throw new Error('HTTP_ERROR');

        const text = await response.text();
        let parsed: { ok?: boolean } | null = null;
        try {
          parsed = JSON.parse(text);
        } catch {
          if (text.includes('<!DOCTYPE html') || text.includes('accounts.google.com')) {
            throw new Error('PERMISSION_ERROR');
          }
        }
        if (parsed && parsed.ok === false) throw new Error('REJECTED');
      }

      setSubmittedRecord(payload);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setSubmitError('تعذر إرسال الطلب حالياً. يرجى التأكد من اتصال الإنترنت والمحاولة مرة أخرى.');
      submissionLockRef.current = false;
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-3 py-5 sm:px-6 sm:py-8">
      {/* Main Animated Official Portal Card */}
      <div className="animate-enter w-full max-w-[820px] overflow-hidden rounded-3xl border border-[#D4AF37]/30 bg-white shadow-[0_32px_85px_-28px_rgba(7,29,52,0.28)]">
        {/* Royal Navy Official Header with Circular Rotating-Ring MP Logo */}
        <header className="relative overflow-hidden bg-gradient-to-l from-[#06182C] via-[#0B2440] to-[#081D34] px-5 pt-6 pb-6 text-white sm:px-8 sm:pt-7 sm:pb-7">
          {/* Subtle architectural geometric corner pattern */}
          <svg
            aria-hidden="true"
            viewBox="0 0 120 140"
            className="pointer-events-none absolute top-0 left-0 h-full w-28 opacity-[0.14]"
            fill="none"
            stroke="#D4AF37"
            strokeWidth="1"
          >
            <rect x="10" y="10" width="46" height="46" transform="rotate(45 33 33)" />
            <rect x="21" y="21" width="24" height="24" transform="rotate(45 33 33)" />
            <rect x="10" y="72" width="46" height="46" transform="rotate(45 33 95)" />
            <line x1="12" y1="0" x2="12" y2="140" />
          </svg>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_70%_at_85%_20%,rgba(212,175,55,0.16),transparent_65%)]"
          />

          <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
            {/* Logo + Official Brand & Title */}
            <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-right">
              {/* Circular Deputy Logo with Slowly Rotating Gold Crest Ring */}
              <div className="animate-enter-logo group relative h-[92px] w-[92px] shrink-0 p-[7px] transition-transform duration-300 hover:scale-105 sm:h-[98px] sm:w-[98px]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 120 120"
                  className="animate-spin-slow pointer-events-none absolute inset-0 h-full w-full"
                >
                  <circle
                    cx="60"
                    cy="60"
                    r="57"
                    fill="none"
                    stroke="#D4AF37"
                    strokeWidth="1.4"
                    strokeDasharray="6 5"
                    opacity="0.85"
                  />
                  <circle cx="60" cy="3" r="2.2" fill="#F6E39A" />
                  <circle cx="60" cy="117" r="2.2" fill="#F6E39A" />
                  <circle cx="3" cy="60" r="1.8" fill="#F6E39A" />
                  <circle cx="117" cy="60" r="1.8" fill="#F6E39A" />
                </svg>

                <div className="relative h-full w-full overflow-hidden rounded-full border-2 border-[#EBD17C] bg-[#132E4D] shadow-[0_8px_22px_rgba(0,0,0,0.45)]">
                  {!logoFailed ? (
                    <img
                      src={MP_PHOTO_SRC}
                      alt="شعار مكتب النائب علا الناشي"
                      referrerPolicy="no-referrer"
                      onError={() => setLogoFailed(true)}
                      className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[#D4AF37]">
                      <User className="h-9 w-9" aria-hidden="true" />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-center gap-2 sm:justify-start">
                  <IraqEmblem className="h-7 w-6 shrink-0" />
                  <span className="text-xs font-semibold text-[#E8CD74] sm:text-sm">
                    جمهورية العراق · مكتب النائب علا الناشي
                  </span>
                </div>
                <h1 className="mt-1.5 text-xl font-extrabold leading-snug text-white sm:text-[26px]">
                  استمارة إصدار بطاقة الماستر كارد
                </h1>
                <p className="mt-0.5 text-xs font-medium text-[#CBD5E1] sm:text-[13px]">
                  للأشخاص ذوي الإعاقة والاحتياجات الخاصة
                </p>
              </div>
            </div>

            {/* Interactive Utility Buttons */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={copyReference}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D4AF37]/45 bg-white/8 px-3 py-1.5 text-xs font-semibold text-[#F6E39C] transition-all duration-150 hover:bg-[#D4AF37]/20 active:scale-[0.97] whitespace-nowrap shrink-0"
                title="نسخ رقم المرجع"
              >
                {copiedRef ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span dir="ltr" className="font-mono tabular-nums">
                      {submittedRecord ? submittedRecord.referenceNumber : draftRefNumber}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={resetForm}
                disabled={isSubmitting}
                aria-label="تفريغ الحقول"
                title="تفريغ الحقول"
                className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-white/20 bg-white/8 px-2.5 text-xs font-semibold text-white transition-all duration-150 hover:border-[#D4AF37]/60 hover:bg-white/15 active:scale-[0.97] disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Gold Bottom Hairline Rule */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-l from-[#9D781E] via-[#F4DE88] to-[#9D781E]"
          />
        </header>

        {/* Direct Form OR Animated Thank-You Card */}
        <main className="bg-white">
          {submittedRecord ? (
            <SuccessView record={submittedRecord} onNewForm={resetForm} />
          ) : (
            <form noValidate onSubmit={handleSubmit} className="p-5 sm:p-8">
              {/* Staggered Grid of All 7 Fields */}
              <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
                {/* 1. اسم المعاق الرباعي */}
                <div
                  className="animate-enter"
                  style={{ animationDelay: '0.12s' }}
                >
                  <label
                    htmlFor="field-disabledFullName"
                    className="mb-1.5 block text-[13px] font-bold text-[#0B2239]"
                  >
                    اسم المعاق الرباعي <span className="text-[#C59B27]">*</span>
                  </label>
                  <div className="relative">
                    <User
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="field-disabledFullName"
                      type="text"
                      required
                      autoComplete="name"
                      disabled={isSubmitting}
                      aria-invalid={Boolean(errors.disabledFullName)}
                      value={formData.disabledFullName}
                      onChange={(e) => updateField('disabledFullName', e.target.value)}
                      onBlur={() => handleBlur('disabledFullName')}
                      placeholder="اكتب الاسم الرباعي الكامل للمعاق..."
                      className={`min-h-[48px] w-full rounded-xl border bg-[#FAFBFD] py-2.5 pr-11 pl-3.5 text-[15px] text-slate-900 placeholder-slate-400 transition-all duration-150 focus:bg-white focus:outline-none focus-visible:ring-3 disabled:opacity-60 ${
                        errors.disabledFullName
                          ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/15'
                          : 'border-slate-300 hover:border-slate-400 focus-visible:border-[#0B2239] focus-visible:ring-[#D4AF37]/25'
                      }`}
                    />
                  </div>
                  {errors.disabledFullName && (
                    <p className="mt-1 text-xs font-semibold text-red-600">
                      {errors.disabledFullName}
                    </p>
                  )}
                </div>

                {/* 2. اسم المعين الرباعي */}
                <div
                  className="animate-enter"
                  style={{ animationDelay: '0.18s' }}
                >
                  <label
                    htmlFor="field-caregiverFullName"
                    className="mb-1.5 block text-[13px] font-bold text-[#0B2239]"
                  >
                    اسم المعين الرباعي <span className="text-[#C59B27]">*</span>
                  </label>
                  <div className="relative">
                    <UserCheck
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="field-caregiverFullName"
                      type="text"
                      required
                      disabled={isSubmitting}
                      aria-invalid={Boolean(errors.caregiverFullName)}
                      value={formData.caregiverFullName}
                      onChange={(e) => updateField('caregiverFullName', e.target.value)}
                      onBlur={() => handleBlur('caregiverFullName')}
                      placeholder="اكتب الاسم الرباعي الكامل للمعين..."
                      className={`min-h-[48px] w-full rounded-xl border bg-[#FAFBFD] py-2.5 pr-11 pl-3.5 text-[15px] text-slate-900 placeholder-slate-400 transition-all duration-150 focus:bg-white focus:outline-none focus-visible:ring-3 disabled:opacity-60 ${
                        errors.caregiverFullName
                          ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/15'
                          : 'border-slate-300 hover:border-slate-400 focus-visible:border-[#0B2239] focus-visible:ring-[#D4AF37]/25'
                      }`}
                    />
                  </div>
                  {errors.caregiverFullName && (
                    <p className="mt-1 text-xs font-semibold text-red-600">
                      {errors.caregiverFullName}
                    </p>
                  )}
                </div>

                {/* 3. رقم الهاتف الأول */}
                <div
                  className="animate-enter"
                  style={{ animationDelay: '0.24s' }}
                >
                  <label
                    htmlFor="field-primaryPhone"
                    className="mb-1.5 block text-[13px] font-bold text-[#0B2239]"
                  >
                    رقم الهاتف الأول (رئيسي) <span className="text-[#C59B27]">*</span>
                  </label>
                  <div className="relative">
                    <Phone
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="field-primaryPhone"
                      type="tel"
                      inputMode="tel"
                      dir="ltr"
                      required
                      autoComplete="tel"
                      disabled={isSubmitting}
                      aria-invalid={Boolean(errors.primaryPhone)}
                      value={formData.primaryPhone}
                      onChange={(e) => updateField('primaryPhone', e.target.value)}
                      onBlur={() => handleBlur('primaryPhone')}
                      placeholder="07XXXXXXXXX"
                      className={`min-h-[48px] w-full rounded-xl border bg-[#FAFBFD] py-2.5 pr-11 pl-3.5 text-right font-mono text-[15px] text-slate-900 placeholder-slate-400 tabular-nums transition-all duration-150 focus:bg-white focus:outline-none focus-visible:ring-3 disabled:opacity-60 ${
                        errors.primaryPhone
                          ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/15'
                          : 'border-slate-300 hover:border-slate-400 focus-visible:border-[#0B2239] focus-visible:ring-[#D4AF37]/25'
                      }`}
                    />
                  </div>
                  {errors.primaryPhone && (
                    <p className="mt-1 text-xs font-semibold text-red-600">{errors.primaryPhone}</p>
                  )}
                </div>

                {/* 4. رقم الهاتف الثاني (اختياري) */}
                <div
                  className="animate-enter"
                  style={{ animationDelay: '0.30s' }}
                >
                  <label
                    htmlFor="field-secondaryPhone"
                    className="mb-1.5 block text-[13px] font-bold text-[#0B2239]"
                  >
                    رقم الهاتف الثاني{' '}
                    <span className="text-xs font-medium text-slate-500">(اختياري / غير مهم)</span>
                  </label>
                  <div className="relative">
                    <Phone
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="field-secondaryPhone"
                      type="tel"
                      inputMode="tel"
                      dir="ltr"
                      disabled={isSubmitting}
                      aria-invalid={Boolean(errors.secondaryPhone)}
                      value={formData.secondaryPhone}
                      onChange={(e) => updateField('secondaryPhone', e.target.value)}
                      onBlur={() => handleBlur('secondaryPhone')}
                      placeholder="رقم بديل (إن وجد)..."
                      className={`min-h-[48px] w-full rounded-xl border bg-[#FAFBFD] py-2.5 pr-11 pl-3.5 text-right font-mono text-[15px] text-slate-900 placeholder-slate-400 tabular-nums transition-all duration-150 focus:bg-white focus:outline-none focus-visible:ring-3 disabled:opacity-60 ${
                        errors.secondaryPhone
                          ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/15'
                          : 'border-slate-300 hover:border-slate-400 focus-visible:border-[#0B2239] focus-visible:ring-[#D4AF37]/25'
                      }`}
                    />
                  </div>
                  {errors.secondaryPhone && (
                    <p className="mt-1 text-xs font-semibold text-red-600">
                      {errors.secondaryPhone}
                    </p>
                  )}
                </div>

                {/* 5. المعرف / رقم الهوية الوطنية */}
                <div
                  className="animate-enter"
                  style={{ animationDelay: '0.36s' }}
                >
                  <label
                    htmlFor="field-identifier"
                    className="mb-1.5 block text-[13px] font-bold text-[#0B2239]"
                  >
                    المعرف / رقم الهوية الوطنية <span className="text-[#C59B27]">*</span>
                  </label>
                  <div className="relative">
                    <IdCard
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="field-identifier"
                      type="text"
                      required
                      disabled={isSubmitting}
                      aria-invalid={Boolean(errors.identifier)}
                      value={formData.identifier}
                      onChange={(e) => updateField('identifier', e.target.value)}
                      onBlur={() => handleBlur('identifier')}
                      placeholder="أدخل رقم المعرف أو البطاقة الوطنية..."
                      className={`min-h-[48px] w-full rounded-xl border bg-[#FAFBFD] py-2.5 pr-11 pl-3.5 text-[15px] text-slate-900 placeholder-slate-400 tabular-nums transition-all duration-150 focus:bg-white focus:outline-none focus-visible:ring-3 disabled:opacity-60 ${
                        errors.identifier
                          ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/15'
                          : 'border-slate-300 hover:border-slate-400 focus-visible:border-[#0B2239] focus-visible:ring-[#D4AF37]/25'
                      }`}
                    />
                  </div>
                  {errors.identifier && (
                    <p className="mt-1 text-xs font-semibold text-red-600">{errors.identifier}</p>
                  )}
                </div>

                {/* 6. نسبة العجز (%) + Interactive Preset Buttons */}
                <div
                  className="animate-enter"
                  style={{ animationDelay: '0.42s' }}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="field-disabilityPercentage"
                      className="text-[13px] font-bold text-[#0B2239]"
                    >
                      نسبة العجز (%) <span className="text-[#C59B27]">*</span>
                    </label>
                    <div className="flex items-center gap-1" role="group" aria-label="اختيار سريع لنسبة العجز">
                      {PERCENT_PRESETS.map((preset) => {
                        const isActive = formData.disabilityPercentage.trim() === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => {
                              updateField('disabilityPercentage', preset);
                              setTouched((prev) => ({ ...prev, disabilityPercentage: true }));
                              setErrors((prev) => ({ ...prev, disabilityPercentage: undefined }));
                            }}
                            className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums transition-all duration-150 active:scale-95 ${
                              isActive
                                ? 'bg-[#0B2239] text-[#F2D97F]'
                                : 'bg-slate-100 text-slate-600 hover:bg-[#D4AF37]/20 hover:text-[#0B2239]'
                            }`}
                          >
                            {preset}%
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="relative">
                    <Percent
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="field-disabilityPercentage"
                      type="text"
                      inputMode="decimal"
                      required
                      disabled={isSubmitting}
                      aria-invalid={Boolean(errors.disabilityPercentage)}
                      value={formData.disabilityPercentage}
                      onChange={(e) => updateField('disabilityPercentage', e.target.value)}
                      onBlur={() => handleBlur('disabilityPercentage')}
                      placeholder="مثال: 75"
                      className={`min-h-[48px] w-full rounded-xl border bg-[#FAFBFD] py-2.5 pr-11 pl-11 text-[15px] text-slate-900 placeholder-slate-400 tabular-nums transition-all duration-150 focus:bg-white focus:outline-none focus-visible:ring-3 disabled:opacity-60 ${
                        errors.disabilityPercentage
                          ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/15'
                          : 'border-slate-300 hover:border-slate-400 focus-visible:border-[#0B2239] focus-visible:ring-[#D4AF37]/25'
                      }`}
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm font-bold text-[#0B2239]"
                    >
                      %
                    </span>
                  </div>
                  {errors.disabilityPercentage && (
                    <p className="mt-1 text-xs font-semibold text-red-600">
                      {errors.disabilityPercentage}
                    </p>
                  )}
                </div>

                {/* 7. عنوان السكن الحالي (Full Width) */}
                <div
                  className="animate-enter sm:col-span-2"
                  style={{ animationDelay: '0.48s' }}
                >
                  <label
                    htmlFor="field-address"
                    className="mb-1.5 block text-[13px] font-bold text-[#0B2239]"
                  >
                    عنوان السكن الحالي <span className="text-[#C59B27]">*</span>
                  </label>
                  <div className="relative">
                    <Home
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="field-address"
                      type="text"
                      required
                      autoComplete="street-address"
                      disabled={isSubmitting}
                      aria-invalid={Boolean(errors.address)}
                      value={formData.address}
                      onChange={(e) => updateField('address', e.target.value)}
                      onBlur={() => handleBlur('address')}
                      placeholder="المحافظة - القضاء - الحي / المنطقة أو أقرب نقطة دالة..."
                      className={`min-h-[48px] w-full rounded-xl border bg-[#FAFBFD] py-2.5 pr-11 pl-3.5 text-[15px] text-slate-900 placeholder-slate-400 transition-all duration-150 focus:bg-white focus:outline-none focus-visible:ring-3 disabled:opacity-60 ${
                        errors.address
                          ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/15'
                          : 'border-slate-300 hover:border-slate-400 focus-visible:border-[#0B2239] focus-visible:ring-[#D4AF37]/25'
                      }`}
                    />
                  </div>
                  {errors.address && (
                    <p className="mt-1 text-xs font-semibold text-red-600">{errors.address}</p>
                  )}
                </div>
              </div>

              {/* Error Alert */}
              {submitError && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-red-600" aria-hidden="true" />
                  <p>{submitError}</p>
                </div>
              )}

              {/* Live Progress Bar & Interactive Submit Row */}
              <div
                className="animate-enter mt-6 border-t border-slate-200/80 pt-5"
                style={{ animationDelay: '0.54s' }}
              >
                <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
                  <span>تتحول الأرقام العربية والفارسية تلقائياً إلى إنجليزية</span>
                  <span dir="ltr" className="font-mono font-bold text-[#0B2239] tabular-nums">
                    {completion.filled} / {completion.total}
                  </span>
                </div>
                <div className="mb-5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full origin-right rounded-full bg-gradient-to-l from-[#0B2239] to-[#D4AF37] transition-transform duration-300"
                    style={{
                      width: '100%',
                      transform: `scaleX(${completion.percent / 100})`,
                    }}
                  />
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-sheen inline-flex min-h-[54px] flex-1 items-center justify-center gap-2.5 rounded-xl border-2 border-[#D4AF37] bg-gradient-to-l from-[#071D34] to-[#103258] px-6 py-3.5 text-base font-extrabold text-[#F6E39C] shadow-[0_14px_30px_-14px_rgba(7,29,52,0.65)] transition-transform duration-150 hover:scale-[1.01] active:scale-[0.985] focus:outline-none focus-visible:ring-3 focus-visible:ring-[#D4AF37]/40 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin text-[#D4AF37]" aria-hidden="true" />
                        <span>جاري إرسال الاستمارة...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-5 w-5 text-[#D4AF37]" aria-hidden="true" />
                        <span>إرسال الاستمارة وتأكيد التقديم</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={resetForm}
                    className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-[#0B2239] transition-all duration-150 hover:border-[#0B2239] hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50 sm:w-auto whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>تفريغ</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </main>
      </div>

      <footer
        className="animate-enter mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs text-slate-500"
        style={{ animationDelay: '0.6s' }}
      >
        <span>جمهورية العراق · مكتب النائب علا الناشي © {new Date().getFullYear()}</span>
        <span aria-hidden="true">·</span>
        <a
          href={WHATSAPP_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[#15803D] underline-offset-4 transition-colors hover:underline"
        >
          الانضمام إلى قناة الواتساب
        </a>
      </footer>
    </div>
  );
}
