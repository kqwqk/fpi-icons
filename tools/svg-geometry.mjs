const TOKEN_RE = /[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g;

function arcToPoints(x1, y1, rx, ry, phiDeg, fa, fs, x2, y2, steps = 12) {
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  if (rx === 0 || ry === 0 || (x1 === x2 && y1 === y2)) {
    return [[x2, y2]];
  }
  const phi = ((phiDeg % 360) * Math.PI) / 180;
  const cosP = Math.cos(phi);
  const sinP = Math.sin(phi);
  const dx2 = (x1 - x2) / 2;
  const dy2 = (y1 - y2) / 2;
  const x1p = cosP * dx2 + sinP * dy2;
  const y1p = -sinP * dx2 + cosP * dy2;
  const lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lam > 1) {
    const s = Math.sqrt(lam);
    rx *= s;
    ry *= s;
  }
  const num = Math.max(0, rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p);
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  let coef = den > 1e-12 ? Math.sqrt(num / den) : 0;
  if (fa === fs) coef = -coef;
  const cxp = coef * ((rx * y1p) / ry);
  const cyp = coef * ((-ry * x1p) / rx);
  const cx = cosP * cxp - sinP * cyp + (x1 + x2) / 2;
  const cy = sinP * cxp + cosP * cyp + (y1 + y2) / 2;

  const vecAng = (ux, uy, vx, vy) => {
    const dot = ux * vx + uy * vy;
    const norm = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    let ang = norm > 1e-12 ? Math.acos(Math.max(-1, Math.min(1, dot / norm))) : 0;
    if (ux * vy - uy * vx < 0) ang = -ang;
    return ang;
  };

  const ux = (x1p - cxp) / rx;
  const uy = (y1p - cyp) / ry;
  const vx = (-x1p - cxp) / rx;
  const vy = (-y1p - cyp) / ry;
  const theta1 = vecAng(1, 0, ux, uy);
  let dtheta = vecAng(ux, uy, vx, vy);
  if (!fs && dtheta > 0) dtheta -= 2 * Math.PI;
  else if (fs && dtheta < 0) dtheta += 2 * Math.PI;

  const pts = [];
  for (let k = 1; k <= steps; k++) {
    const t = theta1 + dtheta * (k / steps);
    const ct = Math.cos(t);
    const st = Math.sin(t);
    pts.push([cosP * rx * ct - sinP * ry * st + cx, sinP * rx * ct + cosP * ry * st + cy]);
  }
  return pts;
}

