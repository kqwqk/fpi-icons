import type { IconItem, IconStyle } from '../types';

export function buildSvgString(
  icon: IconItem,
  options: {
    size?: number;
    color?: string;
    style?: IconStyle;
    strokeWidth?: number;
    withDimensions?: boolean;
  } = {},
): string {
  const {
    size = 32,
    color = 'currentColor',
    style = 'fill',
    strokeWidth = 2.5,
    withDimensions = true,
  } = options;
  const dims = withDimensions ? ` width="${size}" height="${size}"` : '';
  const useLineStroke =
    style === 'line' && Boolean(icon.lineBody) && icon.lineRenderMode !== 'fill';
  if (useLineStroke) {
    return `<svg xmlns="http://www.w3.org/2000/svg"${dims} viewBox="${icon.viewBox}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${icon.lineBody}</svg>`;
  }
  const fillBody = style === 'line' && icon.lineBody ? icon.lineBody : icon.body;
  return `<svg xmlns="http://www.w3.org/2000/svg"${dims} viewBox="${icon.viewBox}" fill="${color}">${fillBody}</svg>`;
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

export function downloadSvgFile(
  icon: IconItem,
  size: number,
  color: string,
  style: IconStyle = 'fill',
  strokeWidth = 2.5,
) {
  const svg = buildSvgString(icon, { size, color, style, strokeWidth, withDimensions: true });
  const suffix = style === 'line' && icon.lineBody ? '-line' : '';
  triggerDownload(
    new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }),
    `${icon.slug}${suffix}.svg`,
  );
}

export async function downloadPngFile(
  icon: IconItem,
  size: number,
  color: string,
  style: IconStyle = 'fill',
  strokeWidth = 2.5,
) {
  const exportSize = Math.max(size * 2, 128);
  const resolvedColor = color === 'currentColor' ? '#0f172a' : color;
  const svg = buildSvgString(icon, {
    size: exportSize,
    color: resolvedColor,
    style,
    strokeWidth,
    withDimensions: true,
  });
  const suffix = style === 'line' && icon.lineBody ? '-line' : '';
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
          triggerDownload(pngBlob, `${icon.slug}${suffix}-${exportSize}px.png`);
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
