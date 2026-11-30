/**
 * Deterministic trigonometry for the kitchen simulation (plan v5, V1). `Math.sin`, `Math.cos`, `Math.atan2` and `Math.hypot` may round
 * differently in V8, SpiderMonkey and JavaScriptCore, which would let one recorded shift replay to two scores. These use only + - * /,
 * `Math.sqrt` and `Math.round`, which IEEE 754 and ECMAScript fix exactly, so every engine gets the same bits. Accurate to about 1e-7
 * (sin, cos) and 1e-5 radians (atan2): far finer than a chef can turn.
 */
const PI = Math.PI, HALF = PI / 2, TAU = PI * 2;
/** sin on [-pi/2, pi/2]: a Taylor polynomial to x^13. */
const sinCore = (x: number): number => { const x2 = x * x; return x * (1 + x2 * (-1 / 6 + x2 * (1 / 120 + x2 * (-1 / 5040 + x2 * (1 / 362880 + x2 * (-1 / 39916800 + x2 / 6227020800)))))); };
export function dsin(x: number): number {
  let r = x - TAU * Math.round(x / TAU); // now in [-pi, pi]
  if (r > HALF) r = PI - r; else if (r < -HALF) r = -PI - r;
  return sinCore(r);
}
export const dcos = (x: number): number => dsin(x + HALF);
export function datan2(y: number, x: number): number {
  const ax = x < 0 ? -x : x, ay = y < 0 ? -y : y, hi = ax > ay ? ax : ay, lo = ax > ay ? ay : ax;
  if (hi === 0) return 0;
  // atan on [0, 1] by argument halving then a short series: atan(a) = 2 atan(a / (1 + sqrt(1 + a^2))).
  const a = lo / hi, h = a / (1 + Math.sqrt(1 + a * a)), h2 = h * h;
  let r = 2 * h * (1 + h2 * (-1 / 3 + h2 * (1 / 5 + h2 * (-1 / 7 + h2 * (1 / 9 + h2 * (-1 / 11))))));
  if (ay > ax) r = HALF - r;
  if (x < 0) r = PI - r;
  return y < 0 ? -r : r;
}
export const dhypot = (x: number, y: number): number => Math.sqrt(x * x + y * y);
