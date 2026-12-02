export interface CompressedImageResult {
  dataUrl: string;
  sizeKb: number;
  width: number;
  height: number;
}

function estimateBase64Kb(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64Len = commaIdx >= 0 ? dataUrl.length - commaIdx - 1 : dataUrl.length;
  return Math.max(1, Math.round((base64Len * 3) / 4 / 1024));
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to decode image for compression.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses an uploaded File or image URL to a JPEG Base64 data URL with
 * width capped at maxWidth (default 800px) for fast Google Apps Script / Drive upload.
 */
export async function compressImageToDataUrl(
  source: File | string,
  maxWidth = 800,
  quality = 0.78
): Promise<CompressedImageResult> {
  const rawSrc = typeof source === 'string' ? source : await readFileAsDataUrl(source);
  const img = await loadImageElement(rawSrc);

  const origWidth = img.naturalWidth || img.width || maxWidth;
  const origHeight = img.naturalHeight || img.height || maxWidth;

  const scale = origWidth > maxWidth ? maxWidth / origWidth : 1;
  const targetWidth = Math.max(1, Math.round(origWidth * scale));
  const targetHeight = Math.max(1, Math.round(origHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      dataUrl: rawSrc,
      sizeKb: estimateBase64Kb(rawSrc),
      width: origWidth,
      height: origHeight,
    };
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
  return {
    dataUrl: compressedDataUrl,
    sizeKb: estimateBase64Kb(compressedDataUrl),
    width: targetWidth,
    height: targetHeight,
  };
}
