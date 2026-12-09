import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

export type RichSegment =
  | { type: 'text'; content: string }
  | { type: 'code'; lang: string; code: string };

export type InlinePart =
  | { type: 'plain'; text: string }
  | { type: 'link'; text: string; href: string };

export type TokenKind =
  | 'keyword'
  | 'string'
  | 'comment'
  | 'number'
  | 'tag'
  | 'attr'
  | 'function'
  | 'operator'
  | 'plain';

export interface CodeToken {
  kind: TokenKind;
  value: string;
}

const URL_REGEX = /(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;

export function normalizeHref(raw: string): string {
  const cleaned = raw.replace(/[.,;:!?)}\]]+$/, '');
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  return `https://${cleaned}`;
}

function splitUrlAndTrailing(raw: string): { display: string; trailing: string } {
  const match = raw.match(/^(.*?)([.,;:!?)}\]]*)$/);
  if (!match) return { display: raw, trailing: '' };
  return { display: match[1], trailing: match[2] };
}

export function extractLinks(text: string): { display: string; href: string }[] {
  const seen = new Set<string>();
  const out: { display: string; href: string }[] = [];
  const matches = text.match(URL_REGEX) ?? [];
  for (const raw of matches) {
    const { display } = splitUrlAndTrailing(raw);
    if (!display) continue;
    const href = normalizeHref(display);
    if (!seen.has(href)) {
      seen.add(href);
      out.push({ display, href });
    }
  }
  return out;
}

export function splitInlineLinks(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  let lastIndex = 0;
  const regex = new RegExp(URL_REGEX.source, 'gi');
  let m: RegExpExecArray | null;

  while ((m = regex.exec(text)) !== null) {
    const start = m.index;
    if (start > lastIndex) {
      parts.push({ type: 'plain', text: text.slice(lastIndex, start) });
    }
    const { display, trailing } = splitUrlAndTrailing(m[0]);
    if (display) {
      parts.push({ type: 'link', text: display, href: normalizeHref(display) });
    }
    if (trailing) {
      parts.push({ type: 'plain', text: trailing });
    }
    lastIndex = start + m[0].length;
  }

  if (lastIndex < text.length) {
    parts.push({ type: 'plain', text: text.slice(lastIndex) });
  }
  return parts;
}