function samplePath(d, points) {
  const tokens = d.match(TOKEN_RE) || [];
  let i = 0;
  const n = tokens.length;
  let cmd = null;
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let lastCtrl = null;
  let cmdCount = 0;

  const isCmd = (t) => t.length === 1 && ((t >= 'A' && t <= 'Z') || (t >= 'a' && t <= 'z'));

  while (i < n) {
    if (isCmd(tokens[i])) {
      cmd = tokens[i++];
    } else if (!cmd) {
      break;
    }

    const uc = cmd.toUpperCase();
    const rel = cmd >= 'a' && cmd <= 'z';
    cmdCount += 1;

    if (uc === 'M') {
      let x = parseFloat(tokens[i++]);
      let y = parseFloat(tokens[i++]);
      if (rel) {
        x += cx;
        y += cy;
      }
      cx = sx = x;
      cy = sy = y;
      points.push([cx, cy]);
      lastCtrl = null;
      cmd = rel ? 'l' : 'L';
    } else if (uc === 'L') {
      let x = parseFloat(tokens[i++]);
      let y = parseFloat(tokens[i++]);
      if (rel) {
        x += cx;
        y += cy;
      }
      cx = x;
      cy = y;
      points.push([cx, cy]);
      lastCtrl = null;
    } else if (uc === 'H') {
      let x = parseFloat(tokens[i++]);
      if (rel) x += cx;
      cx = x;
      points.push([cx, cy]);
      lastCtrl = null;
    } else if (uc === 'V') {
      let y = parseFloat(tokens[i++]);
      if (rel) y += cy;
      cy = y;
      points.push([cx, cy]);
      lastCtrl = null;
    } else if (uc === 'C') {
      let x1 = parseFloat(tokens[i++]);
      let y1 = parseFloat(tokens[i++]);
      let x2 = parseFloat(tokens[i++]);
      let y2 = parseFloat(tokens[i++]);
      let x = parseFloat(tokens[i++]);
      let y = parseFloat(tokens[i++]);
      if (rel) {
        x1 += cx;
        y1 += cy;
        x2 += cx;
        y2 += cy;
        x += cx;
        y += cy;
      }
      const x0 = cx;
      const y0 = cy;
      for (let k = 1; k <= 8; k++) {
        const t = k / 8;
        const mt = 1 - t;
        points.push([
          mt ** 3 * x0 + 3 * mt ** 2 * t * x1 + 3 * mt * t ** 2 * x2 + t ** 3 * x,
          mt ** 3 * y0 + 3 * mt ** 2 * t * y1 + 3 * mt * t ** 2 * y2 + t ** 3 * y,
        ]);
      }
      lastCtrl = [x2, y2];
      cx = x;
      cy = y;
    } else if (uc === 'S') {
      let x2 = parseFloat(tokens[i++]);
      let y2 = parseFloat(tokens[i++]);
      let x = parseFloat(tokens[i++]);
      let y = parseFloat(tokens[i++]);
      if (rel) {
        x2 += cx;
        y2 += cy;
        x += cx;
        y += cy;
      }
      const x0 = cx;
      const y0 = cy;
      const [x1, y1] = lastCtrl ? [2 * cx - lastCtrl[0], 2 * cy - lastCtrl[1]] : [cx, cy];
      for (let k = 1; k <= 8; k++) {
        const t = k / 8;
        const mt = 1 - t;
        points.push([
          mt ** 3 * x0 + 3 * mt ** 2 * t * x1 + 3 * mt * t ** 2 * x2 + t ** 3 * x,
          mt ** 3 * y0 + 3 * mt ** 2 * t * y1 + 3 * mt * t ** 2 * y2 + t ** 3 * y,
        ]);
      }
      lastCtrl = [x2, y2];
      cx = x;
      cy = y;
    } else if (uc === 'Q') {
      let x1 = parseFloat(tokens[i++]);
      let y1 = parseFloat(tokens[i++]);
      let x = parseFloat(tokens[i++]);
      let y = parseFloat(tokens[i++]);
      if (rel) {
        x1 += cx;
        y1 += cy;
        x += cx;
        y += cy;
      }
      const x0 = cx;
      const y0 = cy;
      for (let k = 1; k <= 6; k++) {
        const t = k / 6;
        const mt = 1 - t;
        points.push([
          mt ** 2 * x0 + 2 * mt * t * x1 + t ** 2 * x,
          mt ** 2 * y0 + 2 * mt * t * y1 + t ** 2 * y,
        ]);
      }
      lastCtrl = [x1, y1];
      cx = x;
      cy = y;
    } else if (uc === 'T') {
      let x = parseFloat(tokens[i++]);
      let y = parseFloat(tokens[i++]);
      if (rel) {
        x += cx;
        y += cy;
      }
      const x0 = cx;
      const y0 = cy;
      const [x1, y1] = lastCtrl ? [2 * cx - lastCtrl[0], 2 * cy - lastCtrl[1]] : [cx, cy];
      for (let k = 1; k <= 6; k++) {
        const t = k / 6;
        const mt = 1 - t;
        points.push([
          mt ** 2 * x0 + 2 * mt * t * x1 + t ** 2 * x,
          mt ** 2 * y0 + 2 * mt * t * y1 + t ** 2 * y,
        ]);
      }
      lastCtrl = [x1, y1];
      cx = x;
      cy = y;
    } else if (uc === 'A') {
      const rx = parseFloat(tokens[i++]);
      const ry = parseFloat(tokens[i++]);
      const phi = parseFloat(tokens[i++]);
      const fa = parseInt(tokens[i++], 10);
      const fs = parseInt(tokens[i++], 10);
      let x = parseFloat(tokens[i++]);
      let y = parseFloat(tokens[i++]);
      if (rel) {
        x += cx;
        y += cy;
      }
      for (const pt of arcToPoints(cx, cy, rx, ry, phi, fa, fs, x, y)) {
        points.push(pt);
      }
      cx = x;
      cy = y;
      lastCtrl = null;
    } else if (uc === 'Z') {
      cx = sx;
      cy = sy;
      lastCtrl = null;
    } else {
      break;
    }
  }
  return cmdCount;
}

export function measureSvgGeometry(svgText) {
  const points = [];
  let cmdCount = 0;
  const pathRegex = /<path\b[^>]*\bd="([^"]+)"[^>]*\/?>/gi;
  let m;
  while ((m = pathRegex.exec(svgText)) !== null) {
    cmdCount += samplePath(m[1], points);
  }
  if (points.length === 0) {
    return null;
  }

  let minx = Infinity;
  let maxx = -Infinity;
  let miny = Infinity;
  let maxy = -Infinity;
  for (const [x, y] of points) {
    if (x < minx) minx = x;
    if (x > maxx) maxx = x;
    if (y < miny) miny = y;
    if (y > maxy) maxy = y;
  }

  const width = maxx - minx;
  const height = maxy - miny;
  const maxDim = Math.max(width, height);
  const minMargin = Math.min(minx, miny, 32 - maxx, 32 - maxy);
  const bboxCx = (minx + maxx) / 2;
  const bboxCy = (miny + maxy) / 2;
  const bboxOffset = Math.hypot(bboxCx - 16, bboxCy - 16);

  return {
    minx,
    maxx,
    miny,
    maxy,
    width,
    height,
    maxDim,
    minMargin,
    bboxCx,
    bboxCy,
    bboxOffset,
    cmdCount,
  };
}
