import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FileDown,
  FilePlus2,
  Loader2,
  MessageCircle,
} from 'lucide-react';
import { WHATSAPP_CHANNEL_URL } from '../config';
import { SubmissionRecord } from '../types';
import { downloadReceiptPdf } from '../utils/pdf';
import { PdfReceiptTemplate } from './PdfReceiptTemplate';

interface SuccessViewProps {
  record: SubmissionRecord;
  onNewForm: () => void;
}

export const SuccessView: React.FC<SuccessViewProps> = ({ record, onNewForm }) => {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfDone, setPdfDone] = useState(false);

  const copyReference = async () => {
    try {
      await navigator.clipboard.writeText(record.referenceNumber);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = record.referenceNumber;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedRef(true);
    window.setTimeout(() => setCopiedRef(false), 2000);
  };

  const handleDownloadPdf = async () => {
    if (isGeneratingPdf || !receiptRef.current) return;
    setPdfError(null);
    setPdfDone(false);
    setIsGeneratingPdf(true);

    try {
      await downloadReceiptPdf(receiptRef.current, record.referenceNumber);
      setPdfDone(true);
      window.setTimeout(() => setPdfDone(false), 2800);
    } catch {
      setPdfError('تعذر تنزيل ملف PDF مباشرة، يمكنك استخدام خيار الطباعة أو المحاولة مجدداً.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const summaryRows: Array<{ label: string; value: string; ltr?: boolean }> = [
    { label: 'اسم المعاق الرباعي', value: record.disabledFullName },
    { label: 'اسم المعين الرباعي', value: record.caregiverFullName },
    { label: 'رقم الهاتف الأول', value: record.primaryPhone, ltr: true },
    {
      label: 'رقم الهاتف الثاني',
      value: record.secondaryPhone ? record.secondaryPhone : 'غير متوفر',
      ltr: Boolean(record.secondaryPhone),
    },
    { label: 'عنوان السكن الحالي', value: record.address },
    { label: 'المعرف / رقم الهوية الوطنية', value: record.identifier, ltr: true },
    { label: 'نسبة العجز', value: `${record.disabilityPercentage}%`, ltr: true },
  ];

  return (
    <div aria-live="polite" className="p-6 sm:p-9">
      {/* Animated Green Checkmark */}
      <div className="flex flex-col items-center text-center">
        <div className="animate-check-pop mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 ring-8 ring-emerald-50/70">
          <svg viewBox="0 0 52 52" className="h-14 w-14" aria-hidden="true">
            <circle
              cx="26"
              cy="26"
              r="24"
              fill="none"
              stroke="#16A34A"
              strokeWidth="3"
              className="animate-check-circle"
            />
            <path
              fill="none"
              stroke="#16A34A"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 27 l7 7 l15 -15"
              className="animate-check-mark"
            />
          </svg>
        </div>

        <h2 className="max-w-lg text-xl font-extrabold leading-relaxed text-[#0B2239] sm:text-2xl">
          شكراً لك، تم استلام طلبك بنجاح وتوثيقه في قاعدة البيانات.
        </h2>

        <div className="mt-4 inline-flex items-center gap-2.5 rounded-xl border border-[#D4AF37]/50 bg-[#FDFBF2] px-4 py-2">
          <span className="text-xs font-semibold text-[#7A6121]">رقم المرجع:</span>
          <span
            dir="ltr"
            className="font-mono text-sm font-bold text-[#0B2239] tabular-nums"
          >
            {record.referenceNumber}
          </span>
          <button
            type="button"
            onClick={copyReference}
            aria-label="نسخ رقم المرجع"
            title="نسخ رقم المرجع"
            className="flex h-6 w-6 items-center justify-center rounded-md text-[#7A6121] transition-colors hover:bg-[#D4AF37]/20"
          >
            {copiedRef ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
        <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
          {record.formattedDateTime}
        </div>
      </div>

      {/* Quick Summary */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/70">
        <div className="border-b border-slate-200 bg-slate-100/80 px-4 py-2.5 text-xs font-bold text-[#0B2239]">
          ملخص البيانات المسجلة
        </div>
        <dl className="divide-y divide-slate-200/80">
          {summaryRows.map((row) => (
            <div
              key={row.label}
              className="flex flex-col justify-between gap-0.5 px-4 py-2.5 sm:flex-row sm:items-center sm:gap-4"
            >
              <dt className="text-xs font-medium text-slate-500">{row.label}</dt>
              <dd
                dir={row.ltr ? 'ltr' : 'rtl'}
                className={`text-sm font-bold text-[#0B2239] ${
                  row.ltr ? 'text-right font-mono tabular-nums' : ''
                }`}
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {pdfError && (
        <p role="alert" className="mt-4 text-center text-xs font-semibold text-red-600">
          {pdfError}
        </p>
      )}

      {/* Primary Action Buttons */}
      <div className="mt-6 flex flex-col gap-3">
        {/* Join WhatsApp Channel */}
        <a
          href={WHATSAPP_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#16A34A] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition-all duration-150 hover:bg-[#15803D] active:scale-[0.985] sm:text-base"
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          <span>الانضمام إلى قناة الواتساب</span>
          <ExternalLink className="h-4 w-4 opacity-80" aria-hidden="true" />
        </a>

        {/* Download PDF + Register New Form */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={isGeneratingPdf}
            onClick={handleDownloadPdf}
            className="btn-sheen inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl border-2 border-[#D4AF37] bg-[#0B2239] px-5 py-3 text-sm font-bold text-[#F5E199] shadow-md shadow-[#0B2239]/20 transition-all duration-150 hover:bg-[#123152] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isGeneratingPdf ? (
              <>
                <Loader2 className="h-4.5 w-4.5 animate-spin text-[#D4AF37]" aria-hidden="true" />
                <span>جاري تجهيز ملف PDF...</span>
              </>
            ) : pdfDone ? (
              <>
                <Check className="h-4.5 w-4.5 text-emerald-400" aria-hidden="true" />
                <span>تم تنزيل ملف PDF</span>
              </>
            ) : (
              <>
                <FileDown className="h-4.5 w-4.5 text-[#D4AF37]" aria-hidden="true" />
                <span>تنزيل البيانات بصيغة PDF</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onNewForm}
            className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-[#0B2239] transition-all duration-150 hover:border-[#0B2239] hover:bg-slate-50 active:scale-[0.98]"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            <span>تسجيل استمارة جديدة</span>
          </button>
        </div>

        <p className="mt-1 text-center text-xs text-slate-500">
          اضغط على زر القناة للانضمام ومتابعة آخر التحديثات، واحتفظ بنسخة PDF من إيصال طلبك.
        </p>
      </div>

      {/* Hidden off-screen A4 Arabic RTL receipt rendered strictly for crisp PDF export */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: '-9999px',
          pointerEvents: 'none',
          zIndex: -1,
        }}
      >
        <PdfReceiptTemplate ref={receiptRef} record={record} />
      </div>
    </div>
  );
};
