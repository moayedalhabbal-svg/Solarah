// REPAIR_LIVE.sql and DIAGNOSE_LIVE.sql, tested on a copy of the old schema with the faults of the live site.
import { beforeAll, describe, expect, it } from 'vitest'
import { repairText } from '../../scripts/build-repair.mjs'
import { ADMIN, ANA, as, BEN, emptySupabase, migrations, read } from './database.js'

const OLD_TABLES = ['engineer_profiles', 'engineer_slots', 'bookings', 'settings', 'email_templates']
const EVERY_ROW = `select ${['profiles', 'reports', 'waitlist', 'engineers', 'bookings', 'engineer_slots', 'affiliate_clicks', 'error_logs', 'email_logs', 'settings']
  .map(t => `(select count(*)::int from ${t}) as ${t}`)}`

const blocks = Object.fromEntries([...read('DIAGNOSE_LIVE.sql').matchAll(/-- ── BLOCK (\d+):[\s\S]*?(?=-- ── BLOCK|$)/g)].map(([text, n]) => [n, text]))
const diagnose = async (db, n) => (await db.query(blocks[n])).rows
const troubles = async db => (await diagnose(db, 1)).filter(r => r.state !== 'ok')

/** Everything that decides who may do what, without the tables and columns that only an old database has. */
async function setup(db) {
  const list = async sql => (await db.query(sql)).rows.map(r => Object.values(r).join(' | ')).sort()
  const current = `not in (${OLD_TABLES.map(t => `'${t}'`)})`
  return {
    rules: await list("select tablename, policyname, cmd, roles::text, qual, with_check from pg_policies where schemaname = 'public'"),
    rls: await list(`select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relname ${current}`),
    functions: await list("select oid::regprocedure::text, pg_get_functiondef(oid), proacl::text from pg_proc where pronamespace = 'public'::regnamespace and proname <> 'block_role_change'"),
    triggers: await list('select pg_get_triggerdef(oid) from pg_trigger where not tgisinternal'),
    tableGrants: await list(`select table_name, grantee, privilege_type from information_schema.role_table_grants where table_schema = 'public' and grantee in ('anon', 'authenticated') and table_name ${current}`),
    columnGrants: await list(`select table_name, column_name, grantee, privilege_type from information_schema.role_column_grants where table_schema = 'public' and grantee = 'anon' and privilege_type in ('INSERT', 'UPDATE')
      union all select table_name, column_name, grantee, privilege_type from information_schema.role_column_grants where table_schema = 'public' and grantee = 'authenticated' and privilege_type = 'UPDATE' and table_name in ('profiles', 'review_requests', 'engineer_applications')`),
    columns: await list(`select table_name, column_name, data_type, is_nullable, column_default from information_schema.columns where table_schema = 'public' and table_name ${current}
      and (table_name, column_name) not in (('engineers', 'avatar_initials'), ('engineers', 'rating'), ('engineers', 'review_count'), ('affiliate_clicks', 'user_id'))`),
    limits: await list(`select k.conrelid::regclass::text, k.conname, replace(pg_get_constraintdef(k.oid), ' NOT VALID', '') from pg_constraint k join pg_class c on c.oid = k.conrelid
      where c.relnamespace = 'public'::regnamespace and k.contype in ('c', 'f', 'u', 'p') and c.relname ${current} and k.conname <> 'affiliate_clicks_user_id_fkey'`),
  }
}

it('REPAIR_LIVE.sql is up to date. If not, run: node scripts/build-repair.mjs', () => expect(read('REPAIR_LIVE.sql')).toBe(repairText()))

it('DIAGNOSE_LIVE.sql only reads, with one statement in each block', () => {
  expect(Object.keys(blocks)).toHaveLength(10)
  for (const text of Object.values(blocks)) {
    const code = text.replace(/--.*$/gm, '').replace(/'[^']*'/g, "''").trim()
    expect(code).toMatch(/^(select|with)\b/i)
    expect(code.match(/;/g)).toHaveLength(1)
    expect(code).not.toMatch(/\b(insert|update|delete|drop|alter|create|grant|revoke|truncate|set|call|do)\b/i)
  }
})

