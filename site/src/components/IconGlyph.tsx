import type { IconItem, IconStyle } from '../types';

interface IconGlyphProps {
  icon: IconItem;
  size?: number;
  color?: string;
  style?: IconStyle;
  strokeWidth?: number;
}

export function IconGlyph({
  icon,
  size = 24,
  color = 'currentColor',
  style = 'fill',
  strokeWidth = 2.5,
}: IconGlyphProps) {
  const useLineStroke =
    style === 'line' && Boolean(icon.lineBody) && icon.lineRenderMode !== 'fill';
  const fillBody = style === 'line' && icon.lineBody ? icon.lineBody : icon.body;

  if (useLineStroke) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox={icon.viewBox}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: icon.lineBody || '' }}
      />
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={icon.viewBox}
      fill={color}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: fillBody }}
    />
  );
}
