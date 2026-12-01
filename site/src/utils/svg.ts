import JSZip from 'jszip';
import type { IconItem } from '../types';

export function buildSvgString(
  icon: IconItem,
  options: { size?: number; color?: string; withDimensions?: boolean } = {},
): string {
  const { size = 32, color = 'currentColor', withDimensions = true } = options;
  const dims = withDimensions ? ` width="${size}" height="${size}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg"${dims} viewBox="${icon.viewBox}" fill="${color}">${icon.body}</svg>`;
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSvgFile(icon: IconItem, size: number, color: string) {
  const svg = buildSvgString(icon, { size, color, withDimensions: true });
  triggerDownload(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${icon.slug}.svg`);
}

export async function downloadPngFile(icon: IconItem, size: number, color: string) {
  const exportSize = Math.max(size * 2, 128);
  const resolvedColor = color === 'currentColor' ? '#0f172a' : color;
  const svg = buildSvgString(icon, { size: exportSize, color: resolvedColor, withDimensions: true });
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  await new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = exportSize;
      canvas.height = exportSize;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas 2D context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, exportSize, exportSize);
      canvas.toBlob((pngBlob) => {
        if (pngBlob) {
          triggerDownload(pngBlob, `${icon.slug}-${exportSize}px.png`);
        }
        URL.revokeObjectURL(url);
        resolve();
      }, 'image/png');
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

export async function downloadSvgZip(icons: IconItem[], size: number, color: string) {
  const zip = new JSZip();
  for (const icon of icons) {
    const svg = buildSvgString(icon, { size, color, withDimensions: true });
    zip.file(`${icon.slug}.svg`, svg + '\n');
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, `fpi-icons-fill-${icons.length}.zip`);
}
