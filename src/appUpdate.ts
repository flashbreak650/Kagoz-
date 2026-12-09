import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

const GITHUB_REPO = 'flashbreak650/Kagoz-';
const DISMISSED_TAG_KEY = 'kagoz.dismissedUpdateTag';

export const APP_VERSION = import.meta.env.VITE_APP_VERSION || '1.6.0';
export const CURRENT_RELEASE_TAG =
  import.meta.env.VITE_RELEASE_TAG || `v${APP_VERSION}`;

export interface AppReleaseInfo {
  tagName: string;
  releaseName: string;
  notes: string[];
  publishedAt: string;
  htmlUrl: string;
  apkUrl: string;
  apkSizeLabel: string;
}

export function parseVersionTuple(tag: string): number[] {
  const cleaned = tag.trim().replace(/^v/i, '');
  const parts = cleaned.split(/[^0-9]+/).filter(Boolean);
  if (parts.length === 0) return [0];
  return parts.map((n) => Number.parseInt(n, 10) || 0);
}

export function compareReleaseTags(candidateTag: string, currentTag: string): number {
  const a = parseVersionTuple(candidateTag);
  const b = parseVersionTuple(currentTag);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    const va = a[i] ?? 0;
    const vb = b[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export function getDismissedUpdateTag(): string {
  try {
    return localStorage.getItem(DISMISSED_TAG_KEY) || '';
  } catch {
    return '';
  }
}

export function setDismissedUpdateTag(tag: string): void {
  try {
    localStorage.setItem(DISMISSED_TAG_KEY, tag);
  } catch {
    // ignore
  }
}

function formatSizeMb(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function parseReleaseBody(body: unknown): string[] {
  if (typeof body !== 'string' || !body.trim()) {
    return ['নতুন আপডেট ও কার্যকারিতা উন্নত করা হয়েছে।'];
  }
  return body
    .split('\n')
    .map((line) => line.replace(/^\s*[-*•#]+\s*/, '').trim())
    .filter((line) => line.length > 0);
}

export async function fetchLatestRelease(
  ignoreDismissed = false
): Promise<{
  hasUpdate: boolean;
  release: AppReleaseInfo | null;
}> {
  const endpoint = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
  const res = await fetch(endpoint, {
    headers: {
      Accept: 'application/vnd.github+json',
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    tag_name?: string;
    name?: string;
    body?: string;
    published_at?: string;
    html_url?: string;
    assets?: Array<{
      name?: string;
      size?: number;
      browser_download_url?: string;
    }>;
  };

  const tagName = typeof data.tag_name === 'string' ? data.tag_name.trim() : '';
  if (!tagName) {
    return { hasUpdate: false, release: null };
  }

  const isNewer = compareReleaseTags(tagName, CURRENT_RELEASE_TAG) > 0;
  if (!isNewer) {
    return { hasUpdate: false, release: null };
  }

  if (!ignoreDismissed && getDismissedUpdateTag() === tagName) {
    return { hasUpdate: false, release: null };
  }

  const apkAsset = Array.isArray(data.assets)
    ? data.assets.find(
        (a) =>
          typeof a.name === 'string' &&
          a.name.toLowerCase().endsWith('.apk') &&
          typeof a.browser_download_url === 'string'
      )
    : undefined;

  const htmlUrl =
    typeof data.html_url === 'string'
      ? data.html_url
      : `https://github.com/${GITHUB_REPO}/releases/latest`;

  return {
    hasUpdate: true,
    release: {
      tagName,
      releaseName:
        typeof data.name === 'string' && data.name.trim()
          ? data.name.trim()
          : `KAGOZ ${tagName}`,
      notes: parseReleaseBody(data.body),
      publishedAt:
        typeof data.published_at === 'string'
          ? new Date(data.published_at).toLocaleDateString()
          : '',
      htmlUrl,
      apkUrl: apkAsset?.browser_download_url || htmlUrl,
      apkSizeLabel: formatSizeMb(apkAsset?.size),
    },
  };
}

export async function openUpdateDownload(url: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Browser.open({ url });
    return;
  }
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
}
