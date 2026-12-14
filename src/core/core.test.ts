import { describe, expect, it } from 'vitest';
import { generateBundleOutput } from './bundle';
import { DEFAULT_EXCLUSION_PRESETS, matchesExclusion } from './exclusions';
import { loadSavedSettings, saveSettings, SETTINGS_STORAGE_KEY } from './settings';
import { translate } from './i18n';
import type { BundleFile } from './types';

const file: BundleFile & { isBinary: boolean } = {
  path: 'src/example.ts',
  content: 'const value = 1;\n',
  language: 'typescript',
  size: 18,
  tokens: 5,
  isBinary: false,
};

const bundleOptions = {
  files: [file],
  includeTree: true,
  includeMetadata: true,
  includeLineNumbers: false,
  stripEmptyLines: false,
  customPromptText: '',
  promptPosition: 'prepend' as const,
};

describe('core logic', () => {
  it('applies preset, custom-pattern, and binary exclusions', () => {
    const dependencyFile = { ...file, path: 'app/node_modules/lib/index.js' };
    const customFile = { ...file, path: 'app/components/Button.stories.tsx' };
    const binaryFile = { ...file, isBinary: true };

    expect(
      matchesExclusion(dependencyFile, DEFAULT_EXCLUSION_PRESETS, '', true, 500_000).excluded
    ).toBe(true);
    expect(matchesExclusion(customFile, [], '*.stories.tsx', true, 500_000).excluded).toBe(true);
    expect(matchesExclusion(binaryFile, [], '', true, 500_000).reason).toBe('Binary file');
  });

  it('generates Markdown, XML, and JSON with formatting options', () => {
    const markdown = generateBundleOutput({ ...bundleOptions, outputFormat: 'markdown' });
    const xml = generateBundleOutput({
      ...bundleOptions,
      outputFormat: 'xml',
      files: [{ ...file, content: 'safe ]]> content' }],
    });
    const json = generateBundleOutput({ ...bundleOptions, outputFormat: 'json' });

    expect(markdown).toContain('## Repository Structure');
    expect(markdown).toContain('### `src/example.ts`');
    expect(xml).toContain(']]]]><![CDATA[>');
    expect(JSON.parse(json).files[0].path).toBe('src/example.ts');
  });

  it('loads safe defaults for missing or malformed settings', () => {
    expect(loadSavedSettings({ getItem: () => null }).language).toBe('en');
    expect(loadSavedSettings({ getItem: () => '{invalid' }).outputFormat).toBe('markdown');

    const loaded = loadSavedSettings({
      getItem: (key) =>
        key === SETTINGS_STORAGE_KEY
          ? JSON.stringify({ language: 'fr', outputFormat: 'invalid', maxFileSizeKB: -1 })
          : null,
    });
    expect(loaded.language).toBe('fr');
    expect(loaded.outputFormat).toBe('markdown');
    expect(loaded.maxFileSizeKB).toBe(500);
  });

  it('round-trips saved settings through storage', () => {
    let storedValue: string | null = null;
    const storage = {
      getItem: () => storedValue,
      setItem: (_key: string, value: string) => {
        storedValue = value;
      },
    };
    const settings = loadSavedSettings({ getItem: () => null });
    settings.language = 'fr';
    settings.outputFormat = 'json';

    saveSettings(storage, settings);

    expect(loadSavedSettings(storage)).toMatchObject({ language: 'fr', outputFormat: 'json' });
  });

  it('uses the requested locale and falls back to the source string', () => {
    expect(translate('Download', 'fr')).toBe('Télécharger');
    expect(translate('Download', 'en')).toBe('Download');
    expect(translate('Missing key', 'fr')).toBe('Missing key');
  });
});
