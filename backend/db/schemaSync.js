const fs = require('fs');
const path = require('path');
const pool = require('./client');

/** Делит SQL на отдельные команды, не разрывая блоки DO $$ ... $$ */
function splitSqlStatements(sql) {
  const statements = [];
  let buf = '';
  let inDollar = false;
  for (let i = 0; i < sql.length; i += 1) {
    if (sql.slice(i, i + 2) === '$$') {
      inDollar = !inDollar;
      buf += '$$';
      i += 1;
      continue;
    }
    if (!inDollar && sql[i] === ';') {
      const t = buf.trim();
      if (t) statements.push(t);
      buf = '';
      continue;
    }
    buf += sql[i];
  }
  const tail = buf.trim();
  if (tail) statements.push(tail);
  return statements;
}

/**
 * Применяет DDL к существующей БД (том Docker не перезапускает init.sql).
 */
async function runSchemaSync() {
  const sqlPath = path.join(__dirname, 'schema_sync.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  const client = await pool.connect();
  try {
    const parts = splitSqlStatements(sql);
    for (const stmt of parts) {
      await client.query(stmt);
    }
    console.log('Database schema synced');
  } finally {
    client.release();
  }
}

module.exports = { runSchemaSync };
