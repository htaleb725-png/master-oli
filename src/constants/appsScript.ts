export const DEFAULT_IDENTIFIERS: string[] = [
  'مكتب النائب - المقر الرئيسي',
  'قسم شؤون المواطنين',
  'قسم الرعاية الاجتماعية وذوي الإعاقة',
  'اللجنة الفرعية - المركز',
  'تقديم مباشر عبر المكتب الإلكتروني',
];

export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * Google Apps Script - استمارة إصدار الماستر - مكتب النائب علا الناشي
 * يستقبل بيانات الاستمارة عبر POST ويضيفها كصف جديد في Google Sheet
 * مع حماية من الإرسال المكرر وتنسيق التاريخ والوقت بتوقيت بغداد.
 */

const SHEET_NAME = 'طلبات الماستر';
const TIMEZONE = 'Asia/Baghdad';

const HEADERS = [
  'تاريخ ووقت الإرسال',
  'رقم المرجع',
  'اسم المعاق الرباعي',
  'اسم المعين الرباعي',
  'رقم هاتف أول',
  'رقم هاتف آخر',
  'عنوان السكن',
  'المعرف',
  'نسبة العجز %',
];

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  // ضبط اتجاه الورقة من اليمين إلى اليسار وإضافة العناوين إذا كانت فارغة
  sheet.setRightToLeft(true);

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange
      .setFontWeight('bold')
      .setBackground('#0F1728')
      .setFontColor('#E5C87F')
      .setHorizontalAlignment('center');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 180);
    sheet.setColumnWidth(2, 160);
    sheet.setColumnWidth(3, 240);
    sheet.setColumnWidth(4, 240);
    sheet.setColumnWidth(5, 140);
    sheet.setColumnWidth(6, 140);
    sheet.setColumnWidth(7, 260);
    sheet.setColumnWidth(8, 200);
    sheet.setColumnWidth(9, 120);
  }

  return sheet;
}

function toEnglishDigits(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/٫/g, '.');
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/**
 * للتحقق من سلامة الربط عند فتح الرابط من المتصفح أو زر "فحص الاتصال"
 */
function doGet() {
  return jsonResponse({
    ok: true,
    service: 'استمارة إصدار الماستر - مكتب النائب علا الناشي',
    timestamp: Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss'),
  });
}

/**
 * استقبال بيانات الاستمارة وإضافتها كصف جديد في الشيت
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'لم تصل أي بيانات إلى السكربت.' });
    }

    const data = JSON.parse(e.postData.contents);
    const sheet = getOrCreateSheet();

    const referenceNumber = String(
      data.referenceNumber ||
        'AN-' + Utilities.formatDate(new Date(), TIMEZONE, 'yyyyMMdd-HHmmss')
    ).trim();

    // منع التكرار في حال إعادة المحاولة بنفس رقم المرجع
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      const refValues = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
      for (let i = 0; i < refValues.length; i++) {
        if (String(refValues[i][0]).trim() === referenceNumber) {
          return jsonResponse({
            ok: true,
            duplicate: true,
            referenceNumber: referenceNumber,
            message: 'هذا الطلب مسجل مسبقاً.',
          });
        }
      }
    }

    const disabledFullName = String(data.disabledFullName || '').trim();
    const caregiverFullName = String(data.caregiverFullName || '').trim();
    const primaryPhone = toEnglishDigits(data.primaryPhone || '').trim();
    const secondaryPhone = toEnglishDigits(data.secondaryPhone || '').trim();
    const address = String(data.address || '').trim();
    const identifier = String(data.identifier || '').trim();
    const disabilityPercentage = toEnglishDigits(data.disabilityPercentage || '').trim();

    if (
      !disabledFullName ||
      !caregiverFullName ||
      !primaryPhone ||
      !address ||
      !identifier ||
      disabilityPercentage === ''
    ) {
      return jsonResponse({
        ok: false,
        error: 'توجد حقول إلزامية مفقودة في الطلب.',
      });
    }

    const timestamp = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd hh:mm:ss a');

    // إضافة علامة اقتباس مفردة قبل أرقام الهواتف لحفظ الصفر الأول في Google Sheets
    const safePrimaryPhone = primaryPhone ? "'" + primaryPhone : '';
    const safeSecondaryPhone = secondaryPhone ? "'" + secondaryPhone : '';

    sheet.appendRow([
      timestamp,
      referenceNumber,
      disabledFullName,
      caregiverFullName,
      safePrimaryPhone,
      safeSecondaryPhone,
      address,
      identifier,
      disabilityPercentage + '%',
    ]);

    return jsonResponse({
      ok: true,
      referenceNumber: referenceNumber,
      timestamp: timestamp,
      message: 'تم حفظ الاستمارة بنجاح في Google Sheets.',
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : 'حدث خطأ غير متوقع أثناء حفظ البيانات.',
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {}
  }
}`;
