// Question bank shape. Spec with examples: questions/SCHEMA.md.
import type { Check, Given, Task } from "./check.ts";

export type QType = "mc" | "tf" | "numeric" | "vector" | "matrix" | "matrices" | "param" | "vectors" | "multiset" | "multistep";

export interface Step {
  prompt: string;
  type: QType;
  answer: unknown;
  check?: Check;
  task?: Task;
  explanation: string;
  source: { page: number; lecture?: string };
}

export interface Question extends Step {
  id: string;
  lecture: string;
  topic: string;
  difficulty: 1 | 2 | 3;
  why?: string; // tf: the reason
  choices?: { text?: string; value?: unknown; mistake?: string }[]; // mc: text, or a value rendered as math
  given?: Given; // multistep: data the steps reference as "$name"
  steps?: Step[];
  mistakes?: string[];
  exam_style?: boolean;
  extra?: boolean;
  seed?: number; // generated instances
  context?: string; // generated single steps: the problem statement they belong to
}

export interface QuestionFile {
  lecture: string;
  boss: string;
  boss_name?: string; // flavor; default "Dungeon Guardian"
  generators?: { id: string; topic: string; difficulty: 1 | 2 | 3; params?: Record<string, unknown> }[];
  questions: Question[];
}
