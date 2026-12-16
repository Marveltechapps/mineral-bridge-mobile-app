import { Linking, Platform, Share } from 'react-native';

function bytesToBase64(bytes: Uint8Array): string {
  const chunk = 0x8000;
  let bin = '';
  for (let i = 0; i < bytes.length; i += chunk) {
    const slice = bytes.subarray(i, i + chunk);
    bin += String.fromCharCode.apply(null, slice as unknown as number[]);
  }
  if (typeof globalThis.btoa === 'function') return globalThis.btoa(bin);
  const table = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < bin.length; i += 3) {
    const a = bin.charCodeAt(i);
    const b = i + 1 < bin.length ? bin.charCodeAt(i + 1) : 0;
    const c = i + 2 < bin.length ? bin.charCodeAt(i + 2) : 0;
    const tri = (a << 16) | (b << 8) | c;
    out += table[(tri >> 18) & 63] + table[(tri >> 12) & 63] + (i + 1 < bin.length ? table[(tri >> 6) & 63] : '=') + (i + 2 < bin.length ? table[tri & 63] : '=');
  }
  return out;
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  if (typeof FileReader !== 'undefined') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }
  const ab = await blob.arrayBuffer();
  return 'data:application/pdf;base64,' + bytesToBase64(new Uint8Array(ab));
}

/** Share a PDF blob via the OS sheet (data URL or platform-specific handling). */
export async function sharePdfBlob(blob: Blob, fileName: string): Promise<boolean> {
  const url = await blobToDataUrl(blob);
  try {
    const r = await Share.share(Platform.OS === 'ios' ? { url, title: fileName } : { message: fileName, url });
    return r.action !== Share.dismissedAction;
  } catch {
    try {
      await Linking.openURL(url);
      return true;
    } catch {
      return false;
    }
  }
}