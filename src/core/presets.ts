import type { PromptPreset } from './types';

export const PROMPT_PRESETS: PromptPreset[] = [
  {
    id: 'none',
    name: 'None (Raw Context)',
    position: 'prepend',
    text: '',
  },
  {
    id: 'review',
    name: 'Code Review & Bug Hunt',
    position: 'prepend',
    text: `You are a principal software engineer conducting a thorough code review. Analyze the attached codebase for:\n1. Critical bugs, race conditions, or edge-case crashes\n2. Security vulnerabilities or unsafe data handling\n3. Performance bottlenecks and unnecessary re-renders/allocations\n4. Actionable refactoring recommendations with concrete code examples.`,
  },
  {
    id: 'architecture',
    name: 'Architecture & Refactoring',
    position: 'prepend',
    text: `Analyze the architecture, module boundaries, and data flow of this codebase. Identify tight coupling, duplicated logic, or scalability bottlenecks, and propose a clean, modular refactoring roadmap.`,
  },
  {
    id: 'docs',
    name: 'Generate README & Docs',
    position: 'prepend',
    text: `Based strictly on the provided codebase, write a comprehensive, developer-friendly README.md covering: Project Overview, Architecture Diagram (Mermaid), Folder Structure, Setup & Installation, Configuration, and Key APIs/Components.`,
  },
  {
    id: 'feature',
    name: 'Implement New Feature',
    position: 'append',
    text: `\n---\nTask: Using the existing conventions, types, and architecture from the codebase above, implement the following feature cleanly without breaking existing functionality:\n[DESCRIBE YOUR FEATURE HERE]`,
  },
];
