/**
 * Copy every row from the old SQLite database (prisma/dev.db) into Supabase.
 *
 *   npm run db:copy-sqlite                # reads prisma/dev.db
 *   npm run db:copy-sqlite -- path/to/other.db
 *
 * Run `npm run db:migrate` first so the tables exist. The script refuses to
 * write into a database that already has rows, so it can't duplicate or mix
 * data; empty the tables (or use a fresh project) to run it again.
 *
 * Writes go through DIRECT_URL (Supabase session pooler) when it's set, since
 * bulk inserts don't suit the transaction pooler.
 */
import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { Prisma, PrismaClient } from '@prisma/client';

try {
  process.loadEnvFile(path.join(import.meta.dirname, '..', '.env'));
} catch {
  /* env may come from the shell instead */
}

const BATCH = 500;
const sqlitePath = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, '..', 'prisma', 'dev.db'));
const targetUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;

type Model = (typeof Prisma.dmmf.datamodel.models)[number];

/** Parents before children, so foreign keys always point at rows that exist. */
function loadOrder(models: readonly Model[]): Model[] {
  const byName = new Map(models.map((m) => [m.name, m]));
  const done = new Set<string>();
  const out: Model[] = [];
  const visit = (m: Model, trail: Set<string>) => {
    if (done.has(m.name)) return;
    if (trail.has(m.name)) throw new Error(`Relation cycle through ${m.name}; load order needs a manual fix.`);
    trail.add(m.name);
    for (const f of m.fields) {
      if (f.kind === 'object' && f.relationFromFields?.length && f.type !== m.name) visit(byName.get(f.type)!, trail);
    }
    trail.delete(m.name);
    done.add(m.name);
    out.push(m);
  };
  models.forEach((m) => visit(m, new Set()));
  return out;
}

/** SQLite → Prisma values: booleans are 0/1, DateTimes are epoch-ms integers (or ISO text in old files). */
function convert(model: Model, row: Record<string, unknown>) {
  const data: Record<string, unknown> = {};
  for (const f of model.fields) {
    if (f.kind === 'object') continue;
    const column = f.dbName ?? f.name;
    const v = row[column];
    if (v === null || v === undefined) {
      data[f.name] = null;
      continue;
    }
    switch (f.type) {
      case 'Boolean':
        data[f.name] = v === 1 || v === '1' || v === true || v === 'true';
        break;
      case 'DateTime':
        data[f.name] = new Date(typeof v === 'number' || typeof v === 'bigint' ? Number(v) : String(v));
        break;
      case 'Int':
      case 'Float':
        data[f.name] = Number(v);
        break;
      default:
        data[f.name] = v;
    }
  }
  return data;
}

const delegate = (db: PrismaClient | Prisma.TransactionClient, model: Model) =>
  (db as unknown as Record<string, { count(): Promise<number>; createMany(a: { data: unknown[] }): Promise<{ count: number }> }>)[
    model.name[0].toLowerCase() + model.name.slice(1)
  ];

async function main() {
  if (!existsSync(sqlitePath)) throw new Error(`SQLite file not found: ${sqlitePath}`);
  if (!targetUrl?.startsWith('postgres')) throw new Error('Set DATABASE_URL (and DIRECT_URL) in backend/.env to your Supabase connection strings first.');

  const sqlite = new DatabaseSync(sqlitePath, { readOnly: true });
  const db = new PrismaClient({ datasourceUrl: targetUrl });
  const models = loadOrder(Prisma.dmmf.datamodel.models);
  const host = new URL(targetUrl).host;

  try {
    console.log(`Source: ${sqlitePath}\nTarget: ${host}\n`);

    const nonEmpty: string[] = [];
    for (const m of models) if ((await delegate(db, m).count()) > 0) nonEmpty.push(m.name);
    if (nonEmpty.length) {
      throw new Error(`Target already has data in: ${nonEmpty.join(', ')}. Nothing was copied. Empty those tables first (or use a fresh database).`);
    }

    const sourceTables = new Set(
      (sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).map((r) => r.name),
    );
    const report: { table: string; source: number; copied: number }[] = [];

    // One transaction: if anything fails, nothing is left half-copied.
    await db.$transaction(
      async (tx) => {
        for (const m of models) {
          const table = m.dbName ?? m.name;
          if (!sourceTables.has(table)) {
            report.push({ table, source: 0, copied: 0 });
            continue;
          }
          const rows = sqlite.prepare(`SELECT * FROM "${table}"`).all() as Record<string, unknown>[];
          let copied = 0;
          for (let i = 0; i < rows.length; i += BATCH) {
            const chunk = rows.slice(i, i + BATCH).map((r) => convert(m, r));
            copied += (await delegate(tx, m).createMany({ data: chunk })).count;
          }
          report.push({ table, source: rows.length, copied });
          process.stdout.write(`  ${table.padEnd(22)} ${String(copied).padStart(6)} rows\n`);
        }

        const mismatched = [];
        for (const r of report) {
          const m = models.find((x) => (x.dbName ?? x.name) === r.table)!;
          const now = await delegate(tx, m).count();
          if (now !== r.source) mismatched.push(`${r.table}: source ${r.source}, target ${now}`);
        }
        if (mismatched.length) throw new Error(`Row counts differ, so the copy was rolled back:\n  ${mismatched.join('\n  ')}`);
      },
      { maxWait: 20_000, timeout: 600_000 },
    );

    const total = report.reduce((n, r) => n + r.copied, 0);
    console.log(`\nDone: ${total} rows across ${report.length} tables, counts verified.`);
  } finally {
    sqlite.close();
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(`\n${e instanceof Error ? e.message : e}`);
  process.exit(1);
});
