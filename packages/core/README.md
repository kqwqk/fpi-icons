# fpi-icons

Core JavaScript API and `<fpi-icon>` Web Component for **FPI Icons** (420 fill icons, 104 line icons).

```js
import { createIcon, Aquaculture } from 'fpi-icons';
import { Aquaculture as AquacultureLine } from 'fpi-icons/line';
document.body.append(createIcon(Aquaculture, { size: 24 }));
document.body.append(createIcon(AquacultureLine, { size: 24, strokeWidth: 2 }));
```
