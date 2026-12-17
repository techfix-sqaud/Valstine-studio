import type { SchemaSnapshot, SchemaDiffEntry, ForeignKeyInfo, IndexInfo } from './types.js';

function fkDdl(schema: string, table: string, fk: ForeignKeyInfo): string {
  const clauses = [
    fk.onDelete ? `ON DELETE ${fk.onDelete}` : '',
    fk.onUpdate ? `ON UPDATE ${fk.onUpdate}` : '',
  ].filter(Boolean).join(' ');
  return `ALTER TABLE "${schema}"."${table}" ADD CONSTRAINT "${fk.name}" FOREIGN KEY ("${fk.column}") REFERENCES "${fk.refSchema}"."${fk.refTable}" ("${fk.refColumn}")${clauses ? ` ${clauses}` : ''};`;
}

function fkDropDdl(schema: string, table: string, fk: ForeignKeyInfo): string {
  return `ALTER TABLE "${schema}"."${table}" DROP CONSTRAINT "${fk.name}";`;
}

function indexDdl(schema: string, table: string, ix: IndexInfo): string {
  return `CREATE ${ix.unique ? 'UNIQUE ' : ''}INDEX "${ix.name}" ON "${schema}"."${table}" (${ix.columns});`;
}

function indexDropDdl(ix: IndexInfo): string {
  return `DROP INDEX "${ix.name}";`;
}

// Foreign keys are matched by relationship shape (source column -> referenced
// column), not by constraint name — dev/prod commonly auto-generate different
// constraint names for an otherwise identical relationship.
function fkSignature(fk: ForeignKeyInfo): string {
  return `${fk.column}=>${fk.refSchema}.${fk.refTable}.${fk.refColumn}`;
}

// Indexes are matched by (uniqueness, column list) rather than name for the
// same reason — auto-generated index names vary across environments/engines.
function indexSignature(ix: IndexInfo): string {
  return `${ix.unique ? 'u' : 'n'}:${ix.columns}`;
}

// PRIMARY KEY columns already get their own unique index implicitly (from the
// inline "PRIMARY KEY" in CREATE TABLE) — emitting a second CREATE UNIQUE
// INDEX for the same column set would collide with it.
function isPkBackingIndex(table: SchemaSnapshot['tables'][number], ix: IndexInfo): boolean {
  const pkCols = new Set(table.columns.filter((c) => c.primaryKey).map((c) => c.name));
  if (!ix.unique || pkCols.size === 0) return false;
  const idxCols = ix.columns.split(',').map((s) => s.trim()).filter(Boolean);
  return idxCols.length === pkCols.size && idxCols.every((c) => pkCols.has(c));
}

// A FOREIGN KEY on a table being created in the same migration batch may
// reference another table that's also being created and hasn't been built
// yet by the time this statement runs (table order isn't guaranteed to
// respect dependency order — e.g. "activities" sorts before "leads" but
// references it). Deferred entries collect these constraints separately so
// they can be appended to diffs *after* every CREATE TABLE has run.
interface DeferredFk { schema: string; table: string; fk: ForeignKeyInfo; forUp: boolean }

