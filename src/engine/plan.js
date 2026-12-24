// Lists derived from a finished design: which panel is in which string, and the parts to buy.

/** One entry per string: { inverter, tracker, string, panels }. */
export function listStrings({ inverter }) {
  return inverter.layouts.flatMap((layout, i) => layout.trackers.flatMap(t =>
    Array.from({ length: t.strings }, (_, s) => ({ inverter: i + 1, tracker: t.tracker, string: s + 1, panels: t.modulesPerString }))))
}

/** Groups inverters that are wired the same way: [{ units: [1, 2], trackers }]. */
export function groupLayouts({ inverter }) {
  const groups = new Map()
  inverter.layouts.forEach((layout, i) => {
    const key = JSON.stringify(layout.trackers)
    if (!groups.has(key)) groups.set(key, { units: [], trackers: layout.trackers, panels: layout.panels })
    groups.get(key).units.push(i + 1)
  })
  return [...groups.values()]
}

/** Parts with quantities. `id` names the part; `values` fill its description. */
export function partsList(design) {
  const { module, panelCount, inverter, battery, electrical: e, systemType } = design
  const strings = listStrings(design).length
  const phases = inverter.model.phases
  const parts = [
    { id: 'panel', quantity: panelCount, unit: 'pcs', values: { model: `${module.maker} ${module.model}`, watts: module.powerW } },
    { id: 'frame', quantity: panelCount, unit: 'panels', values: {} },
    { id: 'inverter', quantity: inverter.units, unit: 'pcs', values: { model: `${inverter.model.maker} ${inverter.model.model}` } },
  ]
  if (battery) parts.push({ id: 'battery', quantity: battery.quantity, unit: 'pcs', values: { model: `${battery.model.maker} ${battery.model.model}` } })
  parts.push(
    // A positive and a negative cable for every string.
    { id: 'dcCable', quantity: Math.ceil(2 * strings * e.string.lengthM), unit: 'm', values: { size: e.string.sizeMm2 } },
    { id: 'connectors', quantity: 2 * strings, unit: 'pairs', values: {} },
    { id: 'dcIsolator', quantity: inverter.units, unit: 'pcs', values: { volts: Math.ceil(inverter.coldVocV) } },
    { id: 'dcSurge', quantity: inverter.units, unit: 'pcs', values: { volts: Math.ceil(inverter.coldVocV) } },
  )
  if (e.fuse.required) parts.push({ id: 'stringFuse', quantity: 2 * strings, unit: 'pcs', values: { amps: e.fuse.sizeA } })
  parts.push(
    { id: 'acCable', quantity: Math.ceil(inverter.units * e.inverterAc.lengthM * (e.inverterAc.runs ?? 1)), unit: 'm', values: { size: e.inverterAc.sizeMm2, cores: phases === 3 ? 5 : 3 } },
    { id: 'acBreaker', quantity: inverter.units, unit: 'pcs', values: { amps: e.inverterAc.breakerA, poles: phases === 3 ? 4 : 2 } },
    { id: 'rcd', quantity: inverter.units, unit: 'pcs', values: { type: e.rcd.type } },
    { id: 'acSurge', quantity: 1, unit: 'pcs', values: {} },
  )
  if (e.mainAc) {
    parts.push(
      { id: 'mainCable', quantity: Math.ceil(e.mainAc.lengthM * (e.mainAc.runs ?? 1)), unit: 'm', values: { size: e.mainAc.sizeMm2 } },
      { id: 'mainBreaker', quantity: 1, unit: 'pcs', values: { amps: e.mainAc.breakerA } },
    )
  }
  if (battery) {
    parts.push(
      { id: 'batteryCable', quantity: Math.ceil(2 * inverter.units * e.battery.lengthM * (e.battery.runs ?? 1)), unit: 'm', values: { size: e.battery.sizeMm2 } },
      { id: 'batteryBreaker', quantity: inverter.units, unit: 'pcs', values: { amps: e.battery.breakerA } },
    )
  }
  if (systemType === 'hybrid') parts.push({ id: 'backupBoard', quantity: 1, unit: 'pcs', values: {} })
  parts.push({ id: 'earthing', quantity: 1, unit: 'set', values: {} })
  return parts
}
