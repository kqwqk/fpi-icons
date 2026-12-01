# fpi-icons-react

Monochrome React components for **FPI Icons** (420 fill icons, 208 line icons, React 18 & 19 compatible).

```tsx
import { Aquaculture, Home } from 'fpi-icons-react';
import { Aquaculture as AquacultureLine } from 'fpi-icons-react/line';

export function Example() {
  return (
    <>
      <Aquaculture size={24} className="text-blue-600" />
      <AquacultureLine size={24} strokeWidth={2} className="text-blue-600" />
    </>
  );
}
```