export function diffSnapshots(source: SchemaSnapshot, target: SchemaSnapshot): SchemaDiffEntry[] {
  const diffs: SchemaDiffEntry[] = [];
  const deferredFks: DeferredFk[] = [];
  const srcMap = new Map(source.tables.map((t) => [`${t.schema}.${t.name}`, t]));
  const tgtMap = new Map(target.tables.map((t) => [`${t.schema}.${t.name}`, t]));

  for (const [key, t] of tgtMap) {
    if (!srcMap.has(key)) {
      const colDefs = t.columns
        .map((c) => `  "${c.name}" ${c.type}${c.primaryKey ? ' PRIMARY KEY' : ''}${c.nullable ? '' : ' NOT NULL'}`)
        .join(',\n');
      const createSql = `CREATE TABLE "${t.schema}"."${t.name}" (\n${colDefs}\n);`;
      const idxSql = (t.indexes ?? [])
        .filter((ix) => !isPkBackingIndex(t, ix))
        .map((ix) => indexDdl(t.schema, t.name, ix))
        .join('\n');
      for (const fk of t.foreignKeys ?? []) deferredFks.push({ schema: t.schema, table: t.name, fk, forUp: true });
      diffs.push({
        type: 'table_added',
        schema: t.schema,
        table: t.name,
        migrationUp: [createSql, idxSql].filter(Boolean).join('\n'),
        // CASCADE covers FK constraints other newly-created tables in this
        // batch may hold against this one (see deferredFks above).
        migrationDown: `DROP TABLE IF EXISTS "${t.schema}"."${t.name}" CASCADE;`,
      });
    }
  }

  for (const [key, t] of srcMap) {
    if (!tgtMap.has(key)) {
      const colDefs = t.columns
        .map((c) => `  "${c.name}" ${c.type}${c.primaryKey ? ' PRIMARY KEY' : ''}${c.nullable ? '' : ' NOT NULL'}`)
        .join(',\n');
      const createSql = `CREATE TABLE "${t.schema}"."${t.name}" (\n${colDefs}\n);`;
      const idxSql = (t.indexes ?? [])
        .filter((ix) => !isPkBackingIndex(t, ix))
        .map((ix) => indexDdl(t.schema, t.name, ix))
        .join('\n');
      for (const fk of t.foreignKeys ?? []) deferredFks.push({ schema: t.schema, table: t.name, fk, forUp: false });
      diffs.push({
        type: 'table_removed',
        schema: t.schema,
        table: t.name,
        migrationUp: `DROP TABLE IF EXISTS "${t.schema}"."${t.name}" CASCADE;`,
        migrationDown: [createSql, idxSql].filter(Boolean).join('\n'),
      });
    }
  }

  for (const [key, srcTable] of srcMap) {
    const tgtTable = tgtMap.get(key);
    if (!tgtTable) continue;
    const srcCols = new Map(srcTable.columns.map((c) => [c.name, c]));
    const tgtCols = new Map(tgtTable.columns.map((c) => [c.name, c]));
    const qualified = `"${srcTable.schema}"."${srcTable.name}"`;

    for (const [colName, col] of tgtCols) {
      if (!srcCols.has(colName)) {
        diffs.push({
          type: 'column_added',
          schema: srcTable.schema,
          table: srcTable.name,
          column: colName,
          details: `${col.type}${col.nullable ? ' NULL' : ' NOT NULL'}`,
          migrationUp: `ALTER TABLE ${qualified} ADD COLUMN "${colName}" ${col.type}${col.nullable ? '' : ' NOT NULL'};`,
          migrationDown: `ALTER TABLE ${qualified} DROP COLUMN "${colName}";`,
        });
      }
    }

    for (const [colName, col] of srcCols) {
      if (!tgtCols.has(colName)) {
        diffs.push({
          type: 'column_removed',
          schema: srcTable.schema,
          table: srcTable.name,
          column: colName,
          details: col.type,
          migrationUp: `ALTER TABLE ${qualified} DROP COLUMN "${colName}";`,
          migrationDown: `ALTER TABLE ${qualified} ADD COLUMN "${colName}" ${col.type}${col.nullable ? '' : ' NOT NULL'};`,
        });
      }
    }

    for (const [colName, srcCol] of srcCols) {
      const tgtCol = tgtCols.get(colName);
      if (!tgtCol) continue;
      const changes: string[] = [];
      if (srcCol.type !== tgtCol.type) changes.push(`type: ${srcCol.type} → ${tgtCol.type}`);
      if (srcCol.nullable !== tgtCol.nullable) changes.push(`nullable: ${srcCol.nullable} → ${tgtCol.nullable}`);
      if (changes.length > 0) {
        diffs.push({
          type: 'column_changed',
          schema: srcTable.schema,
          table: srcTable.name,
          column: colName,
          details: changes.join(', '),
          migrationUp: `ALTER TABLE ${qualified} ALTER COLUMN "${colName}" TYPE ${tgtCol.type}${tgtCol.nullable ? '' : `, ALTER COLUMN "${colName}" SET NOT NULL`};`,
          migrationDown: `ALTER TABLE ${qualified} ALTER COLUMN "${colName}" TYPE ${srcCol.type}${srcCol.nullable ? '' : `, ALTER COLUMN "${colName}" SET NOT NULL`};`,
        });
      }
    }

    // Foreign keys (relationships) — matched structurally, see fkSignature().
    const srcFks = new Map((srcTable.foreignKeys ?? []).map((fk) => [fkSignature(fk), fk]));
    const tgtFks = new Map((tgtTable.foreignKeys ?? []).map((fk) => [fkSignature(fk), fk]));

    for (const [sig, fk] of tgtFks) {
      if (!srcFks.has(sig)) {
        diffs.push({
          type: 'fk_added',
          schema: srcTable.schema,
          table: srcTable.name,
          column: fk.column,
          name: fk.name,
          details: `${fk.column} → ${fk.refSchema}.${fk.refTable}.${fk.refColumn}`,
          migrationUp: fkDdl(srcTable.schema, srcTable.name, fk),
          migrationDown: fkDropDdl(srcTable.schema, srcTable.name, fk),
        });
      }
    }
    for (const [sig, fk] of srcFks) {
      if (!tgtFks.has(sig)) {
        diffs.push({
          type: 'fk_removed',
          schema: srcTable.schema,
          table: srcTable.name,
          column: fk.column,
          name: fk.name,
          details: `${fk.column} → ${fk.refSchema}.${fk.refTable}.${fk.refColumn}`,
          migrationUp: fkDropDdl(srcTable.schema, srcTable.name, fk),
          migrationDown: fkDdl(srcTable.schema, srcTable.name, fk),
        });
      }
    }

    // Indexes — matched structurally, see indexSignature().
    const srcIdx = new Map((srcTable.indexes ?? []).map((ix) => [indexSignature(ix), ix]));
    const tgtIdx = new Map((tgtTable.indexes ?? []).map((ix) => [indexSignature(ix), ix]));

    for (const [sig, ix] of tgtIdx) {
      if (!srcIdx.has(sig)) {
        diffs.push({
          type: 'index_added',
          schema: srcTable.schema,
          table: srcTable.name,
          name: ix.name,
          details: `${ix.unique ? 'UNIQUE ' : ''}(${ix.columns})`,
          migrationUp: indexDdl(srcTable.schema, srcTable.name, ix),
          migrationDown: indexDropDdl(ix),
        });
      }
    }
    for (const [sig, ix] of srcIdx) {
      if (!tgtIdx.has(sig)) {
        diffs.push({
          type: 'index_removed',
          schema: srcTable.schema,
          table: srcTable.name,
          name: ix.name,
          details: `${ix.unique ? 'UNIQUE ' : ''}(${ix.columns})`,
          migrationUp: indexDropDdl(ix),
          migrationDown: indexDdl(srcTable.schema, srcTable.name, ix),
        });
      }
    }
  }

  // Emit deferred FKs for newly-created tables last, after every CREATE TABLE
  // in this migration has had a chance to run (see DeferredFk above).
  for (const { schema, table, fk, forUp } of deferredFks) {
    diffs.push({
      type: 'fk_added',
      schema,
      table,
      column: fk.column,
      name: fk.name,
      details: `${fk.column} → ${fk.refSchema}.${fk.refTable}.${fk.refColumn}`,
      migrationUp: forUp ? fkDdl(schema, table, fk) : undefined,
      migrationDown: forUp ? undefined : fkDdl(schema, table, fk),
    });
  }

  return diffs;
}
