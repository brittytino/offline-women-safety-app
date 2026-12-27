/** Evaluates "12+3×4" with normal precedence. Returns null on a malformed sum. */
export function calculate(expr: string): number | null {
  const t = expr.match(/\d+\.?\d*|\.\d+|[+\-×÷]/g);
  if (!t || t.join("") !== expr) return null;
  if (t[0] === "-") t.unshift("0");
  if (t.length % 2 === 0) return null;
  const sums: number[] = [];
  let acc = 0;
  for (let i = 0; i < t.length; i += 2) {
    const n = Number(t[i]);
    const op = i === 0 ? "+" : t[i - 1];
    if (Number.isNaN(n)) return null;
    if (op === "×") acc *= n;
    else if (op === "÷") acc /= n;
    else if (op === "+" || op === "-") { sums.push(acc); acc = op === "-" ? -n : n; }
    else return null;
  }
  const r = sums.reduce((a, b) => a + b, 0) + acc;
  return Number.isFinite(r) ? Number(r.toPrecision(12)) : null;
}
