export interface MasterFormData {
  disabledFullName: string;
  caregiverFullName: string;
  primaryPhone: string;
  secondaryPhone: string;
  address: string;
  identifier: string;
  disabilityPercentage: string;
}

export type FormFieldKey = keyof MasterFormData;

export type FormErrors = Partial<Record<FormFieldKey, string>>;

export interface SubmissionRecord extends MasterFormData {
  referenceNumber: string;
  submittedAt: string; // ISO string
  formattedDateTime: string; // Iraq localized readable string
  sheetSyncMode: 'cors' | 'no-cors';
}

export interface AppSettings {
  appsScriptUrl: string;
  whatsappTargetPhone: string;
  identifiersList: string[];
  useNoCorsFallback: boolean;
}

export type ActiveTab = 'form' | 'integration';
