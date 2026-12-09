// Exact rationals and the small expression language used for stored answers and player input:
// integers, decimals, + - * /, parentheses, sqrt(...) or √, implicit multiplication ("3sqrt(5)").

const gcd = (a: number, b: number): number => {
  a = Math.abs(a); b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};

export class Q {
  readonly n: number;
  readonly d: number;
  constructor(n: number, d = 1) {
    if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || d === 0) throw new Error(`rational overflow or bad value: ${n}/${d}`);
    const g = gcd(n, d) || 1, s = d < 0 ? -1 : 1;
    this.n = (s * n) / g || 0;
    this.d = (s * d) / g;
  }
  static of(x: Q | number | string): Q {
    if (x instanceof Q) return x;
    if (typeof x === "number") return new Q(x);
    return evalQ(parse(x));
  }
  add(o: Q) { return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o: Q) { return this.add(o.neg()); }
  mul(o: Q) { return new Q(this.n * o.n, this.d * o.d); }
  div(o: Q) { if (!o.n) throw new Error("division by zero"); return new Q(this.n * o.d, this.d * o.n); }
  neg() { return new Q(-this.n, this.d); }
  isZero() { return this.n === 0; }
  eq(o: Q) { return this.n === o.n && this.d === o.d; }
  toNumber() { return this.n / this.d; }
  toString() { return this.d === 1 ? `${this.n}` : `${this.n}/${this.d}`; }
}

export type Ast =
  | { k: "num"; v: string }
  | { k: "neg"; a: Ast }
  | { k: "sqrt"; a: Ast }
  | { k: "bin"; op: "+" | "-" | "*" | "/"; a: Ast; b: Ast };

export function parse(src: string): Ast {
  const toks: string[] = [];
  const re = /\s*(\d+\.?\d*|\.\d+|sqrt|√|[-+*/()])/y;
  let m: RegExpExecArray | null;
  while (re.lastIndex < src.length && (m = re.exec(src))) toks.push(m[1]);
  if (re.lastIndex < src.trimEnd().length) throw new Error(`can't read "${src}"`);
  let i = 0;
  const peek = () => toks[i], next = () => toks[i++];
  const expect = (t: string) => { if (next() !== t) throw new Error(`expected "${t}" in "${src}"`); };
  const startsAtom = (t?: string) => t !== undefined && (/^[\d.]/.test(t) || t === "sqrt" || t === "√" || t === "(");
  const expr = (): Ast => {
    let a = term();
    while (peek() === "+" || peek() === "-") { const op = next() as "+" | "-"; a = { k: "bin", op, a, b: term() }; }
    return a;
  };
  const term = (): Ast => {
    let a = unary();
    for (;;) {
      if (peek() === "*" || peek() === "/") { const op = next() as "*" | "/"; a = { k: "bin", op, a, b: unary() }; }
      else if (startsAtom(peek())) a = { k: "bin", op: "*", a, b: atom() };
      else return a;
    }
  };
  const unary = (): Ast => (peek() === "-" ? (next(), { k: "neg", a: unary() }) : peek() === "+" ? (next(), unary()) : atom());
  const atom = (): Ast => {
    const t = next();
    if (t === undefined) throw new Error(`unexpected end of "${src}"`);
    if (/^[\d.]/.test(t)) return { k: "num", v: t };
    if (t === "sqrt") { expect("("); const a = expr(); expect(")"); return { k: "sqrt", a }; }
    if (t === "√") return { k: "sqrt", a: atom() };
    if (t === "(") { const a = expr(); expect(")"); return a; }
    throw new Error(`unexpected "${t}" in "${src}"`);
  };
  const ast = expr();
  if (i !== toks.length) throw new Error(`unexpected "${toks[i]}" in "${src}"`);
  return ast;
}

