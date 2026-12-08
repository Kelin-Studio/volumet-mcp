// Reader for ISO 10303-21 (STEP physical file) text, which IFC files use.

/** @typedef {{ref: number} | {type: string, args: StepValue[]} | StepValue[] | string | number | null} StepValue */

/**
 * Split the file into statements, ignoring comments and semicolons inside strings.
 * @param {string} source
 */
export function* statements(source) {
  const token = /'(?:[^']|'')*'|\/\*[\s\S]*?\*\/|;|[^';/]+|\//g;
  let current = "";
  for (let m = token.exec(source); m; m = token.exec(source)) {
    const part = m[0];
    if (part === ";") {
      yield current.trim();
      current = "";
    } else if (!part.startsWith("/*")) current += part;
  }
}

/**
 * Parse a parenthesised argument list.
 * @param {string} text starts with "("
 * @returns {StepValue[]}
 */
export function parseArgs(text) {
  const token = /\s*(?:('(?:[^']|'')*')|(#\d+)|([A-Z][A-Z0-9_]*)\s*\(|(\()|(\))|(,)|(\.[A-Z0-9_]+\.)|(\$|\*)|([^,()\s']+))/gy;
  /** @type {{items: any[], type?: string}[]} */
  const stack = [{ items: [] }];
  for (let m = token.exec(text); m; m = token.exec(text)) {
    const [, str, ref, typed, open, close, , enumeration, empty, other] = m;
    const top = stack[stack.length - 1];
    if (str !== undefined) top.items.push(str.slice(1, -1).replace(/''/g, "'"));
    else if (ref) top.items.push({ ref: Number(ref.slice(1)) });
    else if (typed) stack.push({ items: [], type: typed });
    else if (open) stack.push({ items: [] });
    else if (close) {
      const done = stack.pop();
      if (!done || stack.length === 0) break;
      stack[stack.length - 1].items.push(done.type ? { type: done.type, args: done.items } : done.items);
    } else if (enumeration) top.items.push(enumeration);
    else if (empty) top.items.push(null);
    else if (other) top.items.push(Number.isNaN(Number(other)) ? other : Number(other));
  }
  return stack[0].items[0] ?? [];
}

/**
 * Index an IFC file by entity type. Arguments are parsed only when asked for.
 * @param {string} source
 */
export function readStep(source) {
  if (!source.trimStart().startsWith("ISO-10303-21")) throw new Error("Not an IFC STEP file (missing ISO-10303-21 header). IFCZIP and IFCXML are not supported.");
  /** @type {Map<string, {id: number, raw: string}[]>} */
  const byType = new Map();
  let schema = "";
  let count = 0;
  for (const statement of statements(source)) {
    const entity = /^#(\d+)\s*=\s*([A-Z0-9_]+)\s*(\([\s\S]*\))$/.exec(statement);
    if (entity) {
      const [, id, type, raw] = entity;
      let list = byType.get(type);
      if (!list) byType.set(type, (list = []));
      list.push({ id: Number(id), raw });
      count++;
    } else if (statement.startsWith("FILE_SCHEMA")) {
      schema = /'([^']+)'/.exec(statement)?.[1] ?? "";
    }
  }
  return {
    schema,
    count,
    byType,
    /** @param {string} type */
    entities(type) {
      return (byType.get(type) ?? []).map((e) => ({ id: e.id, args: parseArgs(e.raw) }));
    },
  };
}
