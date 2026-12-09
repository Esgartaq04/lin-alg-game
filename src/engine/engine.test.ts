import { describe, expect, it } from "vitest";
import { Q, evalQ, num, parse, tex, unitStrings } from "./num.ts";
import { eigenvalues, mat, matmul, nullspace, vec } from "./linalg.ts";
import { grade } from "./check.ts";
import { orthodiag } from "./generators.ts";

describe("numbers", () => {
  it("parses stored answers and player input", () => {
    expect(num("4/(3*sqrt(5))")).toBeCloseTo(4 / (3 * Math.sqrt(5)));
    expect(num("-1/2")).toBe(-0.5);
    expect(num("3sqrt(5)")).toBeCloseTo(3 * Math.sqrt(5));
    expect(num("√2/2")).toBeCloseTo(Math.SQRT1_2);
    expect(evalQ(parse("0.25 + 1/4")).toString()).toBe("1/2");
    expect(() => parse("2 +")).toThrow();
    expect(() => parse("x")).toThrow();
  });
  it("renders TeX", () => {
    expect(tex("-1/sqrt(5)")).toBe("\\frac{-1}{\\sqrt{5}}");
    expect(tex("4/(3*sqrt(5))")).toBe("\\frac{4}{3\\sqrt{5}}");
  });
  it("writes unit vectors like the notes", () => {
    expect(unitStrings(vec(["-1", "-1/2", "1"]))).toEqual(["-2/3", "-1/3", "2/3"]);
    expect(unitStrings(vec(["4/5", "2/5", "1"]))).toEqual(["4/(3*sqrt(5))", "2/(3*sqrt(5))", "5/(3*sqrt(5))"]);
    expect(unitStrings(vec(["-1/2", "1", "0"]))).toEqual(["-1/sqrt(5)", "2/sqrt(5)", "0"]);
  });
});

describe("linear algebra", () => {
  const A = mat([["3", "-2", "4"], ["-2", "6", "2"], ["4", "2", "3"]]);
  it("eigenvalues of the 13-1 example", () => expect(eigenvalues(A).map(String)).toEqual(["-2", "7", "7"]));
  it("null space vectors really are in the null space", () => {
    const B = mat([[1, 2, 0, -1], [2, 4, 1, 1], [0, 0, 1, 3]]);
    const N = nullspace(B);
    expect(N).toHaveLength(2);
    for (const v of N) expect(matmul(B, v.map((x) => [x])).flat().every((x) => x.isZero())).toBe(true);
  });
  it("throws on non-rational eigenvalues instead of guessing", () => expect(() => eigenvalues(mat([[0, 2], [1, 0]]))).toThrow());
});

describe("grading", () => {
  const given = { A: [["3", "-2", "4"], ["-2", "6", "2"], ["4", "2", "3"]] };
  const space7 = { op: "eigenspace", A: "$A", lambda: "7" };
  it("accepts any basis of the eigenspace, rejects dependent or outside ones", () => {
    const q = { type: "vectors", answer: null, check: { kind: "basis-of" as const, space: space7 } };
    expect(grade(q, [["-1/2", "1", "0"], ["1", "0", "1"]], undefined, given)).toBe(true);
    expect(grade(q, [["-1", "2", "0"], ["0", "2", "1"]], undefined, given)).toBe(true); // other basis of the same plane
    expect(grade(q, [["-1/2", "1", "0"], ["-1", "2", "0"]], undefined, given)).toBe(false);
    expect(grade(q, [["1", "0", "0"], ["1", "0", "1"]], undefined, given)).toBe(false);
    expect(grade(q, [["-1/2", "1", "0"]], undefined, given)).toBe(false);
  });
  it("accepts decimals within tolerance, eigenvalues in any order, garbage as wrong", () => {
    expect(grade({ type: "vector", answer: ["-2/3", "-1/3", "2/3"] }, ["-0.667", "-0.333", "0.667"], undefined)).toBe(true);
    expect(grade({ type: "vector", answer: ["-2/3", "-1/3", "2/3"] }, ["-0.6", "-0.3", "0.6"], undefined)).toBe(false);
    expect(grade({ type: "multiset", answer: ["-2", "7", "7"] }, ["7", "-2", "7"], undefined)).toBe(true);
    expect(grade({ type: "multiset", answer: ["-2", "7", "7"] }, ["7", "-2"], undefined)).toBe(false);
    expect(grade({ type: "numeric", answer: "1/2" }, "banana", undefined)).toBe(false);
  });
  it("orthogonal diagonalization: any valid P, D; not the notes' p.12 P", () => {
    const q = { type: "matrices", answer: null, check: { kind: "orthogonal-diagonalization" as const, A: "$A" } };
    const P = (s: string) => [["-2/3", "-1/sqrt(5)", "4/(3*sqrt(5))"], [s, "2/sqrt(5)", "2/(3*sqrt(5))"], ["2/3", "0", "5/(3*sqrt(5))"]];
    const D = [["-2", "0", "0"], ["0", "7", "0"], ["0", "0", "7"]];
    expect(grade(q, { P: P("-1/3"), D }, undefined, given)).toBe(true);
    expect(grade(q, { P: P("1/3"), D }, undefined, given)).toBe(false);
  });
});

