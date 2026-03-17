// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Gaestebucheintrag {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    email?: string;
    herkunft?: string;
    nachricht?: string;
    bewertung?: LookupValue;
    datum?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export const APP_IDS = {
  GAESTEBUCHEINTRAG: '69b95f0e013f9199dce048da',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  gaestebucheintrag: {
    bewertung: [{ key: "sehr_gut", label: "⭐ Sehr gut" }, { key: "gut", label: "👍 Gut" }, { key: "in_ordnung", label: "😊 In Ordnung" }, { key: "weniger_gut", label: "😐 Weniger gut" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'gaestebucheintrag': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'email': 'string/email',
    'herkunft': 'string/text',
    'nachricht': 'string/textarea',
    'bewertung': 'lookup/radio',
    'datum': 'date/date',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateGaestebucheintrag = StripLookup<Gaestebucheintrag['fields']>;