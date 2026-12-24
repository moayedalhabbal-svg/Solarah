// Hourly DC output of a PV array, per kW of panels.
//
// 1. Sun position at the middle of each hour (sun.js).
// 2. Sky model: Hay and Davies (1980), beam + circumsolar + isotropic sky + ground.
// 3. Reflection: ASHRAE incidence angle modifier. Diffuse light uses its value at 60°.
// 4. Cell temperature: PVsyst steady-state model, Tc = Ta + G x a x (1 - eff) / U.
// 5. Power: P = Peff x (1 + gamma x (Tc - 25)), then the itemised loss budget.
// Inverter losses and clipping come later, in dispatch.js.
import { LOSSES, OPTICS, THERMAL } from '../data/assumptions.js'
import { HOURS } from './calendar.js'
import { sunPosition } from './sun.js'

const RAD = Math.PI / 180
const SOLAR_CONSTANT = 1361
const ABSORPTANCE = 0.9
// Below about 5° the ratio of tilted to horizontal beam is unstable, so it is capped.
const MIN_COS_ZENITH = Math.cos(85 * RAD)
// Any non-leap year gives the same sun to within 0.2°.
const YEAR_START = Date.UTC(2025, 0, 1)

const iam = cosAoi => (cosAoi <= 0.05 ? 0 : Math.max(0, 1 - OPTICS.ashraeB0.value * (1 / cosAoi - 1)))
const DIFFUSE_IAM = iam(Math.cos(60 * RAD))

/** Irradiance on the panels in W/m², before (`global`) and after (`effective`) reflection. */
export function planeOfArray(resource, { tiltDeg, azimuthDeg }) {
  const global = new Float64Array(HOURS)
  const effective = new Float64Array(HOURS)
  const cosTilt = Math.cos(tiltDeg * RAD), sinTilt = Math.sin(tiltDeg * RAD)
  const skyView = (1 + cosTilt) / 2, groundView = (1 - cosTilt) / 2
  for (let h = 0; h < HOURS; h++) {
    const ghi = resource.ghi[h], dhi = resource.dhi[h]
    if (ghi <= 0) continue
    const ground = ghi * OPTICS.albedo.value * groundView
    const { altitudeDeg, azimuthDeg: sunAzimuth } = sunPosition(YEAR_START + (h + 0.5) * 3600000, resource.lat, resource.lon)
    let beam = 0, circumsolar = 0, sky = dhi * skyView, beamIam = 0
    if (altitudeDeg > 0) {
      const cosZenith = Math.sin(altitudeDeg * RAD)
      const cosAoi = Math.max(0, cosZenith * cosTilt + Math.cos(altitudeDeg * RAD) * sinTilt * Math.cos((sunAzimuth - azimuthDeg) * RAD))
      const dni = resource.dni[h]
      const extraterrestrial = SOLAR_CONSTANT * (1 + 0.033 * Math.cos(2 * Math.PI * (h / 24) / 365))
      const anisotropy = Math.min(1, dni / extraterrestrial)
      beam = dni * cosAoi
      circumsolar = dhi * anisotropy * cosAoi / Math.max(cosZenith, MIN_COS_ZENITH)
      sky = dhi * (1 - anisotropy) * skyView
      beamIam = iam(cosAoi)
    }
    global[h] = beam + circumsolar + sky + ground
    effective[h] = (beam + circumsolar) * beamIam + (sky + ground) * DIFFUSE_IAM
  }
  return { global, effective }
}

export const cellTemperature = (airC, irradiance, moduleEfficiency, mounting) =>
  airC + irradiance * ABSORPTANCE * (1 - moduleEfficiency) / THERMAL[mounting].value

/**
 * Hourly DC energy per kWp at the inverter input, and a loss budget in kWh/kWp.
 * `shading` is the fraction of energy lost to shade. Availability is included here.
 */
export function pvOutput(resource, { tiltDeg, azimuthDeg, mounting, module, shading = 0, losses = LOSSES }) {
  const { global, effective } = planeOfArray(resource, { tiltDeg, azimuthDeg })
  const moduleEfficiency = module.powerW / 1000 / (module.lengthM * module.widthM)
  const steps = [['shading', shading], ...Object.entries(losses).map(([name, r]) => [name, r.value])]
  const keep = steps.reduce((k, [, v]) => k * (1 - v), 1)
  const dcPerKw = new Float64Array(HOURS)
  let irradiation = 0, afterReflection = 0, afterTemperature = 0, maxCellC = -Infinity
  for (let h = 0; h < HOURS; h++) {
    if (effective[h] <= 0) continue
    const cellC = cellTemperature(resource.tempC[h], global[h], moduleEfficiency, mounting)
    const power = Math.max(0, effective[h] / 1000 * (1 + module.tempCoeffPmax * (cellC - 25)))
    irradiation += global[h] / 1000
    afterReflection += effective[h] / 1000
    afterTemperature += power
    dcPerKw[h] = power * keep
    if (cellC > maxCellC) maxCellC = cellC
  }
  let energy = afterTemperature
  const budget = [
    { name: 'reflection', kwhPerKw: irradiation - afterReflection },
    { name: 'temperature', kwhPerKw: afterReflection - afterTemperature },
  ]
  for (const [name, fraction] of steps) {
    budget.push({ name, kwhPerKw: energy * fraction })
    energy *= 1 - fraction
  }
  return { dcPerKw, irradiationKwhPerM2: irradiation, budget, dcKwhPerKw: energy, maxCellC }
}

/** Best fixed tilt for yearly irradiation, in whole degrees. Panels face the equator unless told otherwise. */
export function optimalTilt(resource, azimuthDeg = resource.lat >= 0 ? 180 : 0) {
  const yearly = tiltDeg => planeOfArray(resource, { tiltDeg, azimuthDeg }).effective.reduce((a, b) => a + b, 0)
  let low = 0, high = 65
  while (high - low > 2) {
    const a = low + Math.floor((high - low) / 3), b = high - Math.floor((high - low) / 3)
    if (yearly(a) < yearly(b)) low = a
    else high = b
  }
  const best = [low, low + 1, high].reduce((x, y) => (yearly(y) > yearly(x) ? y : x))
  return { tiltDeg: best, azimuthDeg }
}
