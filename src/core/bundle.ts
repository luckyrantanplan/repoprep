import { buildAsciiTree, formatBytes } from './exclusions';
import { formatNumber } from './files';
import type { BundleFile, OutputFormat, PromptPosition } from './types';

export interface BundleOptions {
  files: BundleFile[];
  outputFormat: OutputFormat;
  includeTree: boolean;
  includeMetadata: boolean;
  includeLineNumbers: boolean;
  stripEmptyLines: boolean;
  customPromptText: string;
  promptPosition: PromptPosition;
}

function formatFileBody(
  content: string,
  includeLineNumbers: boolean,
  stripEmptyLines: boolean
): string {
  let lines = content.split(/\r?\n/);
  if (stripEmptyLines) {
    lines = lines.filter((line) => line.trim().length > 0);
  }
  if (includeLineNumbers) {
    const padWidth = String(lines.length).length;
    lines = lines.map((line, index) => `${String(index + 1).padStart(padWidth, ' ')} | ${line}`);
  }
  return lines.join('\n');
}

export function generateBundleOutput(options: BundleOptions): string {
  const {
    files,
    outputFormat,
    includeTree,
    includeMetadata,
    includeLineNumbers,
    stripEmptyLines,
    customPromptText,
    promptPosition,
  } = options;
  if (files.length === 0) return '';

  const asciiTree = includeTree ? buildAsciiTree(files.map((file) => file.path)) : '';
  const totalTokens = files.reduce((total, file) => total + file.tokens, 0);
  const totalBytes = files.reduce((total, file) => total + file.size, 0);
  const prompt = customPromptText.trim();
  let body: string;

  if (outputFormat === 'markdown') {
    const sections: string[] = [];
    if (includeTree) {
      sections.push(`## Repository Structure\n\n\`\`\`text\n${asciiTree}\n\`\`\``);
    }
    const fileBlocks = files.map((file) => {
      const content = formatFileBody(file.content, includeLineNumbers, stripEmptyLines);
      const lineCount = file.content.split(/\r?\n/).length;
      const metadata = includeMetadata
        ? `\n> *Language: \`${file.language}\` • Lines: ${lineCount} • Size: ${formatBytes(file.size)} • ~${formatNumber(file.tokens)} tokens*\n`
        : '';
      const fence = content.includes('```') ? '````' : '```';
      return `### \`${file.path}\`${metadata}\n${fence}${file.language}\n${content}\n${fence}`;
    });
    sections.push(`## Source Files (${files.length})\n\n${fileBlocks.join('\n\n')}`);
    body = sections.join('\n\n---\n\n');
  } else if (outputFormat === 'xml') {
    const xmlLines = ['<codebase>'];
    if (includeMetadata) {
      xmlLines.push(
        `  <summary files="${files.length}" total_bytes="${totalBytes}" estimated_tokens="${totalTokens}" />`
      );
    }
    if (includeTree) {
      xmlLines.push('  <directory_tree><![CDATA[');
      xmlLines.push(asciiTree);
      xmlLines.push('  ]]></directory_tree>');
    }
    xmlLines.push('  <files>');
    for (const file of files) {
      const content = formatFileBody(file.content, includeLineNumbers, stripEmptyLines);
      const safeCdata = content.replace(/\]\]>/g, ']]]]><![CDATA[>');
      const path = file.path.replace(/"/g, '&quot;');
      const attributes = includeMetadata
        ? ` path="${path}" language="${file.language}" tokens="${file.tokens}"`
        : ` path="${path}"`;
      xmlLines.push(`    <file${attributes}><![CDATA[`);
      xmlLines.push(safeCdata);
      xmlLines.push('    ]]></file>');
    }
    xmlLines.push('  </files>');
    xmlLines.push('</codebase>');
    body = xmlLines.join('\n');
  } else {
    body = JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        stats: {
          selectedFiles: files.length,
          totalBytes,
          estimatedTokens: totalTokens,
        },
        ...(includeTree ? { directoryTree: asciiTree } : {}),
        files: files.map((file) => ({
          path: file.path,
          language: file.language,
          ...(includeMetadata
            ? {
                sizeBytes: file.size,
                lines: file.content.split(/\r?\n/).length,
                estimatedTokens: file.tokens,
              }
            : {}),
          content: formatFileBody(file.content, includeLineNumbers, stripEmptyLines),
        })),
      },
      null,
      2
    );
  }

  if (!prompt) return body;
  return promptPosition === 'prepend' ? `${prompt}\n\n${body}` : `${body}\n\n${prompt}`;
}