export function evalF(a: Ast): number {
  switch (a.k) {
    case "num": return parseFloat(a.v);
    case "neg": return -evalF(a.a);
    case "sqrt": return Math.sqrt(evalF(a.a));
    case "bin": {
      const x = evalF(a.a), y = evalF(a.b);
      return a.op === "+" ? x + y : a.op === "-" ? x - y : a.op === "*" ? x * y : x / y;
    }
  }
}

/** Exact value; throws on an irrational square root. */
export function evalQ(a: Ast): Q {
  switch (a.k) {
    case "num": {
      const [w, f = ""] = a.v.split(".");
      return new Q(parseInt(w + f || "0", 10), 10 ** f.length);
    }
    case "neg": return evalQ(a.a).neg();
    case "sqrt": {
      const q = evalQ(a.a), rn = Math.round(Math.sqrt(q.n)), rd = Math.round(Math.sqrt(q.d));
      if (q.n < 0 || rn * rn !== q.n || rd * rd !== q.d) throw new Error(`irrational: sqrt(${q})`);
      return new Q(rn, rd);
    }
    case "bin": {
      const x = evalQ(a.a), y = evalQ(a.b);
      return a.op === "+" ? x.add(y) : a.op === "-" ? x.sub(y) : a.op === "*" ? x.mul(y) : x.div(y);
    }
  }
}

export const num = (s: string | number | Q): number => (typeof s === "number" ? s : s instanceof Q ? s.toNumber() : evalF(parse(s)));

export function tex(a: Ast | string): string {
  if (typeof a === "string") a = parse(a);
  const wrap = (x: Ast) => (x.k === "bin" && (x.op === "+" || x.op === "-") ? `\\left(${tex(x)}\\right)` : tex(x));
  switch (a.k) {
    case "num": return a.v;
    case "neg": return `-${wrap(a.a)}`;
    case "sqrt": return `\\sqrt{${tex(a.a)}}`;
    case "bin":
      if (a.op === "/") return `\\frac{${tex(a.a)}}{${tex(a.b)}}`;
      if (a.op === "*") return `${wrap(a.a)}${a.b.k === "sqrt" ? "" : " \\cdot "}${wrap(a.b)}`;
      return `${tex(a.a)} ${a.op} ${a.b.k === "neg" ? `\\left(${tex(a.b)}\\right)` : tex(a.b)}`;
  }
}

/** v/|v| as exact strings in the notes' style: "-1/sqrt(5)", "4/(3*sqrt(5))", "2/3". */
export function unitStrings(v: Q[]): string[] {
  const n2 = v.reduce((s, x) => s.add(x.mul(x)), new Q(0));
  // |v| = sqrt(n2.n * n2.d) / n2.d = a*sqrt(b)/n2.d with b squarefree
  let a = 1, b = n2.n * n2.d;
  for (let f = 2; f * f <= b; f++) while (b % (f * f) === 0) { b /= f * f; a *= f; }
  return v.map((x) => {
    const c = x.mul(new Q(n2.d, a)); // entry = c / sqrt(b)
    if (b === 1 || c.isZero()) return c.toString();
    const s = c.n < 0 ? "-" : "", n = Math.abs(c.n);
    return c.d === 1 ? `${s}${n}/sqrt(${b})` : `${s}${n}/(${c.d}*sqrt(${b}))`;
  });
}

/** sqrt(q) for a rational q >= 0, simplified: "sqrt(14)", "2*sqrt(65)/5", "3/2". */
export function sqrtString(q: Q): string {
  if (q.n < 0) throw new Error("sqrtString: negative");
  let a = 1, b = q.n * q.d;
  for (let f = 2; f * f <= b; f++) while (b % (f * f) === 0) { b /= f * f; a *= f; }
  const c = new Q(a, q.d); // sqrt(q) = c * sqrt(b)
  if (b === 1 || c.isZero()) return c.toString();
  const head = c.n === 1 ? `sqrt(${b})` : `${c.n}*sqrt(${b})`;
  return c.d === 1 ? head : `${head}/${c.d}`;
}
