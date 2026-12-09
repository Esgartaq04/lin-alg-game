import { describe, expect, it } from "vitest";
import { due, fresh, load, pick, prune, record } from "./progress.ts";
import type { Question } from "../engine/types.ts";

const q = (id: string, difficulty: 1 | 2 | 3 = 1) =>
  ({ id, lecture: "13-1", topic: "t", difficulty, type: "tf", prompt: "", answer: true, explanation: "", source: { page: 1 } }) as Question;
const pool = [q("a"), q("b"), q("c"), q("d", 2), q("e", 2)];

describe("review queue", () => {
  it("a missed question comes back until answered right twice", () => {
    const s = fresh();
    record(s, pool[0], false);
    expect(s.review.a).toBe(2);
    record(s, pool[1], true);
    expect(pick(s, pool).id).not.toBe("a"); // not straight back
    record(s, pool[2], true);
    record(s, pool[3], true);
    expect(pick(s, pool).id).toBe("a");
    record(s, pool[0], true);
    expect(s.review.a).toBe(1);
    record(s, pool[0], true);
    expect("a" in s.review).toBe(false);
  });
  it("unseen questions come easiest first", () => {
    const s = fresh();
    for (let i = 0; i < 3; i++) record(s, pick(s, pool), true);
    expect(Object.keys(s.stats).sort()).toEqual(["a", "b", "c"]);
  });
  it("mastery rises with right answers and drops with wrong ones", () => {
    const s = fresh();
    record(s, pool[0], true);
    record(s, pool[1], true);
    const m = s.mastery.t;
    expect(m).toBeGreaterThan(0.4);
    record(s, pool[2], false, ["forget-normalize"]);
    expect(s.mastery.t).toBeLessThan(m);
    expect(s.mistakes["forget-normalize"]).toBe(1);
  });
  it("a corrupt save starts fresh", () => expect(load({ getItem: () => "{oops" })).toEqual(fresh()));
});

describe("spaced review by day", () => {
  it("right answers push a question out 1, 2, 4... days; a miss brings it back today", () => {
    const s = fresh();
    record(s, pool[0], true, [], true, 100);
    expect(s.boxes.a).toEqual({ box: 1, due: 101 });
    record(s, pool[0], true, [], true, 101);
    expect(s.boxes.a).toEqual({ box: 2, due: 103 });
    record(s, pool[0], false, [], true, 103);
    expect(s.boxes.a).toEqual({ box: 0, due: 103 });
    expect(due(s, pool, 103).map((q) => q.id)).toEqual(["a"]);
  });
  it("prune drops ids that no longer exist", () => {
    const s = fresh();
    record(s, q("gone"), false);
    prune(s, new Set(["a"]));
    expect(s.review).toEqual({});
    expect(s.boxes).toEqual({});
  });
});
