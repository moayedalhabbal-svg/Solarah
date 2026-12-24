import { record } from './sources.js'

// Cable tables from manufacturers. National wiring rules override them.
// Each row: size mm², resistance ohm/km at 90 °C, current rating A.

// H1Z2Z2-K solar cable, "two cables adjacent on a surface", air up to 60 °C.
export const DC_CABLES = Object.freeze({
  source: 'elandPv', confidence: 'high',
  rows: [
    [4, 6.490, 44], [6, 4.322, 57], [10, 2.486, 79], [16, 1.581, 107], [25, 1.013, 142], [35, 0.720, 176],
    [50, 0.501, 221], [70, 0.353, 278], [95, 0.267, 333], [120, 0.209, 390], [150, 0.168, 453], [185, 0.137, 515],
  ],
  // Cables behind panels run hotter than the air. This is the datasheet factor for 70 °C.
  hotRoofFactor: record(0.91, 'factor', 'elandPv', 'high', 'Surroundings at 70 °C, behind panels on a roof'),
})

// Copper, XLPE insulated, 0.6/1 kV, in free air at 40 °C.
export const AC_CABLES = Object.freeze({
  source: 'alfanarLv', confidence: 'high',
  singlePhase: [[2.5, 9.4485, 36], [4, 5.8783, 48], [6, 3.9274, 61], [10, 2.3336, 82], [16, 1.4667, 110], [25, 0.9275, 149], [35, 0.6688, 183]],
  threePhase: [
    [2.5, 9.4485, 30], [4, 5.8783, 40], [6, 3.9274, 51], [10, 2.3336, 70], [16, 1.4667, 93], [25, 0.9275, 126], [35, 0.6688, 141],
    [50, 0.4944, 173], [70, 0.3431, 220], [95, 0.2481, 271], [120, 0.1976, 317], [150, 0.1612, 360], [185, 0.1302, 416], [240, 0.1012, 495], [300, 0.0829, 570],
  ],
  // [air temperature °C, factor]
  airTemperature: [[10, 1.26], [15, 1.23], [20, 1.19], [25, 1.14], [30, 1.10], [35, 1.05], [40, 1.00], [45, 0.96], [50, 0.90], [55, 0.84], [60, 0.78]],
})

export const CABLE_RULES = Object.freeze({
  reactanceOhmPerKm: record(0.08, 'ohm/km', null, 'unverified', 'Usual value for low-voltage multi-core cable'),
  currentMargin: record(1.25, 'factor', 'weidmullerFuse', 'medium', 'Margin over short-circuit current for sunlight above 1,000 W/m². Also used for the inverter output, which runs at full power for hours'),
  stringFuse: record(1.5, 'factor', 'weidmullerFuse', 'medium', 'String fuse rating over module short-circuit current'),
  maxDcDrop: record(0.015, 'fraction', null, 'unverified', 'Design target at full power'),
  maxAcDrop: record(0.02, 'fraction', null, 'unverified', 'Design target at full power'),
  maxBatteryDrop: record(0.01, 'fraction', null, 'unverified', 'Design target at full power'),
})

// Standard breaker and fuse sizes in amperes.
export const BREAKER_SIZES_A = Object.freeze([6, 10, 13, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200])
