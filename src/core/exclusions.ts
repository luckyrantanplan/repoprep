import type { ExclusionPreset, ExclusionResult, WorkspaceFile } from './types';

export const DEFAULT_EXCLUSION_PRESETS: ExclusionPreset[] = [
  {
    id: 'node_modules',
    label: 'Dependencies (node_modules, venv, vendor)',
    enabled: true,
    patterns: ['node_modules/', '.venv/', 'venv/', '__pycache__/', 'vendor/', '.pnpm-store/'],
  },
  {
    id: 'git_vcs',
    label: 'Version Control (.git, .svn, .hg)',
    enabled: true,
    patterns: ['.git/', '.svn/', '.hg/'],
  },
  {
    id: 'build_dist',
    label: 'Build & Cache (dist, build, .next, coverage)',
    enabled: true,
    patterns: ['dist/', 'build/', '.next/', 'out/', 'coverage/', '.turbo/', '.cache/', 'target/'],
  },
  {
    id: 'lockfiles',
    label: 'Lockfiles (package-lock.json, yarn.lock, etc.)',
    enabled: true,
    patterns: [
      'package-lock.json',
      'yarn.lock',
      'pnpm-lock.yaml',
      'Cargo.lock',
      'poetry.lock',
      'Gemfile.lock',
      'composer.lock',
    ],
  },
  {
    id: 'env_secrets',
    label: 'Environment & Secrets (.env*, *.pem, *.key)',
    enabled: true,
    patterns: [
      '.env',
      '.env.local',
      '.env.production',
      '.env.development',
      '.pem',
      '.key',
      '.cert',
    ],
  },
  {
    id: 'minified',
    label: 'Minified & Source Maps (*.min.js, *.map)',
    enabled: true,
    patterns: ['.min.js', '.min.css', '.bundle.js', '.map'],
  },
  {
    id: 'tests',
    label: 'Test Suites (*.test.*, *.spec.*, __tests__)',
    enabled: false,
    patterns: ['.test.', '.spec.', '__tests__/', '__mocks__/'],
  },
  {
    id: 'dotfiles',
    label: 'Hidden Dotfiles & IDE (.vscode, .idea, .DS_Store)',
    enabled: false,
    patterns: ['.vscode/', '.idea/', '.DS_Store', '.eslintrc', '.prettierrc'],
  },
];

export const BINARY_EXTENSIONS = new Set([
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp',
  'ico',
  'bmp',
  'tiff',
  'svgz',
  'mp3',
  'wav',
  'ogg',
  'flac',
  'mp4',
  'webm',
  'avi',
  'mov',
  'mkv',
  'zip',
  'tar',
  'gz',
  'tgz',
  'bz2',
  '7z',
  'rar',
  'jar',
  'war',
  'exe',
  'dll',
  'so',
  'dylib',
  'bin',
  'dat',
  'iso',
  'dmg',
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'woff',
  'woff2',
  'ttf',
  'otf',
  'eot',
  'pyc',
  'pyo',
  'pyd',
  'class',
  'o',
  'obj',
  'a',
  'lib',
  'wasm',
  'sqlite',
  'sqlite3',
  'db',
  'ds_store',
]);

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${parseFloat((bytes / Math.pow(1024, index)).toFixed(1))} ${units[index]}`;
}

export function isBinaryFilename(filepath: string): boolean {
  const name = filepath.split('/').pop()?.toLowerCase() || '';
  const extension = name.includes('.') ? name.split('.').pop() : '';
  return BINARY_EXTENSIONS.has(extension ?? '');
}

export function matchesExclusion(
  file: Pick<WorkspaceFile, 'path' | 'size' | 'isBinary'>,
  presets: ExclusionPreset[],
  customPatternsRaw: string,
  excludeLargeFiles: boolean,
  maxFileSizeBytes: number
): ExclusionResult {
  if (file.isBinary) return { excluded: true, reason: 'Binary file' };
  if (excludeLargeFiles && file.size > maxFileSizeBytes) {
    return { excluded: true, reason: `Exceeds ${formatBytes(maxFileSizeBytes)}` };
  }

  const lowerPath = file.path.toLowerCase();
  const segments = lowerPath.split('/');
  const fileName = segments[segments.length - 1];

  for (const preset of presets) {
    if (!preset.enabled) continue;
    for (const pattern of preset.patterns) {
      const normalizedPattern = pattern.toLowerCase();
      if (normalizedPattern.endsWith('/')) {
        const directoryName = normalizedPattern.slice(0, -1);
        if (segments.slice(0, -1).includes(directoryName)) {
          return { excluded: true, reason: preset.label };
        }
      } else if (normalizedPattern.startsWith('.env')) {
        if (fileName === normalizedPattern || fileName.startsWith('.env.')) {
          return { excluded: true, reason: preset.label };
        }
      } else if (normalizedPattern.startsWith('.')) {
        if (
          fileName.endsWith(normalizedPattern) ||
          fileName === normalizedPattern ||
          fileName.includes(normalizedPattern)
        ) {
          return { excluded: true, reason: preset.label };
        }
      } else if (fileName === normalizedPattern || lowerPath.includes(normalizedPattern)) {
        return { excluded: true, reason: preset.label };
      }
    }
  }

  if (customPatternsRaw.trim()) {
    const customPatterns = customPatternsRaw
      .split(/[\n,]+/)
      .map((pattern) => pattern.trim().toLowerCase())
      .filter(Boolean);

    for (const rawPattern of customPatterns) {
      const cleanPattern = rawPattern.replace(/^\*+/, '');
      if (!cleanPattern) continue;
      if (cleanPattern.endsWith('/')) {
        const directory = cleanPattern.slice(0, -1);
        if (segments.slice(0, -1).includes(directory)) {
          return { excluded: true, reason: `Custom: ${rawPattern}` };
        }
      } else if (lowerPath.includes(cleanPattern) || fileName.endsWith(cleanPattern)) {
        return { excluded: true, reason: `Custom: ${rawPattern}` };
      }
    }
  }

  return { excluded: false, reason: null };
}

export function buildAsciiTree(paths: string[]): string {
  if (paths.length === 0) return '(empty)';
  const root: Record<string, Record<string, unknown> | null> = {};

  for (const fullPath of paths) {
    const parts = fullPath.split('/').filter(Boolean);
    let current: Record<string, unknown> = root;
    parts.forEach((part, index) => {
      if (!current[part]) {
        current[part] = index === parts.length - 1 ? null : {};
      }
      if (current[part] !== null) {
        current = current[part] as Record<string, unknown>;
      }
    });
  }

  const lines: string[] = [];
  function renderNode(node: Record<string, unknown>, prefix = ''): void {
    const entries = Object.keys(node).sort((a, b) => {
      const aIsDirectory = node[a] !== null;
      const bIsDirectory = node[b] !== null;
      if (aIsDirectory !== bIsDirectory) return aIsDirectory ? -1 : 1;
      return a.localeCompare(b);
    });

    entries.forEach((key, index) => {
      const isLast = index === entries.length - 1;
      const isDirectory = node[key] !== null;
      lines.push(`${prefix}${isLast ? '└── ' : '├── '}${key}${isDirectory ? '/' : ''}`);
      if (isDirectory) {
        renderNode(node[key] as Record<string, unknown>, prefix + (isLast ? '    ' : '│   '));
      }
    });
  }

  renderNode(root);
  return lines.join('\n');
}
