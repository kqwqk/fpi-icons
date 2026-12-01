import type { IconItem } from '../types';

interface IconGlyphProps {
  icon: IconItem;
  size?: number;
  color?: string;
}

export function IconGlyph({ icon, size = 24, color = 'currentColor' }: IconGlyphProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={icon.viewBox}
      fill={color}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: icon.body }}
    />
  );
}
