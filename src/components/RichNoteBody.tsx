import React, { useState } from 'react';
import { Check, Code2, Copy, ExternalLink, Link2 } from 'lucide-react';
import { getStrings } from '../i18n';
import {
  extractLinks,
  openExternalUrl,
  parseNoteSegments,
  splitInlineLinks,
  tokenizeCode,
} from '../richContent';
import { AppLanguage } from '../types';

interface HighlightedCodeBlockProps {
  code: string;
  lang: string;
  language: AppLanguage;
}

export function HighlightedCodeBlock({
  code,
  lang,
  language,
}: HighlightedCodeBlockProps) {
  const t = getStrings(language);
  const [copied, setCopied] = useState(false);
  const tokens = tokenizeCode(code);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="kagoz-codeblock"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="kagoz-codehead">
        <span className="kagoz-codelang">
          <Code2 size={13} strokeWidth={1.9} />
          <span>{lang.toUpperCase()}</span>
        </span>
        <button
          type="button"
          className="kagoz-codecopy no-print"
          onClick={(e) => void handleCopy(e)}
        >
          {copied ? (
            <>
              <Check size={12} strokeWidth={2.2} />
              <span>{t.codeCopied}</span>
            </>
          ) : (
            <>
              <Copy size={12} strokeWidth={1.8} />
              <span>{t.copyCode}</span>
            </>
          )}
        </button>
      </div>
      <pre className="kagoz-codepre">
        <code>
          {tokens.map((tok, i) =>
            tok.kind === 'plain' ? (
              <React.Fragment key={i}>{tok.value}</React.Fragment>
            ) : (
              <span key={i} className={`tok-${tok.kind}`}>
                {tok.value}
              </span>
            )
          )}
        </code>
      </pre>
    </div>
  );
}

interface RichNotePreviewProps {
  text: string;
  language: AppLanguage;
  onEditRequest: () => void;
}

export function RichNotePreview({
  text,
  language,
  onEditRequest,
}: RichNotePreviewProps) {
  const t = getStrings(language);
  const segments = parseNoteSegments(text);

  if (!text.trim()) {
    return (
      <div
        className="kagoz-richpreview empty"
        onClick={onEditRequest}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onEditRequest();
        }}
      >
        {t.bodyPlaceholder}
      </div>
    );
  }

  return (
    <div
      className="kagoz-richpreview"
      onClick={onEditRequest}
    >
      {segments.map((seg, idx) => {
        if (seg.type === 'code') {
          return (
            <HighlightedCodeBlock
              key={`code-${idx}`}
              code={seg.code}
              lang={seg.lang}
              language={language}
            />
          );
        }
        const parts = splitInlineLinks(seg.content);
        return (
          <div key={`txt-${idx}`} className="kagoz-richpara">
            {parts.map((part, pIdx) =>
              part.type === 'link' ? (
                <a
                  key={pIdx}
                  href={part.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kagoz-inlinelink"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    void openExternalUrl(part.href);
                  }}
                >
                  {part.text}
                </a>
              ) : (
                <React.Fragment key={pIdx}>{part.text}</React.Fragment>
              )
            )}
          </div>
        );
      })}
    </div>
  );
}

interface DetectedRichExtrasProps {
  text: string;
  language: AppLanguage;
}

export function DetectedRichExtras({
  text,
  language,
}: DetectedRichExtrasProps) {
  const t = getStrings(language);
  const links = extractLinks(text);
  const codeSegments = parseNoteSegments(text).filter(
    (s): s is { type: 'code'; lang: string; code: string } => s.type === 'code'
  );

  if (links.length === 0 && codeSegments.length === 0) return null;

  return (
    <div className="kagoz-richextras">
      {links.length > 0 && (
        <div className="kagoz-linksbox">
          <div className="kagoz-richbox-head">
            <Link2 size={13} strokeWidth={1.9} />
            <span>{t.detectedLinks}</span>
          </div>
          <div className="kagoz-linkslist">
            {links.map((item) => (
              <a
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="kagoz-linkchip"
                onClick={(e) => {
                  e.preventDefault();
                  void openExternalUrl(item.href);
                }}
              >
                <span className="kagoz-linkchip-text">{item.display}</span>
                <ExternalLink size={13} strokeWidth={1.9} style={{ flexShrink: 0 }} />
              </a>
            ))}
          </div>
        </div>
      )}

      {codeSegments.length > 0 && (
        <div className="kagoz-codepreview-wrap">
          <div className="kagoz-richbox-head">
            <Code2 size={13} strokeWidth={1.9} />
            <span>{t.detectedCode}</span>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {codeSegments.map((seg, idx) => (
              <HighlightedCodeBlock
                key={`edit-code-${idx}`}
                code={seg.code}
                lang={seg.lang}
                language={language}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
