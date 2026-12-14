import { DEFAULT_EXCLUSION_PRESETS } from './exclusions';
import { PROMPT_PRESETS } from './presets';
import type { AppSettings, OutputFormat, PromptPosition } from './types';

export const SETTINGS_STORAGE_KEY = 'repofuse-settings-v1';
const VALID_OUTPUT_FORMATS: OutputFormat[] = ['markdown', 'xml', 'json'];
const VALID_PROMPT_POSITIONS: PromptPosition[] = ['prepend', 'append'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function createDefaultSettings(): AppSettings {
  return {
    language: 'en',
    exclusionPresets: DEFAULT_EXCLUSION_PRESETS.map((preset) => ({
      ...preset,
      patterns: [...preset.patterns],
    })),
    customPatterns: '',
    excludeLargeFiles: true,
    maxFileSizeKB: 500,
    showExcludedInTree: true,
    outputFormat: 'markdown',
    promptPresetId: 'none',
    promptPosition: 'prepend',
    customPromptText: '',
    includeTree: true,
    includeLineNumbers: false,
    includeMetadata: true,
    stripEmptyLines: false,
  };
}

export function loadSavedSettings(
  storage: Pick<Storage, 'getItem'> = window.localStorage
): AppSettings {
  const defaults = createDefaultSettings();
  try {
    const stored = storage.getItem(SETTINGS_STORAGE_KEY);
    if (!stored) return defaults;

    const saved: unknown = JSON.parse(stored);
    if (!isRecord(saved)) return defaults;
    const values = saved;
    const savedPresets = Array.isArray(values.exclusionPresets) ? values.exclusionPresets : [];
    const outputFormat =
      VALID_OUTPUT_FORMATS.find((format) => format === values.outputFormat) ??
      defaults.outputFormat;
    const promptPosition =
      VALID_PROMPT_POSITIONS.find((position) => position === values.promptPosition) ??
      defaults.promptPosition;
    const promptPresetId =
      PROMPT_PRESETS.find((preset) => preset.id === values.promptPresetId)?.id ??
      defaults.promptPresetId;

    return {
      ...defaults,
      language: values.language === 'fr' ? 'fr' : 'en',
      exclusionPresets: defaults.exclusionPresets.map((preset) => {
        const savedPreset = savedPresets.find(
          (candidate): candidate is Record<string, unknown> =>
            isRecord(candidate) && candidate.id === preset.id
        );
        return {
          ...preset,
          enabled: typeof savedPreset?.enabled === 'boolean' ? savedPreset.enabled : preset.enabled,
        };
      }),
      customPatterns:
        typeof values.customPatterns === 'string' ? values.customPatterns : defaults.customPatterns,
      excludeLargeFiles:
        typeof values.excludeLargeFiles === 'boolean'
          ? values.excludeLargeFiles
          : defaults.excludeLargeFiles,
      maxFileSizeKB:
        typeof values.maxFileSizeKB === 'number' &&
        Number.isFinite(values.maxFileSizeKB) &&
        values.maxFileSizeKB >= 10
          ? values.maxFileSizeKB
          : defaults.maxFileSizeKB,
      showExcludedInTree:
        typeof values.showExcludedInTree === 'boolean'
          ? values.showExcludedInTree
          : defaults.showExcludedInTree,
      outputFormat,
      promptPresetId,
      promptPosition,
      customPromptText:
        typeof values.customPromptText === 'string'
          ? values.customPromptText
          : defaults.customPromptText,
      includeTree:
        typeof values.includeTree === 'boolean' ? values.includeTree : defaults.includeTree,
      includeLineNumbers:
        typeof values.includeLineNumbers === 'boolean'
          ? values.includeLineNumbers
          : defaults.includeLineNumbers,
      includeMetadata:
        typeof values.includeMetadata === 'boolean'
          ? values.includeMetadata
          : defaults.includeMetadata,
      stripEmptyLines:
        typeof values.stripEmptyLines === 'boolean'
          ? values.stripEmptyLines
          : defaults.stripEmptyLines,
    };
  } catch (error) {
    console.error('Failed to load saved settings:', error);
    return defaults;
  }
}

export function saveSettings(storage: Pick<Storage, 'setItem'>, settings: AppSettings): void {
  storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}
