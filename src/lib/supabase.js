import { createClient } from '@supabase/supabase-js'

// ── Replace these with your actual Supabase project values ──
// Get them from: https://supabase.com → your project → Settings → API
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co'
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// ── SEND EMAIL (via Edge Function) ───────────────────────────────────────────
// Fire-and-forget — we don't want email failures to block the UI
async function sendEmail(type, to, data) {
  const { error } = await supabase.functions.invoke('send-email', {
    body: { type, to, data },
  })
  if (error) console.warn('Email send failed (non-blocking):', error.message)
}

// ── AUTH ──────────────────────────────────────────────────────────────────────

export async function signUp(email, password, name) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: name } }
  })
  return { data, error }
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  return { data, error }
}

export async function signInWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin + '/dashboard' }
  })
  return { data, error }
}

export async function resetPassword(email) {
  const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + '/login'
  })
  return { data, error }
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  return { error }
}

export async function getUser() {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function getUserProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()
  return { data, error }
}

// ── PRODUCT UPDATES (stored in the existing `waitlist` table) ─────────────────

// Postgres code for "this value already exists".
const DUPLICATE = '23505'

export async function subscribeToUpdates({ name, email, country }) {
  // No .select() here: visitors may add a row but are not allowed to read it back.
  const { error } = await supabase
    .from('waitlist')
    .insert([{ name, email, country: country || null }])
  // A repeated address gets the same answer, so nobody can test who is on the list.
  if (error?.code === DUPLICATE) return { error: null }
  if (!error) sendEmail('waitlist_welcome', email, { name })
  return { error }
}

// ── REPORTS ───────────────────────────────────────────────────────────────────

function isMissingReportDesignColumnError(error) {
  const isMissingColumn = error?.code === '42703' || error?.code === 'PGRST204'
  const message = `${error?.message || ''} ${error?.details || ''}`
  return isMissingColumn && /\b(design_inputs|assumptions_version)\b/.test(message)
}

export async function saveReport(userId, reportData) {
  const legacyReport = {
    user_id: userId,
    sector: reportData.sector || 'residential',
    region: reportData.region,
    city: reportData.city,
    system_kw: reportData.systemKW,
    panel_count: reportData.panels,
    inverter_kw: reportData.inverterKW,
    battery_kwh: reportData.batteryKWh,
    system_cost: reportData.systemCost,
    annual_savings: reportData.annualSavings,
    payback_years: reportData.payback,
    lifetime_savings: reportData.lifetimeSavings,
    co2_tonnes: reportData.co2PerYear,
    currency: 'USD',
    ai_analysis: reportData.aiText,
    daily_kwh: reportData.dailyKWh,
    created_at: new Date().toISOString()
  }
  let saveResult = await supabase
    .from('reports')
    .insert([{
      ...legacyReport,
      design_inputs: reportData.designInputs || null,
      assumptions_version: reportData.assumptionsVersion || null,
    }])
    .select()

  if (isMissingReportDesignColumnError(saveResult.error)) {
    console.warn(
      'Report design columns are missing; retrying save with legacy report columns:',
      saveResult.error,
    )
    saveResult = await supabase
      .from('reports')
      .insert([legacyReport])
      .select()
    if (saveResult.error) {
      console.error('Report save failed after retrying without design columns:', saveResult.error)
    }
  } else if (saveResult.error) {
    console.error('Report save failed:', saveResult.error)
  }

  const { data, error } = saveResult

  // Send "report saved" email for user's first report (fire-and-forget)
  if (!error && data?.[0]) {
    const { count } = await supabase
      .from('reports')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
    if (count === 1) {
      const user = await getUser()
      const email = user?.email
      const name = user?.user_metadata?.full_name || 'there'
      if (email) {
        sendEmail('report_saved', email, {
          name,
          systemKW: reportData.systemKW,
          batteryKWh: reportData.batteryKWh,
          cost: reportData.systemCost,
          payback: reportData.payback,
          currency: 'USD',
        })
      }
    }
  }

  return { data, error }
}

export async function getUserReports(userId) {
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  return { data, error }
}

// ── DESIGN REVIEWS ────────────────────────────────────────────────────────────

// The id is made here because visitors may add a row but not read it back.
async function insertWithReference(table, row) {
  const id = crypto.randomUUID()
  const { error } = await supabase.from(table).insert([{ id, ...row }])
  return { reference: error ? null : id.slice(0, 8).toUpperCase(), error }
}

export function submitReviewRequest(request) {
  return insertWithReference('review_requests', request)
}

export function submitEngineerApplication(application) {
  return insertWithReference('engineer_applications', application)
}

// Only real people who agreed to be listed and were checked by an admin.
// Any error means nobody is shown.
export async function getVerifiedEngineers() {
  const { data, error } = await supabase
    .from('engineers')
    .select('id, name, role, region, tags, languages, licence_body, profile_url')
    .eq('active', true)
    .eq('verified', true)
    .not('consented_at', 'is', null)
    .order('name')
  return { data: error ? [] : data || [], error }
}

// ── PRODUCT LINKS ─────────────────────────────────────────────────────────────

// Counts which manufacturer links are opened. No user id is stored.
export async function logProductClick({ productId, productName, supplier }) {
  const { error } = await supabase
    .from('affiliate_clicks')
    .insert([{ product_id: productId, product_name: productName, supplier }])
  if (error) console.warn('Product click was not logged:', error.message)
}