export async function openExternalUrl(href: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Browser.open({ url: href });
    return;
  }
  const a = document.createElement('a');
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function guessLanguage(code: string): string {
  const trimmed = code.trim();
  if (/^\s*[{[]/.test(trimmed) && /"\w+"\s*:/.test(trimmed)) return 'json';
  if (/<!doctype|<html|<div|<section|<span|<script|<button/i.test(trimmed)) {
    return 'html';
  }
  if (/\b(SELECT|INSERT|UPDATE|DELETE|CREATE TABLE|FROM|WHERE)\b/i.test(trimmed)) {
    return 'sql';
  }
  if (/\b(def |elif |from .+ import |print\(|lambda )/.test(trimmed)) {
    return 'python';
  }
  if (/^\s*(\.|#|@media|:root)[a-zA-Z0-9_-]+\s*\{/m.test(trimmed)) {
    return 'css';
  }
  if (/\b(interface |type \w+\s*=|:\s*(string|number|boolean|void))/.test(trimmed)) {
    return 'ts';
  }
  if (/\b(const |let |var |function |import |export |=>|console\.)/.test(trimmed)) {
    return 'js';
  }
  if (/\b(fun |val |package |override |class )/.test(trimmed)) {
    return 'code';
  }
  return 'code';
}

function isLikelyCodeLine(line: string): boolean {
  const t = line.trim();
  if (!t) return false;
  if (/^\[[ xX]?\]\s/.test(t) || /^[•\-*]\s/.test(t)) return false;
  if (/^https?:\/\//i.test(t)) return false;

  if (
    /^(import |export |const |let |var |function |async function |class |interface |type |def |return |if\s*\(|for\s*\(|while\s*\(|switch\s*\(|try\s*\{|catch\s*\(|<!DOCTYPE|<\/?[a-zA-Z][a-zA-Z0-9-]*(?:\s|>|$)|@[a-zA-Z-]+\s|\.[a-zA-Z_-]+\s*\{|#[a-zA-Z_-]+\s*\{|SELECT\s|CREATE\s|INSERT\s|public\s|private\s|fun\s|val\s|var\s|\{\s*$|^\}\s*;?$|\/\/|\/\*|\*\/)/.test(
      t
    )
  ) {
    return true;
  }

  // JSON key-value or bracketed line
  if (/^"[^"]+"\s*:/.test(t) || /^[\[{]\s*$/.test(t) || /^[\]}],?\s*$/.test(t)) {
    return true;
  }

  // Semicolon-ended statement or arrow function or method call
  if (
    (/;\s*$/.test(t) && /[=()[\]{}]/.test(t)) ||
    /=>\s*\{?/.test(t) ||
    /^[a-zA-Z_$][\w$.]*\([^)]*\)\s*;?$/.test(t) ||
    /^[a-zA-Z-]+:\s*[^;]+;\s*$/.test(t)
  ) {
    return true;
  }

  return false;
}

function splitUnfencedCodeRuns(text: string): RichSegment[] {
  const lines = text.split('\n');
  const out: RichSegment[] = [];
  let i = 0;
  let textBuf: string[] = [];

  const flushText = () => {
    if (textBuf.length > 0) {
      out.push({ type: 'text', content: textBuf.join('\n') });
      textBuf = [];
    }
  };

  while (i < lines.length) {
    if (!isLikelyCodeLine(lines[i])) {
      textBuf.push(lines[i]);
      i += 1;
      continue;
    }

    // Collect consecutive code lines (allowing single blank line inside a block if followed by code)
    let j = i;
    while (j < lines.length) {
      if (isLikelyCodeLine(lines[j])) {
        j += 1;
      } else if (
        lines[j].trim() === '' &&
        j + 1 < lines.length &&
        isLikelyCodeLine(lines[j + 1])
      ) {
        j += 1;
      } else {
        break;
      }
    }

    while (j > i && lines[j - 1].trim() === '') {
      j -= 1;
    }

    const slice = lines.slice(i, j);
    const nonEmptyCount = slice.filter((l) => l.trim().length > 0).length;
    const singleStrongLine =
      nonEmptyCount === 1 &&
      /(<[^>]+>.*<\/[^>]+>|=>|\b(const|let|function|import|export|def|SELECT|CREATE)\b)/.test(
        slice[0]
      );

    if (nonEmptyCount >= 2 || singleStrongLine) {
      flushText();
      const code = slice.join('\n');
      out.push({ type: 'code', lang: guessLanguage(code), code });
      i = j;
    } else {
      textBuf.push(lines[i]);
      i += 1;
    }
  }

  flushText();
  return out;
}

export function parseNoteSegments(text: string): RichSegment[] {
  if (!text) return [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g;
  const out: RichSegment[] = [];
  let lastIndex = 0;
  let m: RegExpExecArray | null;

  while ((m = fenceRegex.exec(text)) !== null) {
    if (m.index > lastIndex) {
      const before = text.slice(lastIndex, m.index);
      out.push(...splitUnfencedCodeRuns(before));
    }
    const code = m[2].replace(/\n$/, '');
    const lang = m[1]?.trim() || guessLanguage(code);
    out.push({ type: 'code', lang, code });
    lastIndex = m.index + m[0].length;
  }

  if (lastIndex < text.length) {
    out.push(...splitUnfencedCodeRuns(text.slice(lastIndex)));
  }

  return out;
}

const KEYWORDS = new Set([
  'import',
  'from',
  'export',
  'default',
  'const',
  'let',
  'var',
  'function',
  'async',
  'await',
  'return',
  'if',
  'else',
  'for',
  'while',
  'do',
  'switch',
  'case',
  'break',
  'continue',
  'try',
  'catch',
  'finally',
  'throw',
  'new',
  'class',
  'extends',
  'implements',
  'interface',
  'type',
  'enum',
  'public',
  'private',
  'protected',
  'static',
  'void',
  'boolean',
  'string',
  'number',
  'true',
  'false',
  'null',
  'undefined',
  'def',
  'elif',
  'pass',
  'lambda',
  'None',
  'True',
  'False',
  'SELECT',
  'FROM',
  'WHERE',
  'INSERT',
  'INTO',
  'VALUES',
  'UPDATE',
  'SET',
  'DELETE',
  'CREATE',
  'TABLE',
  'fun',
  'val',
  'package',
  'override',
]);

const TOKEN_PATTERN =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|<\/?[a-zA-Z][a-zA-Z0-9-]*|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_$][a-zA-Z0-9_$]*\b(?=\s*\()|\b[a-zA-Z_$][a-zA-Z0-9_$]*\b|[=<>!+\-*/%&|^~?:]+|[{}()[\].,;])/g;

export function tokenizeCode(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let lastIndex = 0;
  const regex = new RegExp(TOKEN_PATTERN.source, 'g');
  let m: RegExpExecArray | null;

  while ((m = regex.exec(code)) !== null) {
    if (m.index > lastIndex) {
      tokens.push({ kind: 'plain', value: code.slice(lastIndex, m.index) });
    }
    const val = m[0];
    let kind: TokenKind = 'plain';

    if (
      val.startsWith('//') ||
      val.startsWith('/*') ||
      (val.startsWith('#') && !/^#[0-9a-fA-F]{3,8}$/.test(val))
    ) {
      kind = 'comment';
    } else if (
      val.startsWith('"') ||
      val.startsWith("'") ||
      val.startsWith('`')
    ) {
      kind = 'string';
    } else if (val.startsWith('<') && val.length > 1 && /[a-zA-Z/]/.test(val[1])) {
      kind = 'tag';
    } else if (/^\d/.test(val)) {
      kind = 'number';
    } else if (KEYWORDS.has(val)) {
      kind = 'keyword';
    } else if (/^[a-zA-Z_$]/.test(val)) {
      const nextChar = code[m.index + val.length];
      if (nextChar === '(') {
        kind = 'function';
      } else if (nextChar === ':' || nextChar === '=') {
        kind = 'attr';
      } else {
        kind = 'plain';
      }
    } else if (/^[=<>!+\-*/%&|^~?:]+$/.test(val)) {
      kind = 'operator';
    }

    tokens.push({ kind, value: val });
    lastIndex = m.index + val.length;
  }

  if (lastIndex < code.length) {
    tokens.push({ kind: 'plain', value: code.slice(lastIndex) });
  }
  return tokens;
}