describe('repairing the old database', () => {
  let db, before, fresh
  const repair = read('REPAIR_LIVE.sql')
  beforeAll(async () => {
    fresh = await emptySupabase({ openByDefault: true })
    for (const name of migrations) await fresh.exec(read(`migrations/${name}`))

    db = await emptySupabase({ openByDefault: true })
    await db.exec('set check_function_bodies = off')
    await db.exec(read('tests/before_repair.sql'))
    await db.exec(`set check_function_bodies = on;
      insert into auth.users values ('${ANA}', 'ana@example.test', '{"full_name": "Ana"}'), ('${BEN}', 'ben@example.test', '{}'), ('${ADMIN}', 'admin@example.test', '{}');
      alter table profiles disable trigger trg_prevent_role_self_change;
      update profiles set role = 'admin' where id = '${ADMIN}';
      update profiles set role = null where id = '${BEN}';
      alter table profiles enable trigger trg_prevent_role_self_change;
      insert into reports (user_id, system_kw) values ('${ANA}', 4);
      insert into engineers (id, name) values ('sample', 'Sample Person');
      insert into engineer_slots (engineer_id, date, time) values ('sample', '2026-12-01', '10:00');
      insert into bookings (user_id, engineer_id, date, time) values ('${ANA}', 'sample', '2026-12-01', '10:00');
      insert into waitlist (name, email) values ('An old row without an address', 'not an address');
      insert into affiliate_clicks (user_id, product_id) values ('${ANA}', 'p');
      insert into error_logs (user_id, message) values ('${ANA}', 'x'), (null, 'y');
      insert into email_logs (recipient_email, email_type) values ('ana@example.test', 't');
      insert into settings (key, value) values ('k', 'v');
      alter table reports disable trigger all; delete from profiles where id = '${ANA}';`)
    before = (await db.query(EVERY_ROW)).rows[0]
  }, 60000)

  it('the copy shows the faults of the live site', async () => {
    expect(await as(db, 'visitor', 'select * from profiles')).toBe('42P17')
    expect(await as(db, 'visitor', 'select * from engineers')).toBe('42P17')
    expect((await troubles(db)).map(r => r.name)).toEqual(expect.arrayContaining(['rate_limits', 'consume_rate_limit', 'profiles: Admins see everything', 'waitlist: Users can view own waitlist entry', 'profiles.role', 'accounts without a profile']))
  })

  it('a repair that fails changes nothing', async () => {
    const old = await setup(db)
    await expect(db.exec(repair.replace('-- ── Last check before', () => "do $$ begin raise exception 'stop'; end $$;\n-- ── Last check before"))).rejects.toThrow('stop')
    await db.exec('rollback')
    expect(await setup(db)).toEqual(old)
  })

  it.each(['the first time', 'the second time'])('gives the same database as the migrations, %s', async () => {
    await db.exec(repair)
    expect(await setup(db)).toEqual(await setup(fresh))
    expect(await troubles(db)).toEqual([])
  })

  it('keeps every row and adds the missing profile', async () => {
    expect((await db.query(EVERY_ROW)).rows[0]).toEqual({ ...before, profiles: before.profiles + 1 })
    expect((await db.query('select id, role from profiles order by id')).rows).toEqual([{ id: ANA, role: 'user' }, { id: BEN, role: 'user' }, { id: ADMIN, role: 'admin' }])
  })

  it('hides the sample engineers and closes the tables that are no longer used', async () => {
    expect(await as(db, 'visitor', 'select id from engineers')).toBe(0)
    for (const table of OLD_TABLES) for (const who of ['visitor', ANA, ADMIN]) expect(await as(db, who, `select * from ${table}`)).toBe('42501')
  })

  it('lets a user save and read a design again', async () => {
    expect(await as(db, ANA, `insert into reports (user_id, system_kw, design_inputs) values ('${ANA}', 5, '{}') returning id`)).toHaveLength(1)
    expect(await as(db, ANA, 'select id from reports')).toHaveLength(2)
    expect(await as(db, BEN, 'select count(*)::int as n from reports')).toEqual([{ n: 0 }])
  })

  it('stops, and keeps nothing, when a stranger could still read a table', async () => {
    const open = repair.replace('-- ── Last check before', "create policy \"Forgotten\" on public.waitlist for select using (true);\n-- ── Last check before")
    await expect(db.exec(open)).rejects.toThrow('a stranger could read')
    await db.exec('rollback')
    expect(await troubles(db)).toEqual([])
    expect((await db.query("select 1 from pg_policies where policyname = 'Forgotten'")).rows).toEqual([])
  })
})

it('every block of the diagnosis runs, and block 1 is all ok, on a database built from the migrations', async () => {
  const db = await emptySupabase()
  for (const name of migrations) await db.exec(read(`migrations/${name}`))
  for (const n of Object.keys(blocks)) await diagnose(db, n)
  expect(await troubles(db)).toEqual([])
  expect(await diagnose(db, 4)).toHaveLength(26)
  expect(await diagnose(db, 5)).toHaveLength(7)
  expect(await diagnose(db, 6)).toHaveLength(4)
}, 60000)
