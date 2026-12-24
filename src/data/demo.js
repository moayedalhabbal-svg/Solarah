// Invented examples that only show how the pages will look. None of these people,
// brands or products exist. Every one is shown under a "Demo" label, and none of them
// is used in a calculation. Set SHOW_DEMO to false when there are real ones.
export const SHOW_DEMO = true

// The words for `role`, `place` and `skills` are in `demo` in src/locales.
export const DEMO_ENGINEERS = [
  { id: 'demo-e1', name: { en: 'Omar Example', ar: 'عمر (مثال)' }, role: 'designer', place: 'cairo', skills: ['homes', 'batteries'], languages: ['ar', 'en'] },
  { id: 'demo-e2', name: { en: 'Leila Sample', ar: 'ليلى (مثال)' }, role: 'electrical', place: 'dubai', skills: ['business', 'grid'], languages: ['ar', 'en', 'fr'] },
  { id: 'demo-e3', name: { en: 'Jonas Placeholder', ar: 'يوناس (مثال)' }, role: 'storage', place: 'berlin', skills: ['batteries', 'offgrid'], languages: ['de', 'en'] },
  { id: 'demo-e4', name: { en: 'Anika Demo', ar: 'أنيكا (مثال)' }, role: 'industrial', place: 'mumbai', skills: ['factories', 'grid'], languages: ['en', 'hi'] },
]

// priceUsd is an invented amount, not a market price.
export const DEMO_PRODUCTS = [
  { id: 'demo-p1', kind: 'panel', name: 'DemoSun 450', spec: { unit: 'watts', value: 450 }, priceUsd: 95 },
  { id: 'demo-p2', kind: 'panel', name: 'DemoSun 600', spec: { unit: 'watts', value: 600 }, priceUsd: 125 },
  { id: 'demo-p3', kind: 'inverter', name: 'DemoVolt H5', spec: { unit: 'kw', value: 5 }, priceUsd: 780 },
  { id: 'demo-p4', kind: 'battery', name: 'DemoCell 10', spec: { unit: 'kwh', value: 10 }, priceUsd: 2400 },
  { id: 'demo-p5', kind: 'mount', name: 'DemoRack Roof', spec: null, priceUsd: 140 },
  { id: 'demo-p6', kind: 'charger', name: 'DemoCharge 11', spec: { unit: 'kw', value: 11 }, priceUsd: 520 },
]
