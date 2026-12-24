// The one public entry point: computeDesign(inputs, data).
// Every screen, the PDF and the AI helper read this result and calculate nothing themselves.
import { BATTERY, FINANCE, OPTICS, UNCERTAINTY } from '../data/assumptions.js'
import { batteryCostPerKwh, connectionFee, COST_ASSUMPTIONS, omCostPerKwYear, pvCostPerKw } from '../data/costs.js'
import { convert, RATES } from '../data/currency.js'
import { exportRuleFor } from '../data/exportRules.js'
import { INSTALLER_QUOTES } from '../data/installerQuotes.js'
import { batteryLifeYears, chooseBattery } from './battery.js'
import { yearlyBill } from './billing.js'
import { sizeElectrical } from './cables.js'
import { HOURS, monthOfUtcHour, standardOffsetHours, sumByMonth } from './calendar.js'
import { designChecks } from './checks.js'
import { dispatch, totals } from './dispatch.js'
import { avoidedEmissions } from './emissions.js'
import { cashFlow } from './finance.js'
import { chooseInverter } from './inverter.js'
import { buildLoad } from './load.js'
import { optimalTilt, pvOutput } from './pv.js'
import { fitRoof, placePanels } from './roof.js'
import { normalise } from './validate.js'
import { ENGINE_VERSION } from './version.js'

export { ENGINE_VERSION }

// PV sizes tried, as shares of the size whose yearly output equals yearly demand.
const GRID_SIZES = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.1, 1.2]
const OFF_GRID_SIZES = [1.0, 1.25, 1.5, 1.75, 2.0, 2.5, 3.0, 4.0]
// Battery sizes tried, as shares of average daily demand.
const GRID_BATTERIES = [0.25, 0.5, 0.75]
const OFF_GRID_BATTERIES = [0.5, 0.75, 1.0, 1.5, 2.0, 3.0]
const MIN_PANELS = 2
// Below this the smallest inverter in the library would be mostly idle.
const SMALLEST_SENSIBLE_KW = 1.8
// Hybrid inverters in the library stop here. Larger sites need a commercial storage system.
const LARGEST_BATTERY_SITE_KW = 90

function deepFreeze(value) {
  if (value && typeof value === 'object' && !ArrayBuffer.isView(value) && !Object.isFrozen(value)) {
    Object.freeze(value)
    Object.values(value).forEach(deepFreeze)
  }
  return value
}

/** Everything about the site that does not depend on the system size. */
function prepare(inputs, { resource, date, rates = RATES, quotes = INSTALLER_QUOTES }) {
  const offsetHours = standardOffsetHours(inputs.timeZone, inputs.lon)
  const tiltDeg = inputs.tiltDeg ?? Math.max(OPTICS.minTiltDeg.value, optimalTilt(resource, inputs.azimuthDeg).tiltDeg)
  const { azimuthDeg, module } = inputs
  const pv = pvOutput(resource, { tiltDeg, azimuthDeg, mounting: inputs.mounting, module, shading: inputs.shading })
  const site = { sector: inputs.sector, businessType: inputs.businessType, shiftPattern: inputs.shiftPattern, country: inputs.country.code, lat: inputs.lat }
  const load = buildLoad(inputs.load, { site, resource, tariff: inputs.tariff, date, offsetHours })
  const fit = inputs.roof && fitRoof(inputs.roof, module, { tiltDeg, azimuthDeg, lat: inputs.lat })
  return {
    ...inputs, resource, date, rates, quotes, offsetHours, tiltDeg, pv, demand: load, fit,
    currency: inputs.country.currency, months: monthOfUtcHour(offsetHours),
    temps: { recordMinC: resource.recordMinC, maxCellC: pv.maxCellC },
    maxPanels: fit ? fit.capacity : Infinity,
  }
}

