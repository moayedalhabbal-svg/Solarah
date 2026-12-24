import { createClient } from '@supabase/supabase-js'
import { writeReport } from './reports.js'

// ── Replace these with your actual Supabase project values ──
// Get them from: https://supabase.com → your project → Settings → API
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co'
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// ── SEND EMAIL (via Edge Function) ───────────────────────────────────────────
// The server writes the text from the stored row. A failed email never blocks the page.
async function sendEmail(body) {
  const { error } = await supabase.functions.invoke('send-email', { body })
  if (error) console.warn('The email was not sent:', error.message)
}

// ── ASSISTANT (via Edge Function) ─────────────────────────────────────────────
/** Gives { text, provider, model }, or throws. */
export async function askAssistant(question) {
  const { data, error } = await supabase.functions.invoke('ai-proxy', { body: question })
  if (error) throw error
  if (!data?.text) throw new Error('The answer was empty')
  return data
}

/** Says which of the things the assistant depends on work. */
export async function assistantHealth() {
  const { data, error } = await supabase.functions.invoke('ai-proxy', { method: 'GET' })
  if (error) throw error
  return data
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

export const setPassword = password => supabase.auth.updateUser({ password })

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
  if (!error) sendEmail({ type: 'waitlist_welcome', to: email })
  return { error }
}

// ── REPORTS ───────────────────────────────────────────────────────────────────

function isMissingReportDesignColumnError(error) {
  const isMissingColumn = error?.code === '42703' || error?.code === 'PGRST204'
  const message = `${error?.message || ''} ${error?.details || ''}`
  return isMissingColumn && /\b(design_inputs|assumptions_version)\b/.test(message)
}

export async function saveReport(userId, design, answers) {
  const row = writeReport(userId, design, answers)
  let result = await supabase.from('reports').insert([row]).select()
  if (isMissingReportDesignColumnError(result.error)) {
    // An older database without the two newest columns can still keep the numbers.
    const numbers = { ...row }
    delete numbers.design_inputs
    delete numbers.assumptions_version
    console.warn('Report design columns are missing, so only the numbers were saved:', result.error)
    result = await supabase.from('reports').insert([numbers]).select()
  }
  const { data, error } = result
  if (error) { console.error('Report save failed:', error); return { data, error } }
  // The email is a courtesy. A problem with it must not make a stored report look lost.
  sendFirstReportEmail(userId).catch(e => console.warn('Report email was not sent:', e.message))
  return { data, error }
}

async function sendFirstReportEmail(userId) {
  const { count } = await supabase.from('reports').select('*', { count: 'exact', head: true }).eq('user_id', userId)
  if (count === 1) await sendEmail({ type: 'report_saved' })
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
