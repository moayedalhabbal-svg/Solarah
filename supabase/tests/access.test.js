// What a visitor, a user and an administrator may do, tested on a database built from the migrations.
import { beforeAll, describe, expect, it } from 'vitest'
import { addPeople, ADMIN, ANA, as, BEN, emptySupabase, migrations, read } from './database.js'

const DENIED = '42501'  // not allowed, by a grant or by a rule
const BROKEN = '23514'  // breaks a limit on the value
const request = (user, more = {}) => {
  const row = { name: 'N', email: 'n@example.test', project_type: 'home', message: 'hi', consented_at: '2026-01-01', ...(user && { user_id: user }), ...more }
  return `insert into review_requests (${Object.keys(row)}) values (${Object.values(row).map(v => `'${v}'`)})`
}
const count = table => `select count(*)::int as n from ${table}`

describe.each([[false], [true]])('access, new tables open by default: %s', openByDefault => {
  let db
  const run = (who, sql) => as(db, who, sql)
  beforeAll(async () => {
    db = await emptySupabase({ openByDefault })
    for (const name of migrations) await db.exec(read(`migrations/${name}`))
    await addPeople(db)
    await db.exec(`
      insert into reports (user_id, system_kw) values ('${ANA}', 4), ('${BEN}', 9);
      insert into error_logs (user_id, message) values ('${BEN}', 'x');
      insert into email_logs (recipient_email, email_type, status) values ('ben@example.test', 'report_saved', 'sent');
      insert into engineers (id, name, active, verified, consented_at) values ('seen', 'S', true, true, now()), ('unchecked', 'U', true, false, now()), ('silent', 'C', true, true, null);
      insert into waitlist (name, email) values ('W', 'w@example.test');`)
  }, 60000)

  describe('profiles and roles', () => {
    it('are made at sign-up, and the sign-up form cannot choose a role', async () =>
      expect(await run(ANA, 'select id, full_name, role from profiles')).toEqual([{ id: ANA, full_name: 'Ana', role: 'user' }]))
    it('are hidden from visitors', async () => expect(await run('visitor', 'select * from profiles')).toBe(DENIED))
    it('can be corrected by their owner only', async () => {
      expect(await run(ANA, `update profiles set country = 'Egypt' where id = '${ANA}'`)).toBe(1)
      expect(await run(ANA, `update profiles set country = 'Egypt' where id = '${BEN}'`)).toBe(0)
    })
    it.each([
      ['by an update', `update profiles set role = 'admin' where id = '${ANA}'`],
      ['through the administrator function', `select admin_update_profile_role('${ANA}', 'admin')`],
      ['with a new row', `insert into profiles (id, role) values ('${ANA}', 'admin') on conflict (id) do update set role = 'admin'`],
      ['by deleting the old row', `delete from profiles where id = '${ANA}'`],
    ])('a user cannot become administrator %s', async (_, sql) => expect(await run(ANA, sql)).toBe(DENIED))
    it('the first lock: a user may write only three columns of their own profile', async () => {
      for (const column of ['id', 'role', 'created_at']) expect(await run(ANA, `update profiles set ${column} = ${column}`)).toBe(DENIED)
    })
    it('the second lock holds even if somebody opens the column again', async () => {
      await db.exec('grant update on profiles to authenticated')
      expect(await run(ANA, `update profiles set role = 'admin' where id = '${ANA}'`)).toBe(DENIED)
      await db.exec('revoke update on profiles from authenticated; grant update (full_name, avatar_url, country) on profiles to authenticated')
    })
    it('an administrator can change a role, but not to an unknown one', async () => {
      expect(await run(ADMIN, `select admin_update_profile_role('${BEN}', 'engineer')`)).toHaveLength(1)
      expect(await run(BEN, 'select role from profiles')).toEqual([{ role: 'engineer' }])
      expect(await run(ADMIN, `select admin_update_profile_role('${BEN}', 'king')`)).toBe(BROKEN)
    })
    it('the administrator check, which opens /admin, answers correctly', async () => {
      expect(await run(ADMIN, 'select check_is_admin() as yes')).toEqual([{ yes: true }])
      expect(await run(ANA, 'select check_is_admin() as yes')).toEqual([{ yes: false }])
      expect(await run('visitor', 'select check_is_admin() as yes')).toBe(DENIED)
    })
  })

  describe('reports', () => {
    it('a user sees only their own', async () => expect(await run(ANA, 'select system_kw::int as kw from reports')).toEqual([{ kw: 4 }]))
    it('a visitor sees none', async () => expect(await run('visitor', 'select * from reports')).toBe(DENIED))
    it('a user cannot save one for somebody else', async () => {
      expect(await run(ANA, `insert into reports (user_id) values ('${BEN}')`)).toBe(DENIED)
      expect(await run(ANA, 'insert into reports (user_id) values (null)')).toBe(DENIED)
    })
    it('a user cannot delete or change somebody else\'s', async () => {
      expect(await run(ANA, `delete from reports where user_id = '${BEN}'`)).toBe(0)
      expect(await run(ANA, 'update reports set system_kw = 1')).toBe(DENIED)
    })
    it('can be saved, with a year of meter readings, and read back', async () => {
      const inputs = JSON.stringify({ meter: Array.from({ length: 8760 }, (_, i) => Math.round(1000 * Math.abs(Math.sin(i))) / 1000 + 100) })
      expect(await run(ANA, `insert into reports (user_id, design_inputs) values ('${ANA}', '${inputs}') returning id`)).toHaveLength(1)
      expect(await run(ANA, `insert into reports (user_id, design_inputs) values ('${ANA}', '"${'x'.repeat(500000)}"')`)).toBe(BROKEN)
    })
    it('an administrator sees all, with the link to the owner that the admin page needs', async () => {
      expect((await run(ADMIN, count('reports')))[0].n).toBe(3)
      const { rows } = await db.query("select confrelid::regclass::text as t from pg_constraint where contype = 'f' and conrelid in ('reports'::regclass, 'error_logs'::regclass)")
      expect(rows).toEqual([{ t: 'profiles' }, { t: 'profiles' }])
    })
  })

  describe('public forms', () => {
    it('a visitor can use each form', async () => {
      expect(await run('visitor', "insert into waitlist (name, email) values ('V', 'v@example.test')")).toBe(1)
      expect(await run('visitor', request(null))).toBe(1)
      expect(await run('visitor', "insert into engineer_applications (name, email, country, qualification, consented_at) values ('V', 'v@example.test', 'Egypt', 'BSc', now())")).toBe(1)
      expect(await run('visitor', "insert into affiliate_clicks (product_id) values ('p')")).toBe(1)
    })
    it.each(['waitlist', 'review_requests', 'engineer_applications', 'affiliate_clicks'])('%s cannot be read by a visitor or listed by a user', async table => {
      expect(await run('visitor', `select * from ${table}`)).toBe(DENIED)
      expect((await run(BEN, count(table)))[0].n).toBe(0)
      expect((await run(ADMIN, count(table)))[0].n).toBeGreaterThan(0)
    })
    it('a request cannot carry another person\'s account, a status or a date', async () => {
      expect(await run('visitor', request(ANA))).toBe(DENIED)
      expect(await run(ANA, request(BEN))).toBe(DENIED)
      expect(await run('visitor', request(null, { status: 'closed' }))).toBe(DENIED)
      expect(await run('visitor', request(null, { created_at: '2020-01-01' }))).toBe(DENIED)
      expect(await run('visitor', "insert into waitlist (name, email, joined_at) values ('V', 'x@example.test', now())")).toBe(DENIED)
    })
    it('a user sees their own request and cannot change its status; an administrator can', async () => {
      expect(await run(ANA, request(ANA, { email: 'ana@example.test' }))).toBe(1)
      expect((await run(ANA, count('review_requests')))[0].n).toBe(1)
      expect(await run(ANA, "update review_requests set status = 'closed'")).toBe(0)
      expect(await run(ADMIN, "update review_requests set status = 'closed'")).toBeGreaterThan(0)
    })
    it('stops the sixth form from one address in a day, and bad addresses', async () => {
      for (let i = 0; i < 5; i++) expect(await run('visitor', request(null, { email: 'many@example.test' }))).toBe(1)
      expect(await run('visitor', request(null, { email: 'MANY@example.test' }))).toBe('P0001')
      expect(await run('visitor', request(null, { email: 'nobody' }))).toBe(BROKEN)
      expect(await run('visitor', "insert into waitlist (name, email) values ('V', 'nobody')")).toBe(BROKEN)
    })
  })

  describe('engineers', () => {
    it('are public only when checked and willing', async () => expect(await run('visitor', 'select id from engineers')).toEqual([{ id: 'seen' }]))
    it('can be changed by an administrator only', async () => {
      expect(await run(ANA, "insert into engineers (id, name) values ('me', 'Me')")).toBe(DENIED)
      expect(await run(ANA, 'update engineers set verified = true')).toBe(0)
      expect(await run(ADMIN, "update engineers set region = 'R' where id = 'seen'")).toBe(1)
    })
    it('cannot carry a link that runs code', async () => expect(await run(ADMIN, "update engineers set profile_url = 'javascript:alert(1)'")).toBe(BROKEN))
  })

  describe('logs and limits', () => {
    it('a user can log an error only as themselves and read none', async () => {
      expect(await run(ANA, `insert into error_logs (user_id, message) values ('${ANA}', 'x')`)).toBe(1)
      expect(await run(ANA, `insert into error_logs (user_id, message) values ('${BEN}', 'x')`)).toBe(DENIED)
      expect((await run(ANA, count('error_logs')))[0].n).toBe(0)
    })
    it('only an administrator reads the email log, and only the server writes it', async () => {
      expect((await run(ANA, count('email_logs')))[0].n).toBe(0)
      expect((await run(ADMIN, count('email_logs')))[0].n).toBe(1)
      const add = "insert into email_logs (recipient_email, email_type, status) values ('a@example.test', 't', 'sent')"
      expect(await run(ADMIN, add)).toBe(DENIED)
      expect(await run('server', add)).toBe(1)
    })
    it('the health test works for an administrator only', async () => {
      expect(await run(ADMIN, 'insert into health_checks default values returning id')).toHaveLength(1)
      expect(await run(ADMIN, 'delete from health_checks')).toBe(1)
      expect(await run(ANA, 'insert into health_checks default values')).toBe(DENIED)
    })
    it('the request counter belongs to the server, counts, and forgets old days', async () => {
      const use = "select allowed from consume_rate_limit('t', 'h', date_trunc('day', now()), 86400, 2)"
      expect(await run(ANA, use)).toBe(DENIED)
      expect(await run(ADMIN, 'select * from rate_limits')).toBe(DENIED)
      await db.exec("insert into rate_limits values ('t', 'old', now() - interval '3 days', 1)")
      expect([await run('server', use), await run('server', use), await run('server', use)]).toEqual([[{ allowed: true }], [{ allowed: true }], [{ allowed: false }]])
      expect((await run('server', count('rate_limits')))[0].n).toBe(1)
    })
  })

  it('deleting an account deletes its designs and keeps its error reports without a name', async () => {
    await db.exec(`delete from auth.users where id = '${BEN}'`)
    const { rows } = await db.query(`select (select count(*)::int from reports where user_id = '${BEN}') as reports, (select count(*)::int from error_logs where user_id is null) as errors`)
    expect(rows).toEqual([{ reports: 0, errors: 1 }])
  })
})