function costs(ctx, { pvPowerKw, battery, choice }, level) {
  const local = (record, currency) => convert(record.value, currency, ctx.currency, ctx.rates)
  const perKw = pvCostPerKw(ctx.country, ctx.sector, pvPowerKw, ctx.quotes)
  const perKwh = batteryCostPerKwh(ctx.country)
  const fee = ctx.offGrid ? null : connectionFee(ctx.country, choice.acPowerKw)
  const pvCost = pvPowerKw * local(perKw[level], perKw.currency)
  const batteryCost = battery ? battery.usableKwh * local(perKwh[level], perKwh.currency) : 0
  return {
    pvCost, batteryCost, connectionFee: fee?.value ?? 0, capex: pvCost + batteryCost + (fee?.value ?? 0),
    inverterReplacement: pvCost * COST_ASSUMPTIONS.inverterReplacementShare.value,
    omPerYear: pvPowerKw * convert(omCostPerKwYear(ctx.country).value, 'USD', ctx.currency, ctx.rates),
    records: { pv: perKw, battery: battery ? perKwh : null, connection: fee, maintenance: omCostPerKwYear(ctx.country) },
  }
}

function simulate(ctx, system, { yieldFactor = 1, loadFactor = 1 } = {}) {
  const scale = system.pvPowerKw * yieldFactor
  const loadKwh = loadFactor === 1 ? ctx.demand.hourlyKwh : ctx.demand.hourlyKwh.map(v => v * loadFactor)
  const flows = dispatch({
    pvDcKwh: ctx.pv.dcPerKw.map(v => v * scale), loadKwh, acPowerKw: system.choice.acPowerKw,
    efficiency: system.choice.inverter.efficiency, battery: system.battery, reserveKwh: system.reserveKwh, grid: !ctx.offGrid,
  })
  return { flows, loadKwh, energy: totals(flows, system.battery ?? {}) }
}

/** Yearly value of a simulated year: the bill it removes, or the energy it replaces off grid. */
function valueOf(ctx, system, { flows, loadKwh, energy }) {
  if (ctx.offGrid) {
    // Without a grid, the only comparison is a price the user pays now, such as a generator's.
    if (!ctx.tariff) return null
    const price = ctx.tariff.versions[0].schedules[0].blocks[0][1]
    return { before: null, after: null, saving: energy.served * price }
  }
  const exportRule = exportRuleFor(ctx.country.code, { pvPowerKw: system.pvPowerKw, date: ctx.date, userPrice: ctx.exportPrice })
  const bill = (imported, exported) => yearlyBill({
    tariff: ctx.tariff, exportRule, date: ctx.date, importKwh: sumByMonth(imported, ctx.months), exportKwh: exported,
  })
  const before = bill(loadKwh, Array(12).fill(0))
  const after = bill(flows.imported, sumByMonth(flows.exported, ctx.months))
  return { before, after, exportRule, saving: before.net - after.net }
}

/** Costs, savings and returns. Options move one input at a time for the sensitivity chart. */
function money(ctx, system, firstYear, { yieldFactor = 1, loadFactor = 1, priceFactor = 1, level = 'mid' } = {}) {
  const price = costs(ctx, system, level)
  const years = FINANCE.years.value
  const first = valueOf(ctx, system, firstYear)
  const lastFactor = yieldFactor * (1 - FINANCE.degradation.value) ** (years - 1)
  const last = first && valueOf(ctx, system, simulate(ctx, system, { yieldFactor: lastFactor, loadFactor }))
  const batteryLife = system.battery && batteryLifeYears(system.battery.battery, firstYear.energy.cyclesPerYear)
  const result = cashFlow({
    capex: price.capex, savingFirst: (first?.saving ?? 0) * priceFactor, savingLast: (last?.saving ?? 0) * priceFactor,
    energyFirstKwh: firstYear.energy.delivered, omPerYear: price.omPerYear,
    replacements: [
      { cost: price.inverterReplacement, everyYears: COST_ASSUMPTIONS.inverterLifeYears.value },
      ...(system.battery ? [{ cost: price.batteryCost, everyYears: batteryLife }] : []),
    ],
    years, discountRate: ctx.discountRate, degradation: FINANCE.degradation.value, escalation: ctx.escalation,
    minYearsToReplace: FINANCE.minYearsToReplace.value, residualShare: FINANCE.residualValue.value,
  })
  return { ...result, price, value: first, annualSaving: first ? first.saving * priceFactor : null, batteryLifeYears: batteryLife }
}

