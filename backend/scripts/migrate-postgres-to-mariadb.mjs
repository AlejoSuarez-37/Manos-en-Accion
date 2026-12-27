// Migra los datos de la base PostgreSQL (origen) a MariaDB (destino).
// - Crea la base de destino si no existe.
// - Corre las migraciones de TypeORM compiladas (dist/migrations) para armar el esquema.
// - Copia todas las tablas de contenido (sin auth_sessions) con la conversión de tipos necesaria.
//
// Requisitos:
//   npm run build                  # genera dist/migrations
//   $env:SOURCE_DATABASE_URL = ... # URL de PostgreSQL (origen)
//   $env:TARGET_DATABASE_URL = ... # URL de MariaDB (destino; por defecto usa DATABASE_URL)
//
// Ejemplo (PowerShell, desde backend/):
//   $env:SOURCE_DATABASE_URL = "postgresql://postgres:1234@localhost:5432/Manos%20en%20Accion"
//   $env:TARGET_DATABASE_URL = "mariadb://root:root@localhost:3307/manos_en_accion_mariadb"
//   node scripts/migrate-postgres-to-mariadb.mjs

import { existsSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { DataSource } from 'typeorm';
import pg from 'pg';
import mysql from 'mysql2/promise';

if (existsSync(path.resolve(process.cwd(), '.env'))) {
  process.loadEnvFile(path.resolve(process.cwd(), '.env'));
}

const SOURCE_DATABASE_URL = process.env.SOURCE_DATABASE_URL;
const TARGET_DATABASE_URL =
  process.env.TARGET_DATABASE_URL ?? process.env.DATABASE_URL;

if (!SOURCE_DATABASE_URL) {
  console.error(
    'Falta SOURCE_DATABASE_URL (URL de PostgreSQL). Definila antes de correr el script.',
  );
  process.exit(1);
}
if (!TARGET_DATABASE_URL) {
  console.error(
    'Falta TARGET_DATABASE_URL (URL de MariaDB). Definila o cargala desde .env (DATABASE_URL).',
  );
  process.exit(1);
}

// Conversión de tipos del lado PostgreSQL.
// - timestamp (sin zona): se interpreta en la zona del servidor de origen y se pasa a UTC.
// - timestamptz: ya es un instante; se emite en UTC.
const tsNaive = (col) =>
  `to_char((${col} AT TIME ZONE current_setting('TimeZone')) AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS.US')`;
const tsUtc = (col) =>
  `to_char(${col} AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS.US')`;
const boolInt = (col) => `CASE WHEN ${col} THEN 1 ELSE 0 END`;
const text = (col) => `${col}::text`;

// Orden de inserción respeta las FKs (users antes que sus referencias).
// auth_sessions se omite a propósito (se fuerza un nuevo login).
const TABLES = [
  {
    name: 'users',
    columns: [
      { name: 'id', select: text('id') },
      { name: 'email', select: 'email' },
      { name: 'name', select: 'name' },
      { name: 'password_hash', select: 'password_hash' },
      { name: 'role', select: text('role') },
    ],
  },
  {
    name: 'app_settings',
    columns: [
      { name: 'key', select: 'key' },
      { name: 'value', select: 'value' },
      { name: 'is_secret', select: boolInt('is_secret') },
      { name: 'updated_at', select: tsUtc('updated_at') },
      { name: 'updated_by', select: text('updated_by') },
    ],
  },
  {
    name: 'mission_vision',
    columns: [
      { name: 'id', select: 'id' },
      { name: 'who_we_are', select: 'who_we_are' },
      { name: 'mission', select: 'mission' },
      { name: 'vision', select: 'vision' },
      { name: 'created_at', select: tsUtc('created_at') },
      { name: 'updated_at', select: tsUtc('updated_at') },
      { name: 'updated_by', select: text('updated_by') },
    ],
  },
  {
    name: 'site_logo',
    columns: [
      { name: 'id', select: 'id' },
      { name: 'image_key', select: 'image_key' },
      { name: 'created_at', select: tsUtc('created_at') },
      { name: 'updated_at', select: tsUtc('updated_at') },
      { name: 'updated_by', select: text('updated_by') },
    ],
  },
  {
    name: 'team_members',
    columns: [
      { name: 'id', select: text('id') },
      { name: 'position', select: 'position' },
      { name: 'name', select: 'name' },
      { name: 'role', select: 'role' },
      { name: 'image_key', select: 'image_key' },
      { name: 'created_at', select: tsNaive('created_at') },
      { name: 'updated_at', select: tsNaive('updated_at') },
    ],
  },
  {
    name: 'banners',
    columns: [
      { name: 'id', select: text('id') },
      { name: 'position', select: 'position' },
      { name: 'image_key', select: 'image_key' },
      { name: 'created_at', select: tsNaive('created_at') },
      { name: 'updated_at', select: tsNaive('updated_at') },
    ],
  },
  {
    name: 'sponsors',
    columns: [
      { name: 'id', select: text('id') },
      { name: 'name', select: 'name' },
      { name: 'website_url', select: 'website_url' },
      { name: 'image_key', select: 'image_key' },
      { name: 'created_at', select: tsNaive('created_at') },
      { name: 'updated_at', select: tsNaive('updated_at') },
    ],
  },
  {
    name: 'focus_areas',
    columns: [
      { name: 'id', select: text('id') },
      { name: 'position', select: 'position' },
      { name: 'name', select: 'name' },
      { name: 'description', select: 'description' },
      { name: 'image_key', select: 'image_key' },
      { name: 'created_at', select: tsNaive('created_at') },
      { name: 'updated_at', select: tsNaive('updated_at') },
    ],
  },
  {
    name: 'workshops',
    columns: [
      { name: 'id', select: text('id') },
      { name: 'position', select: 'position' },
      { name: 'title', select: 'title' },
      { name: 'description', select: 'description' },
      { name: 'pdf_key', select: 'pdf_key' },
      { name: 'pdf_name', select: 'pdf_name' },
      { name: 'image_key', select: 'image_key' },
      { name: 'focus_area_id', select: text('focus_area_id') },
      { name: 'created_at', select: tsNaive('created_at') },
      { name: 'updated_at', select: tsNaive('updated_at') },
    ],
  },
  {
    name: 'news',
    columns: [
      { name: 'id', select: text('id') },
      { name: 'title', select: 'title' },
      { name: 'subtitle', select: 'subtitle' },
      { name: 'body_html', select: 'body_html' },
      { name: 'published_at', select: tsNaive('published_at') },
      { name: 'category', select: text('category') },
      { name: 'image_key', select: 'image_key' },
      { name: 'author_id', select: text('author_id') },
      { name: 'ttl', select: text('ttl') },
      { name: 'expires_at', select: tsNaive('expires_at') },
      { name: 'created_at', select: tsNaive('created_at') },
      { name: 'updated_at', select: tsNaive('updated_at') },
    ],
  },
  {
    name: 'social_links',
    columns: [
      { name: 'id', select: text('id') },
      { name: 'position', select: 'position' },
      { name: 'name', select: 'name' },
      { name: 'url', select: 'url' },
      { name: 'icon', select: text('icon') },
      { name: 'created_at', select: tsNaive('created_at') },
      { name: 'updated_at', select: tsNaive('updated_at') },
    ],
  },
];

function parseTargetUrl(url) {
  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 3306,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.replace(/^\//, ''),
  };
}

async function loadMigrations() {
  const dir = path.resolve(process.cwd(), 'dist/migrations');
  const files = (await readdir(dir)).filter(
    (f) => f.endsWith('.js') && !f.endsWith('.map.js'),
  );
  const migrations = [];
  for (const file of files) {
    const mod = await import(pathToFileURL(path.join(dir, file)).href);
    const cls = Object.values(mod).find((v) => typeof v === 'function');
    if (cls) migrations.push(cls);
  }
  return migrations;
}

async function main() {
  const target = parseTargetUrl(TARGET_DATABASE_URL);

  console.log(`Origen : ${SOURCE_DATABASE_URL}`);
  console.log(`Destino: ${TARGET_DATABASE_URL}\n`);

  // 1. Asegurar la base de destino.
  const server = await mysql.createConnection({
    host: target.host,
    port: target.port,
    user: target.user,
    password: target.password,
  });
  await server.query(
    `CREATE DATABASE IF NOT EXISTS ${server.escapeId(target.database)} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await server.end();
  console.log(`Base '${target.database}' lista.`);

  // 2. Crear el esquema con las migraciones.
  console.log('Corriendo migraciones...');
  const migrations = await loadMigrations();
  const dataSource = new DataSource({
    type: 'mariadb',
    url: TARGET_DATABASE_URL,
    charset: 'utf8mb4',
    timezone: 'Z',
    migrations,
    synchronize: false,
  });
  await dataSource.initialize();
  await dataSource.runMigrations();
  await dataSource.destroy();
  console.log('Esquema creado.\n');

  // 3. Copiar los datos.
  const pgClient = new pg.Client({ connectionString: SOURCE_DATABASE_URL });
  await pgClient.connect();

  const conn = await mysql.createConnection({
    host: target.host,
    port: target.port,
    user: target.user,
    password: target.password,
    database: target.database,
    charset: 'utf8mb4',
    timezone: 'Z',
  });

  await conn.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const table of [...TABLES].reverse()) {
    await conn.query(`TRUNCATE TABLE ${conn.escapeId(table.name)}`);
  }

  const summary = [];
  for (const table of TABLES) {
    const selectCols = table.columns
      .map((c) => `${c.select} AS "${c.name}"`)
      .join(', ');
    const result = await pgClient.query(
      `SELECT ${selectCols} FROM ${table.name}`,
    );
    const rows = result.rows;

    if (rows.length > 0) {
      const values = rows.map((row) => table.columns.map((c) => row[c.name]));
      const colList = table.columns.map((c) => conn.escapeId(c.name)).join(', ');
      await conn.query(
        `INSERT INTO ${conn.escapeId(table.name)} (${colList}) VALUES ?`,
        [values],
      );
    }
    summary.push({ table: table.name, rows: rows.length });
  }

  await conn.query('SET FOREIGN_KEY_CHECKS = 1');

  // 4. Verificar el conteo en destino.
  console.log('Resumen de migración (origen -> destino):');
  for (const { table, rows } of summary) {
    const [[targetCount]] = await conn.query(
      `SELECT COUNT(*) AS c FROM ${conn.escapeId(table)}`,
    );
    const count = targetCount?.c ?? targetCount?.['COUNT(*)'] ?? 0;
    const ok = Number(count) === rows ? 'ok' : 'MISMATCH';
    console.log(`  ${table.padEnd(16)} ${String(rows).padStart(5)} -> ${String(count).padStart(5)}  ${ok}`);
  }

  await conn.end();
  await pgClient.end();
  console.log('\nMigración finalizada.');
}

main().catch((error) => {
  console.error('\nError durante la migración:');
  console.error(error);
  process.exit(1);
});
