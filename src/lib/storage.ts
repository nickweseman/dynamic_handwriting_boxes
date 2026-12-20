import {
  DEFAULT_SETTINGS,
  SETTINGS_VERSION,
  type CaseTransform,
  type PageOrientation,
  type RowMode,
  type Sheet,
  type SheetSettings,
} from '../engine/index.ts';

const STORAGE_KEY = 'dhb:v1:sheet';

export interface StoredPayloadV1 {
  version: 1;
  sheet: Sheet;
}

const VALID_MODES = new Set<RowMode>(['trace', 'copy', 'boxes']);
const VALID_CASES = new Set<CaseTransform>(['as-typed', 'lowercase', 'sentence-case']);
const VALID_ORIENTATIONS = new Set<PageOrientation>(['portrait', 'landscape']);

function clamp(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

export function sanitizeSettings(raw: unknown): SheetSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const s = raw as Partial<SheetSettings>;

  const rawModes = Array.isArray(s.rowModes)
    ? s.rowModes.filter((m): m is RowMode => VALID_MODES.has(m as RowMode)).slice(0, 3)
    : [];

  return {
    version: SETTINGS_VERSION,
    rowModes: rawModes.length > 0 ? rawModes : [...DEFAULT_SETTINGS.rowModes],
    xHeightIn: Math.round(clamp(s.xHeightIn, 0.25, 0.7, DEFAULT_SETTINGS.xHeightIn) * 100) / 100,
    orientation: VALID_ORIENTATIONS.has(s.orientation as PageOrientation)
      ? (s.orientation as PageOrientation)
      : DEFAULT_SETTINGS.orientation,
    marginIn: Math.round(clamp(s.marginIn, 0.4, 0.75, DEFAULT_SETTINGS.marginIn) * 100) / 100,
    borderWeightPt:
      Math.round(clamp(s.borderWeightPt, 1.0, 4.0, DEFAULT_SETTINGS.borderWeightPt) * 100) / 100,
    wordGapMult:
      Math.round(clamp(s.wordGapMult, 0.5, 1.6, DEFAULT_SETTINGS.wordGapMult) * 100) / 100,
    lineGapMult:
      Math.round(clamp(s.lineGapMult, 0.3, 1.2, DEFAULT_SETTINGS.lineGapMult) * 100) / 100,
    showBaseline: typeof s.showBaseline === 'boolean' ? s.showBaseline : DEFAULT_SETTINGS.showBaseline,
    showMidLine: typeof s.showMidLine === 'boolean' ? s.showMidLine : DEFAULT_SETTINGS.showMidLine,
    showTopLine: typeof s.showTopLine === 'boolean' ? s.showTopLine : DEFAULT_SETTINGS.showTopLine,
    // Left row start-marker dots removed per Nick (2026-12-19); always off even for older saved state.
    showStartMarker: false,
    showHeader: typeof s.showHeader === 'boolean' ? s.showHeader : DEFAULT_SETTINGS.showHeader,
    headerTitle: typeof s.headerTitle === 'string' ? s.headerTitle.slice(0, 120) : '',
    caseTransform: VALID_CASES.has(s.caseTransform as CaseTransform)
      ? (s.caseTransform as CaseTransform)
      : DEFAULT_SETTINGS.caseTransform,
    modelFontScale:
      Math.round(clamp(s.modelFontScale, 0.75, 1.35, DEFAULT_SETTINGS.modelFontScale) * 100) / 100,
    modelPosition: s.modelPosition === 'below' ? 'below' : 'above',
    traceStyle: s.traceStyle === 'dotted' ? 'dotted' : 'outline',
    startDotsOn: typeof s.startDotsOn === 'boolean' ? s.startDotsOn : DEFAULT_SETTINGS.startDotsOn,
  };
}

export function createDefaultSheet(): Sheet {
  const now = new Date().toISOString();
  return {
    id: 'current',
    createdAt: now,
    updatedAt: now,
    title: '',
    text: 'Many people help me write.',
    settings: { ...DEFAULT_SETTINGS, rowModes: [...DEFAULT_SETTINGS.rowModes] },
  };
}

export function loadSheet(): Sheet {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSheet();
    const parsed = JSON.parse(raw) as Partial<StoredPayloadV1>;
    if (parsed?.version !== 1 || !parsed.sheet || typeof parsed.sheet !== 'object') {
      return createDefaultSheet();
    }
    const now = new Date().toISOString();
    return {
      id: typeof parsed.sheet.id === 'string' ? parsed.sheet.id : 'current',
      createdAt: typeof parsed.sheet.createdAt === 'string' ? parsed.sheet.createdAt : now,
      updatedAt: typeof parsed.sheet.updatedAt === 'string' ? parsed.sheet.updatedAt : now,
      title: typeof parsed.sheet.title === 'string' ? parsed.sheet.title : '',
      text: typeof parsed.sheet.text === 'string' ? parsed.sheet.text : '',
      settings: sanitizeSettings(parsed.sheet.settings),
    };
  } catch {
    return createDefaultSheet();
  }
}

export function saveSheet(sheet: Sheet): void {
  try {
    const payload: StoredPayloadV1 = {
      version: 1,
      sheet: {
        ...sheet,
        updatedAt: new Date().toISOString(),
      },
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}
