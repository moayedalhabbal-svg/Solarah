// Invented examples that show how the marketplace and the engineers' page will look. None of these
// people, brands or products exist. Every one is shown under a "Demo" label, nothing about them
// leaves the browser, and none of them is used in a calculation. Set SHOW_DEMO to false when there
// are real ones.
export const SHOW_DEMO = true

// The words for `role`, `place` and `skills` are in `demo` in src/locales.
const engineer = (id, en, ar, role, place, skills, languages, look) => ({ id: `demo-e${id}`, name: { en, ar }, role, place, skills, languages, look })
export const DEMO_ENGINEERS = [
  engineer(1, 'Omar Example', 'عمر (مثال)', 'designer', 'cairo', ['homes', 'batteries'], ['ar', 'en'], { back: '#2C5B8F', skin: '#C68E63', hat: '#F5A623', shirt: '#1B3A63' }),
  engineer(2, 'Leila Sample', 'ليلى (مثال)', 'electrical', 'dubai', ['business', 'grid'], ['ar', 'en', 'fr'], { back: '#2F6B5A', skin: '#D9A27A', hat: '#F3F6FA', shirt: '#143F34', scarf: '#E7C88B' }),
  engineer(3, 'Jonas Placeholder', 'يوناس (مثال)', 'storage', 'berlin', ['batteries', 'offgrid'], ['de', 'en'], { back: '#6A4B8A', skin: '#EBC09C', hat: '#E8734A', shirt: '#35224C' }),
  engineer(4, 'Anika Demo', 'أنيكا (مثال)', 'industrial', 'mumbai', ['factories', 'grid'], ['en', 'hi'], { back: '#9A4F3C', skin: '#A86E48', hat: '#F5A623', shirt: '#4E2018', hair: '#2A1A14' }),
  engineer(5, 'Kofi Mockup', 'كوفي (مثال)', 'installer', 'accra', ['homes', 'offgrid'], ['en', 'fr'], { back: '#2C7A86', skin: '#7A4E32', hat: '#5FD08F', shirt: '#123E45' }),
  engineer(6, 'Sofia Template', 'صوفيا (مثال)', 'designer', 'madrid', ['business', 'homes'], ['es', 'en'], { back: '#8A6A2C', skin: '#E3B08A', hat: '#F3F6FA', shirt: '#4A3511', hair: '#5A3622' }),
]
export const DEMO_TIMES = ['09:00', '10:30', '12:00', '14:00', '15:30', '17:00']

// priceUsd is an invented amount, not a market price.
const product = (id, kind, name, priceUsd, spec = null) => ({ id: `demo-p${id}`, kind, name, priceUsd, spec })
export const DEMO_PRODUCTS = [
  product(1, 'panel', 'DemoSun 450', 95, { unit: 'watts', value: 450 }),
  product(2, 'panel', 'DemoSun 600', 125, { unit: 'watts', value: 600 }),
  product(3, 'panel', 'SampleRay Black 430', 110, { unit: 'watts', value: 430 }),
  product(4, 'inverter', 'DemoVolt H5', 780, { unit: 'kw', value: 5 }),
  product(5, 'inverter', 'DemoVolt T20', 1650, { unit: 'kw', value: 20 }),
  product(6, 'inverter', 'SampleGrid Micro', 140, { unit: 'kw', value: 0.8 }),
  product(7, 'battery', 'DemoCell 5', 1300, { unit: 'kwh', value: 5 }),
  product(8, 'battery', 'DemoCell 10', 2400, { unit: 'kwh', value: 10 }),
  product(9, 'battery', 'SampleStore Rack 30', 6900, { unit: 'kwh', value: 30 }),
  product(10, 'mount', 'DemoRack Roof', 140),
  product(11, 'mount', 'DemoRack Ground', 260),
  product(12, 'mount', 'SampleRail Flat', 95),
  product(13, 'charger', 'DemoCharge 7', 390, { unit: 'kw', value: 7 }),
  product(14, 'charger', 'DemoCharge 11', 520, { unit: 'kw', value: 11 }),
  product(15, 'charger', 'SampleCharge 22', 860, { unit: 'kw', value: 22 }),
]
// Each category with the photo above it.
export const DEMO_KINDS = [['panel', 'sky'], ['inverter', 'field'], ['battery', 'sunset'], ['mount', 'roof'], ['charger', 'plug']]
