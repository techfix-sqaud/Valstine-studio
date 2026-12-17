/**
 * Split a SQL script into statements on top-level semicolons.
 *
 * Unlike `sql.split(';')`, this skips semicolons inside:
 *   - '…' strings ('' escapes, and backslash escapes for E'…' strings)
 *   - "…" and `…` quoted identifiers
 *   - -- line comments and (nestable) block comments
 *   - Postgres dollar-quoted bodies ($$…$$ / $tag$…$tag$), e.g. function bodies
 *
 * Leading comments are stripped from each statement so callers can match
 * keywords with `^`. Statements that are only comments are dropped.
 */
export function splitSqlStatements(sql: string): string[] {
  const stmts: string[] = [];
  let start = 0;
  let i = 0;
  const n = sql.length;

  const push = (end: number) => {
    const stmt = stripLeadingComments(sql.slice(start, end)).trim();
    if (stmt) stmts.push(stmt);
  };

  while (i < n) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (ch === '-' && next === '-') {
      const nl = sql.indexOf('\n', i);
      i = nl === -1 ? n : nl + 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      let depth = 1;
      i += 2;
      while (i < n && depth > 0) {
        if (sql[i] === '/' && sql[i + 1] === '*') { depth++; i += 2; }
        else if (sql[i] === '*' && sql[i + 1] === '/') { depth--; i += 2; }
        else i++;
      }
      continue;
    }
    if (ch === "'") {
      const backslashEscapes = /[eE]/.test(sql[i - 1] ?? '') && !/\w/.test(sql[i - 2] ?? '');
      i++;
      while (i < n) {
        if (backslashEscapes && sql[i] === '\\') { i += 2; continue; }
        if (sql[i] === "'") {
          if (sql[i + 1] === "'") { i += 2; continue; }
          break;
        }
        i++;
      }
      i++;
      continue;
    }
    if (ch === '"' || ch === '`') {
      const close = sql.indexOf(ch, i + 1);
      i = close === -1 ? n : close + 1;
      continue;
    }
    if (ch === '$' && !/\w/.test(sql[i - 1] ?? '')) {
      const m = /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i));
      if (m) {
        const tag = m[0];
        const close = sql.indexOf(tag, i + tag.length);
        i = close === -1 ? n : close + tag.length;
        continue;
      }
    }
    if (ch === ';') {
      push(i);
      start = i + 1;
    }
    i++;
  }
  push(n);
  return stmts;
}

function stripLeadingComments(stmt: string): string {
  let s = stmt;
  for (;;) {
    const t = s.trimStart();
    if (t.startsWith('--')) {
      const nl = t.indexOf('\n');
      s = nl === -1 ? '' : t.slice(nl + 1);
    } else if (t.startsWith('/*')) {
      const end = t.indexOf('*/');
      s = end === -1 ? '' : t.slice(end + 2);
    } else {
      return t;
    }
  }
}
