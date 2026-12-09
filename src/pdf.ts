import { Note } from './types';

const PAGE_W = 1240;
const PAGE_H = 1754;
const MARGIN_X = 96;
const MARGIN_TOP = 100;
const MARGIN_BOTTOM = 100;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  const paragraphs = text.split('\n');

  for (const para of paragraphs) {
    if (para === '') {
      lines.push('');
      continue;
    }

    const words = para.split(/\s+/);
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
          current = '';
        }
        // Handle single very long word
        if (ctx.measureText(word).width > maxWidth) {
          let slice = '';
          for (const ch of word) {
            if (ctx.measureText(slice + ch).width > maxWidth && slice) {
              lines.push(slice);
              slice = ch;
            } else {
              slice += ch;
            }
          }
          current = slice;
        } else {
          current = word;
        }
      }
    }

    if (current) {
      lines.push(current);
    }
  }

  return lines;
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function buildPdfFromJpegs(pages: Uint8Array[]): Blob {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let byteOffset = 0;
  const offsets: number[] = [];

  const pushBytes = (arr: Uint8Array) => {
    chunks.push(arr);
    byteOffset += arr.length;
  };

  const pushStr = (str: string) => {
    pushBytes(encoder.encode(str));
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const pageObjIds: number[] = [];
  // Object 1: Catalog, Object 2: Pages
  // Each page uses 3 objects: Page, Content stream, Image XObject
  for (let i = 0; i < pages.length; i++) {
    pageObjIds.push(3 + i * 3);
  }

  // Obj 1: Catalog
  offsets[1] = byteOffset;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Obj 2: Pages
  offsets[2] = byteOffset;
  pushStr(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds
      .map((id) => `${id} 0 R`)
      .join(' ')}] /Count ${pages.length} >>\nendobj\n`
  );

  for (let i = 0; i < pages.length; i++) {
    const pageId = 3 + i * 3;
    const contentId = pageId + 1;
    const imgId = pageId + 2;
    const jpeg = pages[i];

    const streamCmd = `q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n`;

    // Page object
    offsets[pageId] = byteOffset;
    pushStr(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );

    // Content stream object
    offsets[contentId] = byteOffset;
    pushStr(
      `${contentId} 0 obj\n<< /Length ${streamCmd.length} >>\nstream\n${streamCmd}endstream\nendobj\n`
    );

    // Image XObject
    offsets[imgId] = byteOffset;
    pushStr(
      `${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${PAGE_W} /Height ${PAGE_H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`
    );
    pushBytes(jpeg);
    pushStr('\nendstream\nendobj\n');
  }

  const totalObjects = 2 + pages.length * 3;
  const xrefStart = byteOffset;
  pushStr(`xref\n0 ${totalObjects + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id <= totalObjects; id++) {
    const off = String(offsets[id]).padStart(10, '0');
    pushStr(`${off} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`
  );

  const blobParts: BlobPart[] = chunks.map((chunk) => {
    const copy = new Uint8Array(chunk.byteLength);
    copy.set(chunk);
    return copy.buffer;
  });
  return new Blob(blobParts, { type: 'application/pdf' });
}

function createCanvasPage(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  return { canvas, ctx };
}

export async function exportNotesToPdf(
  notesToExport: Note[],
  filename: string
): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvases: HTMLCanvasElement[] = [];
  let page = createCanvasPage();
  let y = MARGIN_TOP;

  const newPage = () => {
    canvases.push(page.canvas);
    page = createCanvasPage();
    y = MARGIN_TOP;
  };

  // Document header on first page
  page.ctx.fillStyle = '#656054';
  page.ctx.font = '500 20px "DM Mono", monospace';
  page.ctx.fillText('KAGOZ NOTEBOOK', MARGIN_X, y);
  page.ctx.textAlign = 'right';
  page.ctx.fillText(
    new Date().toLocaleDateString(),
    PAGE_W - MARGIN_X,
    y
  );
  page.ctx.textAlign = 'left';
  y += 24;

  page.ctx.strokeStyle = '#d9d2c3';
  page.ctx.lineWidth = 2;
  page.ctx.beginPath();
  page.ctx.moveTo(MARGIN_X, y);
  page.ctx.lineTo(PAGE_W - MARGIN_X, y);
  page.ctx.stroke();
  y += 56;

  notesToExport.forEach((note, idx) => {
    if (idx > 0) {
      if (y + 220 > PAGE_H - MARGIN_BOTTOM) {
        newPage();
      } else {
        y += 32;
        page.ctx.strokeStyle = '#e6dfd1';
        page.ctx.lineWidth = 1.5;
        page.ctx.beginPath();
        page.ctx.moveTo(MARGIN_X, y);
        page.ctx.lineTo(PAGE_W - MARGIN_X, y);
        page.ctx.stroke();
        y += 52;
      }
    }

    // Meta line
    page.ctx.fillStyle = '#8b513d';
    page.ctx.font = '500 20px "DM Mono", "Noto Sans Bengali", monospace';
    page.ctx.fillText(
      `${note.tag.toUpperCase()}  ·  ${new Date(note.updated).toLocaleDateString()}`,
      MARGIN_X,
      y
    );
    y += 44;

    // Title
    page.ctx.fillStyle = '#1f201a';
    page.ctx.font = '600 42px "Playfair Display", "Noto Sans Bengali", serif';
    const titleLines = wrapText(
      page.ctx,
      note.title.trim() || 'শিরোনামহীন নোট',
      CONTENT_W
    );
    for (const line of titleLines) {
      if (y + 52 > PAGE_H - MARGIN_BOTTOM) newPage();
      page.ctx.fillText(line, MARGIN_X, y);
      y += 52;
    }

    y += 18;

    // Body
    page.ctx.fillStyle = '#2d2d26';
    page.ctx.font = '400 26px "DM Sans", "Noto Sans Bengali", sans-serif';
    const bodyLines = wrapText(
      page.ctx,
      note.body.trim() || '(খালি পৃষ্ঠা)',
      CONTENT_W
    );
    for (const line of bodyLines) {
      if (y + 42 > PAGE_H - MARGIN_BOTTOM) {
        newPage();
        page.ctx.fillStyle = '#2d2d26';
        page.ctx.font = '400 26px "DM Sans", "Noto Sans Bengali", sans-serif';
      }
      if (line !== '') {
        page.ctx.fillText(line, MARGIN_X, y);
      }
      y += 40;
    }
  });

  canvases.push(page.canvas);

  // Add page numbers at bottom
  const total = canvases.length;
  canvases.forEach((c, index) => {
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#7b7669';
    ctx.font = '400 19px "DM Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Page ${index + 1} / ${total}`, PAGE_W / 2, PAGE_H - 46);
    ctx.textAlign = 'left';
  });

  const jpegs = canvases.map((c) =>
    dataUrlToBytes(c.toDataURL('image/jpeg', 0.92))
  );
  const pdfBlob = buildPdfFromJpegs(jpegs);

  const url = URL.createObjectURL(pdfBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
