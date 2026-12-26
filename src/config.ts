/**
 * ضع رابط Google Apps Script Web App URL هنا مباشرة
 * (أو عبر المتغير البيئي VITE_APPS_SCRIPT_URL).
 */
export const SCRIPT_URL = (import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();

/**
 * اسم ملف صورة النائب داخل مجلد public (سهل الاستبدال عند الرفع على GitHub).
 */
export const MP_PHOTO_SRC = '/mp-photo.jpg';

/**
 * إذا أردت استبدال شعار جمهورية العراق بصورة خاصة، ضع رابطها هنا (مثل '/iraq-emblem.png').
 * عند تركه فارغاً يُعرض الشعار الهندسي الرسمي المدمج تلقائياً.
 */
export const IRAQ_EMBLEM_SRC = '';

/**
 * رابط قناة الواتساب الرسمية للانضمام بعد التسجيل.
 */
export const WHATSAPP_CHANNEL_URL =
  'https://whatsapp.com/channel/0029Vb8Bbz4It5rovqzGu10i';
