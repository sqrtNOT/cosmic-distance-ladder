// Self-check for the measurement model: run with `node tests/check.mjs`.
// The modern readings must reproduce the modern values, and the geometry must agree with itself.
import { readFileSync } from "node:fs";
import vm from "node:vm";
const src = readFileSync(new URL("../js/ladder.js", import.meta.url), "utf8");
const ctx = vm.createContext({ console, Math });
vm.runInContext(src + "\n;globalThis.__=({chain,compute,MODERN,HIST,TRUE,T0,ALEX_SHADOW,TROPIC_OFF,ALEX_LL,SYENE_LL,AU,PC,RE,READS,bestFit,cephMess,snChi});", ctx);
const L = ctx.__;
let fails = 0;
const near = (name, got, want, tol) => {
  const ok = Math.abs(got / want - 1) <= tol;
  if (!ok) fails++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}: ${got.toPrecision(6)} vs ${want.toPrecision(6)} (±${(tol * 100).toFixed(2)}%)`);
};
const truthy = (name, ok) => { if (!ok) fails++; console.log(`${ok ? "ok  " : "FAIL"} ${name}`); };
const noReads = { shadow: [], pMoon: [], pMars: [], pStar: [] };

const m = L.compute(L.MODERN, noReads);
near("Earth radius (modern readings)", m.R, 6.371e6, 0.002);
near("Moon distance", m.moon, 3.844e8, 0.005);
near("Astronomical Unit", m.au, L.AU, 0.002);
near("61 Cygni (Gaia 286.0 mas)", m.star, 1000 / 286.0 * L.PC, 0.003);
near("Andromeda (≈765 kpc)", m.m31, 765e3 * L.PC, 0.04);
near("Supernova host at z = 0.1 (410 to 445 Mpc)", m.sn, 428e6 * L.PC, 0.05);
near("Least-squares H0 with modern calibration", m.H0, 70, 0.02);
near("Modern readings reproduce TRUE exactly", m.R, L.TRUE.R, 1e-12);

// Eratosthenes' geometry: the shadow in the instrument is the real one, and the preset is read off it
near("Modern shadow reading = real Alexandria shadow", L.MODERN.shadow, L.ALEX_SHADOW, 0.001);
near("Shadow angle = latitude gap + tropic offset (13.11 cm is rounded)", m.theta + L.TROPIC_OFF, L.ALEX_LL[0] - 23.73, 2e-4);
near("Eratosthenes' 1/50 of a circle", L.chain(L.HIST).theta, 7.2, 0.002);

// error bars come from the readings
const e1 = L.compute(L.MODERN, noReads).own.star;
const e2 = L.compute(L.MODERN, { ...noReads, pStar: [284, 286, 288, 286, 285, 287] }).own.star;
truthy(`repeated readings shrink the parallax error bar (${(e1 * 100).toFixed(1)}% → ${(e2 * 100).toFixed(1)}%)`, e2 < e1);
const r1 = L.compute({ ...L.MODERN, radar: true }, noReads);
truthy("radar AU removes the inherited Earth-radius error", r1.err.au < 1e-6 && r1.err.star < m.err.star);
const r2 = L.compute({ ...L.MODERN, maser: true }, noReads);
truthy("maser anchor cuts the Cepheid error", r2.err.m31 < m.err.m31);
const bad = L.compute({ ...L.MODERN, H0fit: 120 }, noReads);
truthy("a badly placed Hubble line gets a bigger error bar", bad.own.H0 > m.own.H0);
const share = m.budget.reduce((a, b) => a + b[1], 0);
near("error budget shares add up to 1", share, 1, 1e-9);
truthy("clean Cepheid fold at the true period", L.cephMess(31.4) < L.cephMess(29));
truthy("supernova template fits at the true values", L.snChi(18.86, 1.1) < 2);

console.log(fails ? `\n${fails} check(s) failed` : "\nall checks passed");
process.exit(fails ? 1 : 0);
