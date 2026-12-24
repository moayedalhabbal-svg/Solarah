// A real Postgres in memory with the few things that Supabase adds around it.
import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

export const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
export const migrations = readdirSync(new URL('../migrations/', import.meta.url)).sort()

export const ANA = '11111111-1111-4111-8111-111111111111'
export const BEN = '22222222-2222-4222-8222-222222222222'
export const ADMIN = '33333333-3333-4333-8333-333333333333'

/** `openByDefault` is how projects from before 30 October 2026 treat a new table: everybody gets every right. */
export async function emptySupabase({ openByDefault = false } = {}) {
  const db = new PGlite()
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$
      select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
    grant usage on schema auth, public to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
    create publication supabase_realtime;`)
  if (openByDefault) {
    await db.exec(`
      alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
      alter default privileges in schema public grant all on functions to anon, authenticated, service_role;`)
  }
  return db
}

export async function addPeople(db) {
  await db.exec(`insert into auth.users values
    ('${ANA}', 'ana@example.test', '{"full_name": "Ana", "role": "admin"}'), ('${BEN}', 'ben@example.test', '{}'), ('${ADMIN}', 'admin@example.test', null);
    update public.profiles set role = 'admin' where id = '${ADMIN}';`)
}

/** Runs one statement the way the API does: as a visitor, a signed-in user or the server. Gives the rows, or the error code. */
export async function as(db, who, sql) {
  const role = who === 'visitor' ? 'anon' : who === 'server' ? 'service_role' : 'authenticated'
  const claims = role === 'authenticated' ? JSON.stringify({ sub: who, role }) : ''
  try {
    return await db.transaction(async tx => {
      await tx.query("select set_config('request.jwt.claims', $1, true)", [claims])
      await tx.exec(`set local role ${role}`)
      const { rows, affectedRows } = await tx.query(sql)
      return rows.length ? rows : affectedRows ?? 0
    })
  } catch (error) {
    return error.code
  }
}