/** One complete candidate, or null when no real equipment fits. */
function evaluate(ctx, panelCount, batteryKwh) {
  const needs = ctx.offGrid ? 'offGrid' : batteryKwh ? 'battery' : 'grid'
  const minAcKw = ctx.offGrid ? ctx.demand.peakKw : batteryKwh && ctx.backup ? ctx.backup.powerKw : 0
  const choice = chooseInverter({ panelCount, module: ctx.module, phases: ctx.phases, needs, temps: ctx.temps, minAcKw })
  if (!choice) return null
  const { efficiency } = choice.inverter
  const powerKw = batteryKwh ? minAcKw / efficiency : 0
  const battery = batteryKwh ? chooseBattery({ inverter: choice.inverter, units: choice.units, usableKwh: batteryKwh, powerKw }) : null
  if (batteryKwh && !battery) return null
  const oneWay = battery ? Math.sqrt(battery.roundTripEfficiency) : 1
  const reserveKwh = battery && ctx.backup ? Math.min(battery.usableKwh, ctx.backup.powerKw * ctx.backup.hours / efficiency / oneWay) : 0
  const system = { choice, battery, reserveKwh, panelCount: choice.panelCount, pvPowerKw: choice.panelCount * ctx.module.powerW / 1000 }
  const year = simulate(ctx, system)
  const candidate = { system, year, finance: money(ctx, system, year) }
  if (ctx.backup && battery) {
    const usable = battery.usableKwh * oneWay * efficiency
    const backupKw = Math.min(battery.powerKw * efficiency, choice.inverter.backup.powerKw * choice.units)
    candidate.backup = {
      powerKw: ctx.backup.powerKw, hoursWanted: ctx.backup.hours,
      hoursAvailable: backupKw >= ctx.backup.powerKw - 1e-9 ? usable / ctx.backup.powerKw : 0,
    }
    candidate.backup.met = candidate.backup.hoursAvailable >= ctx.backup.hours - 1e-6
  }
  if (ctx.offGrid) {
    const servedShare = year.energy.served / year.energy.load
    candidate.offGrid = { servedShare, target: ctx.servedTarget, met: servedShare >= ctx.servedTarget }
  }
  return candidate
}

function candidates(ctx) {
  const yieldPerKw = ctx.pv.dcKwhPerKw * 0.97
  const matchingPanels = ctx.demand.annualKwh / yieldPerKw * 1000 / ctx.module.powerW
  const fewest = Math.ceil(SMALLEST_SENSIBLE_KW * 1000 / ctx.module.powerW)
  const wanted = (ctx.offGrid ? OFF_GRID_SIZES : GRID_SIZES).map(s => Math.max(fewest, Math.round(matchingPanels * s)))
  const tooLargeForBattery = !ctx.offGrid && !ctx.backup && Math.min(matchingPanels, ctx.maxPanels) * ctx.module.powerW / 1000 > LARGEST_BATTERY_SITE_KW
  const counts = ctx.panelCount ? [ctx.panelCount] : wanted
  const sizes = [...new Set(counts.map(n => Math.min(n, ctx.maxPanels)))].filter(n => n >= MIN_PANELS)
  const daily = ctx.demand.dailyKwh
  const backupKwh = ctx.backup ? ctx.backup.powerKw * ctx.backup.hours / 0.9 : 0
  const banks = ctx.offGrid ? OFF_GRID_BATTERIES.map(d => d * daily)
    : [
      ...(ctx.battery === 'yes' && !ctx.backup && !tooLargeForBattery ? [] : [null]),
      ...(ctx.battery === 'no' || tooLargeForBattery ? [] : ctx.backup ? [backupKwh, backupKwh + daily * 0.25, backupKwh + daily * 0.5] : GRID_BATTERIES.map(d => d * daily)),
    ]
  const seen = new Set()
  const list = []
  for (const count of sizes) {
    for (const bank of banks) {
      const c = evaluate(ctx, count, bank)
      if (!c) continue
      const key = [c.system.panelCount, c.system.choice.inverter.id, c.system.choice.units, c.system.battery?.battery.id, c.system.battery?.quantity].join('|')
      if (!seen.has(key)) { seen.add(key); list.push(c) }
    }
  }
  return { list, tooLargeForBattery, roofLimited: matchingPanels > ctx.maxPanels }
}

