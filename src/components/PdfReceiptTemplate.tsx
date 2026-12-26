import React from 'react';
import { IraqEmblem } from './IraqEmblem';
import { MP_PHOTO_SRC } from '../config';
import { SubmissionRecord } from '../types';

interface PdfReceiptTemplateProps {
  record: SubmissionRecord;
}

/**
 * قالب رسمي مقاس A4 لإنتاج ملف PDF عربي RTL مرتب ونظيف عبر html2canvas-pro و jsPDF.
 * يستخدم ألوان hex صريحة لضمان دقة التصيير والخطوط العربية بدون أي تشويه.
 */
export const PdfReceiptTemplate = React.forwardRef<HTMLDivElement, PdfReceiptTemplateProps>(
  ({ record }, ref) => {
    const rows: Array<{ label: string; value: string; ltr?: boolean }> = [
      { label: 'اسم المعاق الرباعي', value: record.disabledFullName },
      { label: 'اسم المعين الرباعي', value: record.caregiverFullName },
      { label: 'رقم الهاتف الأول (رئيسي)', value: record.primaryPhone, ltr: true },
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
      <div
        ref={ref}
        dir="rtl"
        style={{
          width: '794px',
          minHeight: '1123px',
          backgroundColor: '#FFFFFF',
          color: '#0B1829',
          fontFamily: '"Cairo", "Tajawal", sans-serif',
          position: 'relative',
          overflow: 'hidden',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Outer subtle official border frame */}
        <div
          style={{
            position: 'absolute',
            inset: '18px',
            border: '1px solid #D4AF37',
            borderRadius: '14px',
            pointerEvents: 'none',
            opacity: 0.45,
          }}
        />

        {/* Official Navy Header */}
        <div
          style={{
            backgroundColor: '#0B2239',
            color: '#FFFFFF',
            padding: '44px 48px 34px',
            position: 'relative',
            borderBottom: '5px solid #D4AF37',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '24px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
              <IraqEmblem className="h-[74px] w-[62px] shrink-0" />
              <div>
                <div style={{ fontSize: '14px', color: '#E2E8F0', fontWeight: 500 }}>
                  جمهورية العراق
                </div>
                <div
                  style={{
                    fontSize: '21px',
                    color: '#E8CD74',
                    fontWeight: 800,
                    marginTop: '2px',
                  }}
                >
                  مكتب النائب علا الناشي
                </div>
                <div
                  style={{
                    fontSize: '23px',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    marginTop: '8px',
                  }}
                >
                  استمارة إصدار بطاقة الماستر كارد
                </div>
                <div style={{ fontSize: '13px', color: '#CBD5E1', marginTop: '3px' }}>
                  للأشخاص ذوي الإعاقة والاحتياجات الخاصة
                </div>
              </div>
            </div>

            <div
              style={{
                width: '104px',
                height: '104px',
                borderRadius: '50%',
                border: '3px solid #D4AF37',
                overflow: 'hidden',
                backgroundColor: '#132E4D',
                flexShrink: 0,
              }}
            >
              <img
                src={MP_PHOTO_SRC}
                alt="النائب علا الناشي"
                crossOrigin="anonymous"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center',
                  display: 'block',
                }}
              />
            </div>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '38px 48px', flex: 1 }}>
          {/* Receipt Meta Strip */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#FAF8F2',
              border: '1px solid #E2D6B5',
              borderRadius: '12px',
              padding: '18px 24px',
              marginBottom: '30px',
            }}
          >
            <div>
              <div style={{ fontSize: '12px', color: '#7A6121', fontWeight: 600 }}>
                رقم المرجع الرسمي للطلب
              </div>
              <div
                dir="ltr"
                style={{
                  fontSize: '20px',
                  color: '#0B2239',
                  fontWeight: 800,
                  fontFamily: '"JetBrains Mono", monospace',
                  marginTop: '4px',
                  textAlign: 'right',
                }}
              >
                {record.referenceNumber}
              </div>
            </div>

            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>
                تاريخ ووقت التسجيل
              </div>
              <div
                style={{
                  fontSize: '15px',
                  color: '#0B2239',
                  fontWeight: 700,
                  marginTop: '5px',
                }}
              >
                {record.formattedDateTime}
              </div>
            </div>
          </div>

          {/* Section Title */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '16px',
            }}
          >
            <div
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                backgroundColor: '#D4AF37',
              }}
            />
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#0B2239' }}>
              بيانات الاستمارة المسجلة
            </h2>
          </div>

          {/* Data Table */}
          <div
            style={{
              border: '1px solid #CBD5E1',
              borderRadius: '12px',
              overflow: 'hidden',
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                {rows.map((row, idx) => (
                  <tr
                    key={row.label}
                    style={{
                      backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC',
                      borderBottom:
                        idx < rows.length - 1 ? '1px solid #E2E8F0' : 'none',
                    }}
                  >
                    <td
                      style={{
                        width: '34%',
                        padding: '16px 20px',
                        fontSize: '14px',
                        fontWeight: 700,
                        color: '#334155',
                        borderLeft: '1px solid #E2E8F0',
                        backgroundColor: '#F4F6F9',
                      }}
                    >
                      {row.label}
                    </td>
                    <td
                      dir={row.ltr ? 'ltr' : 'rtl'}
                      style={{
                        width: '66%',
                        padding: '16px 22px',
                        fontSize: '16px',
                        fontWeight: 700,
                        color: '#0B2239',
                        textAlign: 'right',
                        fontFamily: row.ltr
                          ? '"JetBrains Mono", "Cairo", monospace'
                          : '"Cairo", sans-serif',
                      }}
                    >
                      {row.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Official Confirmation Box */}
          <div
            style={{
              marginTop: '34px',
              padding: '20px 24px',
              borderRadius: '12px',
              backgroundColor: '#F0FDF4',
              border: '1px solid #BBF7D0',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                backgroundColor: '#16A34A',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '18px',
                fontWeight: 800,
                flexShrink: 0,
              }}
            >
              ✓
            </div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 800, color: '#14532D' }}>
                تم استلام الطلب وتوثيقه إلكترونياً
              </div>
              <div style={{ fontSize: '12.5px', color: '#166534', marginTop: '3px' }}>
                يرجى الاحتفاظ بهذا الملف والرقم المرجعي أعلاه ومتابعة التحديثات عبر قناة الواتساب
                الرسمية لمكتب النائب علا الناشي.
              </div>
            </div>
          </div>

          {/* Signature / Seal Space */}
          <div
            style={{
              marginTop: '48px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              paddingTop: '18px',
              borderTop: '1px dashed #CBD5E1',
            }}
          >
            <div>
              <div style={{ fontSize: '12px', color: '#64748B' }}>حالة الوثيقة</div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#0B2239', marginTop: '3px' }}>
                إيصال تقديم إلكتروني معتمد
              </div>
            </div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '12px', color: '#64748B' }}>الجهة المستلمة</div>
              <div style={{ fontSize: '14px', fontWeight: 800, color: '#0B2239', marginTop: '3px' }}>
                مكتب النائب علا الناشي
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            backgroundColor: '#F8FAFC',
            borderTop: '2px solid #0B2239',
            padding: '18px 48px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '12px',
            color: '#475569',
          }}
        >
          <span>جمهورية العراق · مكتب النائب علا الناشي</span>
          <span dir="ltr" style={{ fontFamily: '"JetBrains Mono", monospace' }}>
            {record.referenceNumber}
          </span>
        </div>
      </div>
    );
  }
);

PdfReceiptTemplate.displayName = 'PdfReceiptTemplate';
