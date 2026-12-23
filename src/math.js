// Same maths as the 2D game: 25% plus, 25% minus, 50% gange, answer-first, never the same problem twice in a row.
export const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let last = '';
export function makeProblem(diff) {
  let ans, txt, n = 0;
  do { const op = ['add', 'sub', 'mul', 'mul'][Math.floor(Math.random() * 4)];
    if (op === 'add') { ans = rint(3, 8 + diff * 3); const a = rint(1, ans - 1); txt = a + ' + ' + (ans - a); }
    else if (op === 'sub') { ans = rint(0, 5 + diff * 2); const b = rint(1, 4 + diff); txt = (ans + b) + ' − ' + b; }
    else { const a = rint(1, Math.min(2 + diff, 10)), b = rint(1, Math.min(3 + diff, 10)); ans = a * b; txt = a + ' × ' + b; }
  } while (txt === last && ++n < 25);
  last = txt; return { txt, ans };
}
export function makeOptions(ans) { const s = new Set([ans]); let g = 0; while (s.size < 4 && g++ < 300) { const d = ans + rint(-4, 4) + (Math.random() < .2 ? rint(-8, 8) : 0); if (d >= 0 && d !== ans && Math.abs(d - ans) <= 12) s.add(d); } let k = 1; while (s.size < 4) { s.add(ans + k); k++; } return shuffle([...s]); }