const best = (list, score) => list.reduce((a, b) => (a === null || score(b) > score(a) ? b : a), null)
const npvOf = c => c.finance.npv
const shareOf = c => c.year.energy.selfSufficiency
const highestShare = list => {
  const top = Math.max(...list.map(shareOf))
  return best(list.filter(c => shareOf(c) >= top - 0.01), npvOf)
}

/** The option to lead with, by the user's goal. */
function recommend(ctx, list) {
  if (ctx.offGrid) {
    const good = list.filter(c => c.offGrid.met)
    return good.length ? best(good, npvOf) : best(list, c => c.offGrid.servedShare)
  }
  if (ctx.backup) {
    const good = list.filter(c => c.backup?.met)
    return good.length ? best(good, npvOf) : best(list.filter(c => c.backup), c => c.backup.hoursAvailable)
  }
  return ctx.goal === 'maxSolar' ? highestShare(list) : best(list, npvOf)
}

const summary = c => ({
  pvPowerKw: c.system.pvPowerKw, panelCount: c.system.panelCount, batteryKwh: c.system.battery?.usableKwh ?? 0,
  capex: c.finance.capex, annualSaving: c.finance.annualSaving, npv: c.finance.npv,
  simplePaybackYears: c.finance.simplePaybackYears, selfSufficiency: shareOf(c),
  servedShare: c.offGrid?.servedShare ?? 1,
})

/** Other options worth seeing beside the chosen one, each with a reason. */
function alternatives(list, chosen) {
  const without = list.filter(c => !c.system.battery), withBattery = list.filter(c => c.system.battery)
  const picks = [
    ['bestValueNoBattery', best(without, npvOf)],
    ['bestValueWithBattery', best(withBattery, npvOf)],
    ['mostSolar', highestShare(list)],
    ['lowestPrice', best(list, c => -c.finance.capex)],
  ]
  const shown = new Set([chosen])
  return picks.flatMap(([reason, c]) => {
    if (!c || shown.has(c)) return []
    shown.add(c)
    return [{ reason, ...summary(c) }]
  })
}

function uncertainty(ctx, chosen) {
  const { system, year } = chosen
  const run = o => {
    const y = o.yieldFactor || o.loadFactor ? simulate(ctx, system, o) : year
    const f = money(ctx, system, y, o)
    return { npv: f.npv, simplePaybackYears: f.simplePaybackYears, annualSaving: f.annualSaving, capex: f.capex, annualYieldKwh: yieldKwh(system, y) }
  }
  const { yield: dy, tariff: dt, load: dl } = UNCERTAINTY
  return {
    range: {
      low: run({ yieldFactor: 1 - dy.value, level: 'high' }), expected: run({}),
      high: run({ yieldFactor: 1 + dy.value, level: 'low' }),
    },
    sensitivity: [
      { name: 'yield', change: dy.value, low: run({ yieldFactor: 1 - dy.value }), high: run({ yieldFactor: 1 + dy.value }) },
      { name: 'price', change: dt.value, low: run({ priceFactor: 1 - dt.value }), high: run({ priceFactor: 1 + dt.value }) },
      { name: 'cost', change: null, low: run({ level: 'high' }), high: run({ level: 'low' }) },
      { name: 'load', change: dl.value, low: run({ loadFactor: 1 - dl.value }), high: run({ loadFactor: 1 + dl.value }) },
    ],
  }
}

const pvDcOf = (energy, efficiency) => (energy.solarToLoad + energy.exported) / efficiency + energy.charge + energy.curtailedDc
/** AC energy the panels can deliver through the inverter in a year. */
const yieldKwh = (system, { energy }) => (pvDcOf(energy, system.choice.inverter.efficiency) - energy.curtailedDc) * system.choice.inverter.efficiency

/** Average day of a month in local standard time, in kW. */
function typicalDays(ctx, { flows, loadKwh }) {
  const shift = Math.round(ctx.offsetHours)
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  const series = { load: loadKwh, solarToLoad: flows.solarToLoad, batteryToLoad: flows.batteryToLoad, exported: flows.exported, imported: flows.imported, unserved: flows.unserved }
  return days.map((count, m) => Object.fromEntries(Object.entries(series).map(([name, values]) => {
    const day = Array(24).fill(0)
    for (let h = 0; h < HOURS; h++) if (ctx.months[h] === m) day[((h + shift) % 24 + 24) % 24] += values[h] / count
    return [name, day]
  })))
}

