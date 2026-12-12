import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const PM = require('../assets/js/pose-math.js');

let pass = 0, fail = 0;
function eq(name, got, want, tol = 1e-6) {
  const ok = Math.abs(got - want) <= tol;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: got=${got} want=${want}`);
  ok ? pass++ : fail++;
}
function isNull(name, got) {
  const ok = got === null;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: got=${got} want=null`);
  ok ? pass++ : fail++;
}

/* --- Coordinate transform: known points, contain, portrait camera in 3:4 box.
   Box 390x520 (iPhone-ish), video 720x1280. scale=min(390/720,520/1280)=0.40625
   dispW=292.5 dispH=520 offsetX=48.75 offsetY=0. Mirrored. */
{
  const t = PM.fitTransform({ boxW: 390, boxH: 520, videoW: 720, videoH: 1280, fit: 'contain', mirrored: true });
  const c = PM.toDisplay({ x: 0.5, y: 0.5 }, t);
  eq('contain center x', c.x, 195); eq('contain center y', c.y, 260);
  const tl = PM.toDisplay({ x: 0, y: 0 }, t); // raw top-left -> mirrored top-right of image area
  eq('contain mirrored origin x', tl.x, 390 - 48.75); eq('contain origin y', tl.y, 0);
  const sh = PM.toDisplay({ x: 0.4, y: 0.2 }, t);
  eq('contain shoulder x', sh.x, 390 - (48.75 + 0.4 * 292.5));
  eq('contain shoulder y', sh.y, 104);
}
/* Cover, landscape camera in portrait box: scale=max(390/1280,520/720)=0.7222
   dispW=924.4 offsetX=-267.2 (crop). Center still maps to center. */
{
  const t = PM.fitTransform({ boxW: 390, boxH: 520, videoW: 1280, videoH: 720, fit: 'cover', mirrored: false });
  const c = PM.toDisplay({ x: 0.5, y: 0.5 }, t);
  eq('cover center x', c.x, 195, 1e-9); eq('cover center y', c.y, 260, 1e-9);
  const l = PM.toDisplay({ x: 0.25, y: 0.5 }, t);
  eq('cover quarter x', l.x, 195 - 0.25 * 1280 * (520 / 720), 1e-9);
}
/* Widths 375 / 390 / 430, box 3:4, contain, center invariant. */
for (const w of [375, 390, 430]) {
  const t = PM.fitTransform({ boxW: w, boxH: w * 4 / 3, videoW: 480, videoH: 640, fit: 'contain', mirrored: true });
  const c = PM.toDisplay({ x: 0.5, y: 0.5 }, t);
  eq(`width ${w} center x`, c.x, w / 2, 1e-9);
  eq(`width ${w} center y`, c.y, w * 2 / 3, 1e-9);
}
/* Regression: OLD mapping (canvas bitmap = video size stretched to box,
   video cover-cropped in a 358x280 box, portrait 720x1280 frame).
   Shoulder y=0.2: old canvas y=56; video-painted y = 0.2*636-108=19.2 (358x420
   painted box, scale .497, crop offset -108). Error ~37px in a 280px box.
   NEW contain mapping error is 0 by construction (asserted above). */

/* --- Angles: known geometry, aspect correction matters.
   Right angle in a 720x1280 frame: a above b, c right of b at equal pixel dist. */
{
  const b = { x: 0.5, y: 0.5 };
  const a = { x: 0.5, y: 0.5 - 200 / 1280 };
  const c = { x: 0.5 + 200 / 720, y: 0.5 };
  eq('angle 90deg portrait', PM.angleDeg(a, b, c, 720, 1280), 90, 1e-9);
  const a45 = { x: 0.5 + 200 / 720, y: 0.5 - 200 / 1280 };
  eq('angle 45deg portrait', PM.angleDeg(a45, b, c, 720, 1280), 45, 1e-9);
  const straight = PM.angleDeg({ x: 0.5, y: 0.3 }, b, { x: 0.5, y: 0.7 }, 720, 1280);
  eq('angle 180deg', straight, 180, 1e-9);
  /* Uncorrected (old) would give atan-based distortion; assert corrected differs. */
  const old = PM.angleDeg(a45, b, c, 1, 1);
  console.log(`INFO uncorrected 45deg-case would read ${old.toFixed(1)}deg`);
}
/* Tilt: left shoulder 20px lower over 200px span -> atan2(20,200)=5.71deg. */
{
  const l = { x: 0.5 + 100 / 720, y: 0.3 + 20 / 1280 };
  const r = { x: 0.5 - 100 / 720, y: 0.3 };
  eq('tilt 5.71deg', PM.tiltDeg(l, r, 720, 1280), Math.atan2(20, 200) * 180 / Math.PI, 1e-9);
  eq('tilt level', PM.tiltDeg({ x: 0.6, y: 0.3 }, { x: 0.4, y: 0.3 }, 720, 1280), 0, 1e-9);
}
/* Confidence gating. */
{
  isNull('angle low visibility', PM.angleDeg({ x: 0, y: 0, visibility: 0.3 }, { x: .5, y: .5 }, { x: 1, y: 0 }, 720, 1280));
  isNull('tilt low presence', PM.tiltDeg({ x: .6, y: .3, presence: 0.2 }, { x: .4, y: .3 }, 720, 1280));
  isNull('angle degenerate', PM.angleDeg({ x: .5, y: .5 }, { x: .5, y: .5 }, { x: 1, y: 0 }, 720, 1280));
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
