const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export const ANDROID_ZIP_FILENAME = 'edappadi-express-android-capacitor.zip';

export interface ZipDownloadInfo {
  available: boolean;
  filename: string;
  sizeBytes: number;
  sizeLabel: string;
}

export interface PreparedZipArtifact {
  filename: string;
  sizeBytes: number;
  sizeLabel: string;
  blob: Blob;
  blobUrl: string;
  file: File;
  canNativeShare: boolean;
}

export type PrepareZipResult =
  | { ok: true; artifact: PreparedZipArtifact }
  | { ok: false; error: string };

export async function fetchAndroidZipInfo(): Promise<ZipDownloadInfo | null> {
  try {
    const res = await fetch(`${API_BASE}/api/download/android-project/info`, {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return (await res.json()) as ZipDownloadInfo;
  } catch {
    return null;
  }
}

export function triggerBlobAnchorDownload(blobUrl: string, filename = ANDROID_ZIP_FILENAME): void {
  const anchor = document.createElement('a');
  anchor.href = blobUrl;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export async function sharePreparedZip(
  artifact: PreparedZipArtifact
): Promise<{ ok: boolean; cancelled?: boolean; error?: string }> {
  try {
    if (typeof navigator.share !== 'function') {
      return { ok: false, error: 'Native file sharing is not supported in this browser.' };
    }
    await navigator.share({
      title: 'EDAPPADI EXPRESS Android Project ZIP',
      text: 'Complete Capacitor Android Gradle project & source code for EDAPPADI EXPRESS.',
      files: [artifact.file],
    });
    return { ok: true };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, cancelled: true };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to open Android Share sheet.',
    };
  }
}

export async function prepareAndroidProjectZip(
  onProgress?: (percent: number) => void
): Promise<PrepareZipResult> {
  try {
    const res = await fetch(`${API_BASE}/api/download/android-project`, {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/zip, application/octet-stream' },
    });

    if (!res.ok) {
      return { ok: false, error: `Download failed with status ${res.status}.` };
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('text/html')) {
      return {
        ok: false,
        error:
          'Preview session check interrupted the transfer. Open the app in a new tab or use AI Studio Download in the top toolbar.',
      };
    }

    const totalBytes = Number(res.headers.get('content-length') || 0);
    let bytes: Uint8Array;

    if (res.body && typeof res.body.getReader === 'function') {
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          if (totalBytes > 0 && onProgress) {
            onProgress(Math.min(99, Math.round((received / totalBytes) * 100)));
          }
        }
      }

      bytes = new Uint8Array(received);
      let offset = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
      }
    } else {
      bytes = new Uint8Array(await res.arrayBuffer());
    }

    // Verify authentic ZIP magic header bytes: 'P' (0x50), 'K' (0x4B)
    if (bytes.byteLength < 64 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
      return {
        ok: false,
        error: 'Received data was not a valid ZIP archive. Please retry.',
      };
    }

    onProgress?.(100);

    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/zip' });
    const blobUrl = URL.createObjectURL(blob);
    const file = new File([blob], ANDROID_ZIP_FILENAME, { type: 'application/zip' });

    let canNativeShare = false;
    try {
      canNativeShare =
        typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
    } catch {
      canNativeShare = false;
    }

    // Attempt immediate download (works immediately on desktop & fast connections)
    triggerBlobAnchorDownload(blobUrl, ANDROID_ZIP_FILENAME);

    return {
      ok: true,
      artifact: {
        filename: ANDROID_ZIP_FILENAME,
        sizeBytes: bytes.byteLength,
        sizeLabel: `${(bytes.byteLength / (1024 * 1024)).toFixed(1)} MB`,
        blob,
        blobUrl,
        file,
        canNativeShare,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to prepare ZIP archive.',
    };
  }
}