function describe(ctx, chosen, set) {
  const { system, year, finance } = chosen
  const { choice, battery } = system
  const { module } = ctx
  const { energy, flows } = year
  const { efficiency } = choice.inverter
  const coldVocV = Math.max(...choice.layouts.map(l => l.coldVocV)), hotVmpV = Math.min(...choice.layouts.map(l => l.hotVmpV))
  const electrical = sizeElectrical({ module, choice, battery, phases: ctx.phases, lengths: ctx.lengths, airC: ctx.resource.recordMaxC, coldVocV })
  const annualYieldKwh = yieldKwh(system, year)
  const perKw = kwh => kwh / system.pvPowerKw
  const roofLimited = set.roofLimited
  const affordableCapex = finance.capex + finance.npv
  const pays = finance.annualSaving === null ? null : finance.npv > 0
  // Present value of all savings. NPV is this minus all costs.
  const savingsValue = finance.rows.reduce((sum, r) => sum + r.saving / (1 + ctx.discountRate) ** r.year, 0)
  return {
    systemType: ctx.offGrid ? 'offGrid' : battery ? 'hybrid' : 'gridTied',
    pvPowerKw: system.pvPowerKw, panelCount: system.panelCount, module,
    array: {
      requestedPanels: ctx.panelCount,
      tiltDeg: ctx.tiltDeg, tiltChosen: ctx.assumed.includes('tilt'), azimuthDeg: ctx.azimuthDeg, mounting: ctx.mounting, surface: ctx.surface, areaM2: system.panelCount * module.lengthM * module.widthM,
      weightKg: system.panelCount * module.weightKg, roof: ctx.roof, fit: ctx.fit, roofLimited, panels: ctx.fit ? placePanels(ctx.fit, ctx.roof, system.panelCount) : [],
    },
    inverter: { model: choice.inverter, units: choice.units, acPowerKw: choice.acPowerKw, dcAcRatio: choice.dcAcRatio, ratioReason: choice.ratioReason, layouts: choice.layouts, coldVocV, hotVmpV },
    battery: battery && {
      model: battery.battery, quantity: battery.quantity, usableKwh: battery.usableKwh, nominalKwh: battery.nominalKwh, powerKw: battery.powerKw,
      roundTripEfficiency: battery.roundTripEfficiency, reserveKwh: system.reserveKwh, cyclesPerYear: energy.cyclesPerYear, lifeYears: finance.batteryLifeYears,
      lifeLimitedBy: finance.batteryLifeYears < BATTERY.calendarLifeYears.value ? 'cycles' : 'age',
    },
    electrical, lengths: ctx.lengths,
    energy: {
      annualLoadKwh: energy.load, annualYieldKwh, specificYieldKwhPerKw: perKw(annualYieldKwh),
      performanceRatio: perKw(annualYieldKwh) / ctx.pv.irradiationKwhPerM2, irradiationKwhPerM2: ctx.pv.irradiationKwhPerM2,
      solarToLoadKwh: energy.solarToLoad, batteryToLoadKwh: energy.batteryToLoad, servedKwh: energy.served, exportedKwh: energy.exported, importedKwh: energy.imported,
      unservedKwh: energy.unserved, curtailedKwh: energy.curtailedDc * efficiency, selfSufficiency: energy.selfSufficiency, selfConsumption: energy.selfConsumption,
      losses: [
        ...ctx.pv.budget,
        { name: ctx.offGrid ? 'unused' : 'clipping', kwhPerKw: perKw(energy.curtailedDc) },
        { name: 'inverter', kwhPerKw: perKw(annualYieldKwh) * (1 / efficiency - 1) },
      ],
      monthly: Object.fromEntries(['solarToLoad', 'batteryToLoad', 'exported', 'imported', 'unserved'].map(k => [k, sumByMonth(flows[k], ctx.months)])),
      typicalDays: typicalDays(ctx, year),
    },
    finance: {
      currency: ctx.currency, terms: 'real', years: FINANCE.years.value, discountRate: ctx.discountRate, escalation: ctx.escalation,
      capex: finance.capex, pvCost: finance.price.pvCost, batteryCost: finance.price.batteryCost, connectionFee: finance.price.connectionFee,
      omPerYear: finance.price.omPerYear, inverterReplacement: finance.price.inverterReplacement, records: finance.price.records,
      billBefore: finance.value?.before?.net ?? null, billAfter: finance.value?.after?.net ?? null, exportIncome: finance.value?.after?.exportIncome ?? 0,
      exportRule: finance.value?.exportRule ?? null, tariff: ctx.tariff, annualSaving: finance.annualSaving,
      simplePaybackYears: finance.simplePaybackYears, discountedPaybackYears: finance.discountedPaybackYears,
      npv: finance.annualSaving === null ? null : finance.npv, irr: finance.irr, lcoePerKwh: finance.lcoePerKwh, rows: finance.rows,
    },
    verdict: {
      pays,
      // What would have to change for the design to break even, all else equal.
      breakEvenPriceFactor: pays === false && savingsValue > 0 ? (savingsValue - finance.npv) / savingsValue : null,
      breakEvenCapex: pays === false && affordableCapex > 0 ? affordableCapex : null,
      generatorAdvised: chosen.offGrid ? !chosen.offGrid.met : false,
    },
    batteryLeftOut: set.tooLargeForBattery && ctx.battery !== 'no' ? 'siteTooLarge' : null,
    backup: chosen.backup ?? null, offGrid: chosen.offGrid ?? null,
    emissions: ctx.offGrid ? null : avoidedEmissions(ctx.country.code, energy.delivered),
    checks: designChecks({ module, choice, battery, electrical, coldVocV, hotVmpV, roofLimited, roofKnown: Boolean(ctx.roof), backup: chosen.backup, offGrid: chosen.offGrid, finance: finance.annualSaving === null ? null : finance, country: ctx.country.code, pvPowerKw: system.pvPowerKw }),
  }
}

