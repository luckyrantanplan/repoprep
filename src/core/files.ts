export function estimateTokens(text: string): number {
  if (!text) return 0;
  const symbolMatches = text.match(/[{}()[\].,:;=<>/\\|&!?+\-*~^%$#@`"'\n]/g);
  const symbolCount = symbolMatches ? symbolMatches.length : 0;
  return Math.max(1, Math.ceil((text.length + symbolCount * 0.45) / 3.85));
}

export function formatNumber(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toString();
}

export function getLanguageFromPath(filepath: string): string {
  const name = filepath.split('/').pop()?.toLowerCase() || '';
  if (name === 'dockerfile') return 'dockerfile';
  if (name === 'makefile') return 'makefile';
  const extension = name.includes('.') ? name.split('.').pop() : '';
  const languageByExtension: Record<string, string> = {
    js: 'javascript',
    jsx: 'jsx',
    mjs: 'javascript',
    cjs: 'javascript',
    ts: 'typescript',
    tsx: 'tsx',
    mts: 'typescript',
    py: 'python',
    pyw: 'python',
    rs: 'rust',
    go: 'go',
    java: 'java',
    kt: 'kotlin',
    swift: 'swift',
    c: 'c',
    h: 'c',
    cpp: 'cpp',
    cc: 'cpp',
    hpp: 'cpp',
    cs: 'csharp',
    rb: 'ruby',
    php: 'php',
    lua: 'lua',
    r: 'r',
    scala: 'scala',
    dart: 'dart',
    html: 'html',
    htm: 'html',
    css: 'css',
    scss: 'scss',
    sass: 'sass',
    less: 'less',
    json: 'json',
    jsonc: 'json',
    yaml: 'yaml',
    yml: 'yaml',
    toml: 'toml',
    xml: 'xml',
    md: 'markdown',
    mdx: 'markdown',
    txt: 'text',
    sh: 'bash',
    bash: 'bash',
    zsh: 'bash',
    ps1: 'powershell',
    sql: 'sql',
    graphql: 'graphql',
    gql: 'graphql',
    prisma: 'prisma',
    vue: 'vue',
    svelte: 'svelte',
    astro: 'astro',
    env: 'dotenv',
  };
  return (extension && languageByExtension[extension]) || extension || 'text';
}

export function hasBinaryBytes(buffer: ArrayBuffer): boolean {
  const bytes = new Uint8Array(buffer.slice(0, 4096));
  let suspicious = 0;
  for (const byte of bytes) {
    if (byte === 0) return true;
    if (byte < 7 || (byte > 14 && byte < 32)) suspicious++;
  }
  return bytes.length > 0 && suspicious / bytes.length > 0.15;
}