describe("orthodiag generator", () => {
  it("is deterministic per seed and gives integer symmetric matrices", () => {
    expect(orthodiag(7)).toEqual(orthodiag(7));
    for (let s = 1; s <= 50; s++) {
      const A = (orthodiag(s, { repeated: s % 2 === 0 }).given!.A as string[][]).map((r) => r.map((x) => Q.of(x)));
      expect(A.every((r, i) => r.every((x, j) => x.d === 1 && x.eq(A[j][i])))).toBe(true);
    }
  });
});

describe("checks added for the full bank", () => {
  const g = (q: object, a: unknown, given = {}) => grade(q as never, a, undefined, given);
  it("solution-set accepts any particular solution and spanning directions", () => {
    const q = { type: "param", answer: null, check: { kind: "solution-set", A: [["3", "2", "3", "-2"], ["1", "1", "1", "0"], ["1", "2", "1", "-1"]], b: ["1", "3", "2"] } };
    expect(g(q, { p: ["0", "2", "1", "3"], dirs: [["2", "0", "-2", "0"]] })).toBe(true);
    expect(g(q, { p: ["1", "2", "0", "3"], dirs: [] })).toBe(false);
  });
  it("diagonalization: AP = PD with invertible P, any order", () => {
    const q = { type: "matrices", answer: null, check: { kind: "diagonalization", A: [["7", "2"], ["-4", "1"]] } };
    expect(g(q, { P: [["-1", "-1"], ["1", "2"]], D: [["5", "0"], ["0", "3"]] })).toBe(true);
    expect(g(q, { P: [["-1", "-1"], ["2", "1"]], D: [["5", "0"], ["0", "3"]] })).toBe(false); // columns don't match D's order
  });
  it("qr and svd reject wrong signs and wrong shapes", () => {
    const qr = { type: "matrices", answer: null, check: { kind: "qr", A: [["3", "-2"], ["4", "1"]] } };
    expect(g(qr, { Q: [["3/5", "-4/5"], ["4/5", "3/5"]], R: [["5", "-2/5"], ["0", "11/5"]] })).toBe(true);
    expect(g(qr, { Q: [["-3/5", "-4/5"], ["-4/5", "3/5"]], R: [["-5", "2/5"], ["0", "11/5"]] })).toBe(false); // negative diagonal
    const svd = { type: "matrices", answer: null, check: { kind: "svd", A: [["0", "1", "1"], ["1", "1", "0"]] } };
    const U = [["1/sqrt(2)", "1/sqrt(2)"], ["1/sqrt(2)", "-1/sqrt(2)"]], Vt = [["1/sqrt(6)", "2/sqrt(6)", "1/sqrt(6)"], ["-1/sqrt(2)", "0", "1/sqrt(2)"], ["1/sqrt(3)", "-1/sqrt(3)", "1/sqrt(3)"]];
    expect(g(svd, { U, S: [["sqrt(3)", "0", "0"], ["0", "1", "0"]], Vt })).toBe(true);
    expect(g(svd, { U, S: [["sqrt(3)", "0"], ["0", "1"]], Vt })).toBe(false); // Σ must be the size of A
  });
  it("orthogonal-basis-of needs orthogonality, not unit length", () => {
    const q = { type: "vectors", answer: null, check: { kind: "orthogonal-basis-of", space: { op: "nullspace", A: [["2", "3", "-1"]] } } };
    expect(g(q, [["-3", "2", "0"], ["4", "6", "26"]])).toBe(true);
    expect(g(q, [["-3", "2", "0"], ["1", "0", "2"]])).toBe(false);
  });
});