/**
 * inputs: the user's answers, see validate.js.
 * data:   { resource, date } plus optional { rates, quotes }. `resource` comes from data/solarResource.js.
 * Returns { ok: false, errors } or { ok: true, ...design }, frozen.
 */
export function computeDesign(inputs, data) {
  const checked = normalise(inputs)
  if (checked.errors.length) return deepFreeze({ ok: false, errors: checked.errors })
  const ctx = prepare(checked.inputs, { date: new Date().toISOString().slice(0, 10), ...data })
  if (ctx.maxPanels < MIN_PANELS) return deepFreeze({ ok: false, errors: ['roofTooSmall'] })
  const set = candidates(ctx)
  if (!set.list.length) return deepFreeze({ ok: false, errors: [ctx.offGrid ? 'offGridTooLarge' : 'noEquipmentFits'] })
  const chosen = recommend(ctx, set.list)
  if (!chosen) return deepFreeze({ ok: false, errors: ['noEquipmentFits'] })
  return deepFreeze({
    ok: true, engineVersion: ENGINE_VERSION, date: ctx.date, goal: ctx.goal,
    site: {
      lat: ctx.lat, lon: ctx.lon, city: ctx.resource.city ?? null, cityKm: ctx.resource.km ?? 0, country: ctx.country, sector: ctx.sector, phases: ctx.phases, timeZone: ctx.timeZone, offsetHours: ctx.offsetHours,
      recordMinC: ctx.resource.recordMinC, recordMaxC: ctx.resource.recordMaxC, maxCellC: ctx.pv.maxCellC, ghiKwhPerM2: ctx.resource.ghi.reduce((a, b) => a + b, 0) / 1000,
      weatherOrigin: ctx.resource.origin ?? null, weatherYears: ctx.resource.years ?? null, shading: ctx.shading,
    },
    demand: { method: ctx.demand.method, annualKwh: ctx.demand.annualKwh, dailyKwh: ctx.demand.dailyKwh, monthlyKwh: ctx.demand.monthlyKwh, peakKw: ctx.demand.peakKw },
    ...describe(ctx, chosen, set),
    ...uncertainty(ctx, chosen),
    alternatives: alternatives(set.list, chosen),
    options: set.list.map(summary),
    assumed: checked.inputs.assumed,
  })
}
