import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Unable to convert file'));
    reader.readAsDataURL(blob);
  });
}

export async function exportBlobFile(
  blob: Blob,
  filename: string,
  shareTitle?: string
): Promise<'native-saved' | 'web'> {
  if (Capacitor.isNativePlatform()) {
    const base64Data = await blobToBase64(blob);

    // Save a permanent copy into Documents/KAGOZ/ on Android
    try {
      const perm = await Filesystem.checkPermissions();
      if (perm.publicStorage !== 'granted') {
        await Filesystem.requestPermissions();
      }
      await Filesystem.writeFile({
        path: `KAGOZ/${filename}`,
        data: base64Data,
        directory: Directory.Documents,
        recursive: true,
      });
    } catch {
      // Documents write may fail on restricted older devices; cache + Share handles export below
    }

    // Also save to Cache and open Android Share/Save sheet so user can open/save anywhere immediately
    const cached = await Filesystem.writeFile({
      path: filename,
      data: base64Data,
      directory: Directory.Cache,
      recursive: true,
    });

    try {
      await Share.share({
        title: shareTitle || filename,
        url: cached.uri,
        dialogTitle: shareTitle || filename,
      });
    } catch {
      // User dismissed share sheet; file is already saved in Documents/KAGOZ
    }

    return 'native-saved';
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'web';
}
