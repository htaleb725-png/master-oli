import { DEFAULT_IDENTIFIERS } from '../constants/appsScript';
import { AppSettings, SubmissionRecord } from '../types';

const SETTINGS_KEY = 'ala_nashi_master_form_settings_v1';
const HISTORY_KEY = 'ala_nashi_master_form_history_v1';

const ENV_SCRIPT_URL = (import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return {
        appsScriptUrl: ENV_SCRIPT_URL,
        whatsappTargetPhone: '',
        identifiersList: DEFAULT_IDENTIFIERS,
        useNoCorsFallback: false,
      };
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      appsScriptUrl:
        typeof parsed.appsScriptUrl === 'string' && parsed.appsScriptUrl.trim()
          ? parsed.appsScriptUrl.trim()
          : ENV_SCRIPT_URL,
      whatsappTargetPhone:
        typeof parsed.whatsappTargetPhone === 'string' ? parsed.whatsappTargetPhone : '',
      identifiersList:
        Array.isArray(parsed.identifiersList) && parsed.identifiersList.length > 0
          ? parsed.identifiersList.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          : DEFAULT_IDENTIFIERS,
      useNoCorsFallback: Boolean(parsed.useNoCorsFallback),
    };
  } catch {
    return {
      appsScriptUrl: ENV_SCRIPT_URL,
      whatsappTargetPhone: '',
      identifiersList: DEFAULT_IDENTIFIERS,
      useNoCorsFallback: false,
    };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSubmissionHistory(): SubmissionRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SubmissionRecord[]) : [];
  } catch {
    return [];
  }
}

export function appendSubmissionHistory(record: SubmissionRecord): SubmissionRecord[] {
  const existing = loadSubmissionHistory().filter(
    (item) => item.referenceNumber !== record.referenceNumber
  );
  const updated = [record, ...existing].slice(0, 15);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function clearSubmissionHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore
  }
}
