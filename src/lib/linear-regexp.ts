/** Backtracking-free matcher for the regular expressions that JSONPath's
 * I-Regexp translation produces: literals, escapes, character classes,
 * (?:groups), alternation, anchors and greedy quantifiers. All alternatives
 * advance together, one code point at a time, so a pattern such as (a+)+b
 * takes time proportional to pattern size × text length, never exponential. */

type Node =
  | { kind: "char"; test: (c: string) => boolean }
  | { kind: "start" | "end" }
  | { kind: "sequence" | "choice"; items: Node[] }
  | { kind: "repeat"; item: Node; min: number; max: number };
type Instruction =
  | { op: "char"; test: (c: string) => boolean }
  | { op: "start" | "end" | "accept" }
  | { op: "jump"; to: number }
  | { op: "split"; to: number; or: number };

export type LinearRegExp = { readonly program: readonly Instruction[] };

/** Counted repetition is expanded, so nested counts can grow very large. */
export const MAX_LINEAR_PROGRAM = 20_000;

export class LinearRegExpLimitError extends Error {}

function parse(source: string): Node {
  const chars = Array.from(source);
  let i = 0;
  const atom = (): Node => {
    const start = i;
    const c = chars[i++];
    if (c === "(") {
      i += 2; // "?:"
      const inner = choice();
      i++; // ")"
      return inner;
    }
    if (c === "^") return { kind: "start" };
    if (c === "$") return { kind: "end" };
    if (c === "[") {
      while (chars[i] !== "]") i += chars[i] === "\\" ? 2 : 1;
      i++;
    } else if (c === "\\") {
      const escaped = chars[i++];
      if (escaped === "p" || escaped === "P") while (chars[i - 1] !== "}") i++;
    } else return { kind: "char", test: (value) => value === c };
    const single = new RegExp(`^${chars.slice(start, i).join("")}$`, "u");
    return { kind: "char", test: (value) => single.test(value) };
  };
  const quantified = (): Node => {
    const item = atom();
    const c = chars[i];
    if (c === "*" || c === "+" || c === "?") {
      i++;
      return {
        kind: "repeat",
        item,
        min: c === "+" ? 1 : 0,
        max: c === "?" ? 1 : Infinity,
      };
    }
    if (c !== "{") return item;
    const end = chars.indexOf("}", i);
    const [min, max] = chars
      .slice(i + 1, end)
      .join("")
      .split(",");
    i = end + 1;
    return {
      kind: "repeat",
      item,
      min: Number(min),
      max: max === undefined ? Number(min) : max ? Number(max) : Infinity,
    };
  };
  const choice = (): Node => {
    const items: Node[] = [];
    for (;;) {
      const sequence: Node[] = [];
      while (i < chars.length && chars[i] !== "|" && chars[i] !== ")")
        sequence.push(quantified());
      items.push({ kind: "sequence", items: sequence });
      if (chars[i] !== "|") return { kind: "choice", items };
      i++;
    }
  };
  return choice();
}

/** `source` must already be a valid pattern in the syntax described above. */
export function compileLinearRegExp(source: string): LinearRegExp {
  const program: Instruction[] = [];
  const add = <T extends Instruction>(instruction: T): T => {
    if (program.length >= MAX_LINEAR_PROGRAM)
      throw new LinearRegExpLimitError("regexp-size");
    program.push(instruction);
    return instruction;
  };
  const emit = (node: Node): void => {
    switch (node.kind) {
      case "char":
        add({ op: "char", test: node.test });
        return;
      case "start":
      case "end":
        add({ op: node.kind });
        return;
      case "sequence":
        node.items.forEach(emit);
        return;
      case "choice": {
        const exits: { op: "jump"; to: number }[] = [];
        node.items.forEach((item, index) => {
          if (index === node.items.length - 1) return emit(item);
          const split = add({ op: "split", to: program.length + 1, or: 0 });
          emit(item);
          exits.push(add({ op: "jump", to: 0 }));
          split.or = program.length;
        });
        for (const exit of exits) exit.to = program.length;
        return;
      }
      case "repeat": {
        for (let n = 0; n < node.min; n++) {
          const before = program.length;
          emit(node.item);
          if (program.length === before) return; // Repeating nothing.
        }
        if (node.max === Infinity) {
          const loop = program.length;
          const split = add({ op: "split", to: loop + 1, or: 0 });
          emit(node.item);
          add({ op: "jump", to: loop });
          split.or = program.length;
          return;
        }
        const splits: { op: "split"; to: number; or: number }[] = [];
        for (let n = node.min; n < node.max; n++) {
          splits.push(add({ op: "split", to: program.length + 1, or: 0 }));
          emit(node.item);
        }
        for (const split of splits) split.or = program.length;
      }
    }
  };
  emit(parse(source));
  add({ op: "accept" });
  return { program };
}

/** Tests the whole text (`full`) or any part of it. `charge` is told how many
 * steps are needed to start, then how many each character took, and may throw
 * to stop the match. */
export function testLinearRegExp(
  { program }: LinearRegExp,
  text: string,
  full: boolean,
  charge: (steps: number) => void,
): boolean {
  charge(text.length + program.length);
  const chars = Array.from(text);
  const seen = new Int32Array(program.length).fill(-1);
  let current: number[] = [];
  let steps = 0;
  /** Follows non-consuming instructions; true when the pattern accepts. */
  const enter = (from: number, position: number, into: number[]) => {
    const stack = [from];
    while (stack.length) {
      const at = stack.pop()!;
      if (seen[at] === position) continue;
      seen[at] = position;
      steps++;
      const instruction = program[at];
      switch (instruction.op) {
        case "char":
          into.push(at);
          break;
        case "jump":
          stack.push(instruction.to);
          break;
        case "split":
          stack.push(instruction.or, instruction.to);
          break;
        case "start":
          if (position === 0) stack.push(at + 1);
          break;
        case "end":
          if (position === chars.length) stack.push(at + 1);
          break;
        case "accept":
          if (!full || position === chars.length) return true;
      }
    }
    return false;
  };
  if (enter(0, 0, current)) return true;
  for (let position = 0; position < chars.length; position++) {
    const next: number[] = [];
    for (const at of current) {
      steps++;
      const instruction = program[at];
      if (
        instruction.op === "char" &&
        instruction.test(chars[position]) &&
        enter(at + 1, position + 1, next)
      )
        return true;
    }
    if (!full && enter(0, position + 1, next)) return true;
    charge(steps);
    steps = 0;
    if (full && !next.length) return false;
    current = next;
  }
  return false;
}
