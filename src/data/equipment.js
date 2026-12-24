// Real products, copied from the manufacturers' datasheets on 2026-12-24.
// They are reference parts used to check a design electrically. Listing one is not a
// recommendation, and Solarah has no relationship with any manufacturer.
//
// Temperature coefficients are fractions per °C. Voltages are DC unless named otherwise.
const ACCESSED = '2026-12-24'
const freeze = list => Object.freeze(list.map(x => Object.freeze({ ...x, accessed: ACCESSED })))

export const MODULES = freeze([
  {
    id: 'trina-440', maker: 'Trina Solar', model: 'TSM-440NEG9R.28',
    powerW: 440, voc: 52.2, vmp: 44.0, isc: 10.67, imp: 10.01,
    tempCoeffPmax: -0.0029, tempCoeffVoc: -0.0024, tempCoeffIsc: 0.0004, noctC: 43,
    lengthM: 1.762, widthM: 1.134, thicknessM: 0.030, weightKg: 21.0,
    maxSystemV: 1500, maxFuseA: 25, productWarrantyYears: 15, powerWarrantyYears: 30,
    datasheet: 'https://www-cdn.trinasolar.com/wwwstorage/sites/6/DT-M-0043-APAC-EN-Datasheet_210R_NEG9R.28_440-470-EN_2025_D_web.pdf',
  },
  {
    id: 'jinko-570', maker: 'JinkoSolar', model: 'JKM570N-72HL4-BDV',
    powerW: 570, voc: 51.07, vmp: 42.29, isc: 14.25, imp: 13.48,
    tempCoeffPmax: -0.0030, tempCoeffVoc: -0.0025, tempCoeffIsc: 0.00046, noctC: 45,
    lengthM: 2.278, widthM: 1.134, thicknessM: 0.030, weightKg: 32,
    maxSystemV: 1500, maxFuseA: 30, productWarrantyYears: null, powerWarrantyYears: null,
    datasheet: 'https://usercontent.one/wp/www.gingroup.it/wp-content/uploads/2024/01/Jinko-Tiger-Neo-72HL4-BDV-DS-EN.pdf',
  },
  {
    id: 'longi-580', maker: 'LONGi', model: 'LR5-72HTH-580M',
    powerW: 580, voc: 52.21, vmp: 44.06, isc: 14.20, imp: 13.17,
    tempCoeffPmax: -0.0029, tempCoeffVoc: -0.0023, tempCoeffIsc: 0.0005, noctC: 45,
    lengthM: 2.278, widthM: 1.134, thicknessM: 0.030, weightKg: 27.2,
    maxSystemV: 1500, maxFuseA: 25, productWarrantyYears: null, powerWarrantyYears: 25,
    datasheet: 'https://krannich-solar.com/fileadmin/user_upload/JP/Datasheets/Module/Longi/240530_LR_5_72_HTH_565_585_M_Explorer_newspec_20240116cplite_cf0147fede.pdf',
  },
  {
    id: 'ja-580', maker: 'JA Solar', model: 'JAM72D40-580/MB',
    powerW: 580, voc: 51.95, vmp: 44.02, isc: 13.84, imp: 13.17,
    tempCoeffPmax: -0.0029, tempCoeffVoc: -0.0025, tempCoeffIsc: 0.00045, noctC: 45,
    lengthM: 2.278, widthM: 1.134, thicknessM: 0.030, weightKg: 31.8,
    maxSystemV: 1500, maxFuseA: 30, productWarrantyYears: null, powerWarrantyYears: null,
    datasheet: 'https://ressupply.com/documents/ja_solar/JAM72D40-580-605-MB-US_Data_Sheet.pdf',
  },
])

const SUNGROW = 'https://info-support.sungrowpower.com/application/pdf'

// maxInputA and maxShortCircuitA list one value for each MPP tracker.
// maxPvKw is the datasheet's recommended limit, or null when it gives none.
// batteryV and backup are null on inverters that only work beside a live grid.
export const INVERTERS = freeze([
  {
    id: 'sg3rs', maker: 'Sungrow', model: 'SG3.0RS', acPowerKw: 3.0, phases: 1, maxDcV: 600, mpptMinV: 40, mpptMaxV: 560, startV: 50,
    stringsPerMppt: [1, 1], maxInputA: [16, 16], maxShortCircuitA: [20, 20], maxPvKw: 4.5, maxAcA: 13.7, efficiency: 0.970,
    batteryV: null, backup: null, weightKg: 10, datasheet: `${SUNGROW}/2022/04/15/DS_20220331_SG3.0_5.0RS_Datasheet_V12_EN%EF%BC%88AU%20DC%20switch%EF%BC%89.pdf`,
  },
  {
    id: 'sg5rs', maker: 'Sungrow', model: 'SG5.0RS', acPowerKw: 4.999, phases: 1, maxDcV: 600, mpptMinV: 40, mpptMaxV: 560, startV: 50,
    stringsPerMppt: [1, 1], maxInputA: [16, 16], maxShortCircuitA: [20, 20], maxPvKw: 7.5, maxAcA: 21.7, efficiency: 0.973,
    batteryV: null, backup: null, weightKg: 10, datasheet: `${SUNGROW}/2022/04/15/DS_20220331_SG3.0_5.0RS_Datasheet_V12_EN%EF%BC%88AU%20DC%20switch%EF%BC%89.pdf`,
  },
  {
    id: 'sg8rt', maker: 'Sungrow', model: 'SG8.0RT', acPowerKw: 8.0, phases: 3, maxDcV: 1100, mpptMinV: 160, mpptMaxV: 1000, startV: 180,
    stringsPerMppt: [2, 1], maxInputA: [32, 16], maxShortCircuitA: [40, 20], maxPvKw: 12, maxAcA: 12.2, efficiency: 0.978,
    batteryV: null, backup: null, weightKg: 18, datasheet: `${SUNGROW}/2024/09/13/DS_20240828_SG5.0_7.0_8.0_10RT_Datasheet_V14_EN(AU).pdf`,
  },
  {
    id: 'sg10rt', maker: 'Sungrow', model: 'SG10RT', acPowerKw: 9.999, phases: 3, maxDcV: 1100, mpptMinV: 160, mpptMaxV: 1000, startV: 180,
    stringsPerMppt: [2, 1], maxInputA: [32, 16], maxShortCircuitA: [40, 20], maxPvKw: 15, maxAcA: 15.2, efficiency: 0.979,
    batteryV: null, backup: null, weightKg: 18, datasheet: `${SUNGROW}/2024/09/13/DS_20240828_SG5.0_7.0_8.0_10RT_Datasheet_V14_EN(AU).pdf`,
  },
  {
    id: 'sg20rt', maker: 'Sungrow', model: 'SG20RT-P2', acPowerKw: 20, phases: 3, maxDcV: 1100, mpptMinV: 160, mpptMaxV: 1000, startV: 180,
    stringsPerMppt: [2, 2], maxInputA: [32, 32], maxShortCircuitA: [40, 40], maxPvKw: 30, maxAcA: 31.9, efficiency: 0.979,
    batteryV: null, backup: null, weightKg: 22, datasheet: `${SUNGROW}/2023/11/24/DS_20231113_SG15_17_20RT-P2_Datasheet_V2_EN.pdf`,
  },
  {
    id: 'sg33cx', maker: 'Sungrow', model: 'SG33CX-P2', acPowerKw: 33, phases: 3, maxDcV: 1100, mpptMinV: 160, mpptMaxV: 1000, startV: 200,
    stringsPerMppt: [2, 2, 2], maxInputA: [30, 30, 30], maxShortCircuitA: [40, 40, 40], maxPvKw: 46.2, maxAcA: 55.2, efficiency: 0.983,
    batteryV: null, backup: null, weightKg: 38, datasheet: `${SUNGROW}/2025/05/14/DS_20250418_SG25_30_33CX-P2_Datasheet_V16_EN%EF%BC%88India%EF%BC%89.pdf`,
  },
  {
    id: 'hw50', maker: 'Huawei', model: 'SUN2000-50KTL-M3', acPowerKw: 50, phases: 3, maxDcV: 1100, mpptMinV: 200, mpptMaxV: 1000, startV: 200,
    stringsPerMppt: [2, 2, 2, 2], maxInputA: [30, 30, 30, 30], maxShortCircuitA: [40, 40, 40, 40], maxPvKw: null, maxAcA: 79.8, efficiency: 0.980,
    batteryV: null, backup: null, weightKg: 49, datasheet: 'https://solar.huawei.com/-/media/Solar/attachment/pdf/eu/datasheet/SUN2000-50kTL-M3-Datasheet.pdf',
  },
  {
    id: 'sg110cx', maker: 'Sungrow', model: 'SG110CX', acPowerKw: 110, phases: 3, maxDcV: 1100, mpptMinV: 200, mpptMaxV: 1000, startV: 250,
    stringsPerMppt: Array(9).fill(2), maxInputA: Array(9).fill(26), maxShortCircuitA: Array(9).fill(40), maxPvKw: null, maxAcA: 158.8, efficiency: 0.985,
    batteryV: null, backup: null, weightKg: 89, datasheet: 'https://uk.sungrowpower.com/upload/file/20230302/EN%20DS%20SG110CX%20V112%20Premium%20Datasheet.pdf',
  },
  // Hybrid inverters, used when the design has a battery or no grid.
  {
    id: 'deye5', maker: 'Deye', model: 'SUN-5K-SG04LP1-EU', acPowerKw: 5, phases: 1, maxDcV: 500, mpptMinV: 150, mpptMaxV: 425, startV: 125,
    stringsPerMppt: [1, 1], maxInputA: [13, 13], maxShortCircuitA: [17, 17], maxPvKw: 6.5, maxAcA: 25, efficiency: 0.965,
    batteryV: [40, 60], batteryMaxA: 120, backup: { powerKw: 5, offGrid: true }, weightKg: 15,
    datasheet: 'https://nl.deyeinverter.com/deyeinverter/2023/12/18/datasheet_sun-3-6k-sg04lp1_231218_en.pdf',
  },
  {
    id: 'sh10rt', maker: 'Sungrow', model: 'SH10RT', acPowerKw: 10, phases: 3, maxDcV: 1000, mpptMinV: 200, mpptMaxV: 950, startV: 250,
    stringsPerMppt: [1, 2], maxInputA: [12.5, 25], maxShortCircuitA: [16, 32], maxPvKw: 15, maxAcA: 15.2, efficiency: 0.979,
    batteryV: [150, 600], batteryMaxA: 30, backup: { powerKw: 10, offGrid: false }, weightKg: 27,
    datasheet: 'https://uk.sungrowpower.com/upload/file/20230123/EN%20DS%20SH5.0RT%206.0RT%208.0RT%2010RT%20Datasheet.pdf',
  },
  {
    id: 'deye12', maker: 'Deye', model: 'SUN-12K-SG04LP3-EU', acPowerKw: 12, phases: 3, maxDcV: 800, mpptMinV: 200, mpptMaxV: 650, startV: 160,
    stringsPerMppt: [2, 1], maxInputA: [26, 13], maxShortCircuitA: [34, 17], maxPvKw: 15.6, maxAcA: 20, efficiency: 0.970,
    batteryV: [40, 60], batteryMaxA: 240, backup: { powerKw: 12, offGrid: true }, weightKg: 38,
    datasheet: 'https://www.deyeinverter.com/deyeinverter/2023/12/11/datasheet_sun-5-12k-sg04lp3_231211_en.pdf',
  },
])

const BYD = {
  maker: 'BYD', minSoc: 0, roundTripEfficiency: 0.96, cycleLife: null, cycleDepth: null, warrantyYears: 10,
  compatible: 'Only inverters on BYD\'s compatible inverter list.',
  datasheet: 'https://www.bydbatterybox.com/uploads/downloads/Datasheet%20HVS%20%26%20HVM%20V1.1_AU-652ce7e1cd83b.pdf',
}

export const BATTERIES = freeze([
  {
    id: 'us5000', maker: 'Pylontech', model: 'US5000', nominalKwh: 4.8, usableKwh: 4.56, nominalV: 48, minV: 44.5, maxV: 53.5,
    powerKw: 2.4, minSoc: 0.05, roundTripEfficiency: null, cycleLife: 6000, cycleDepth: 0.95, warrantyYears: null, weightKg: 38,
    compatible: '48 V hybrid inverters that support Pylontech communication.', datasheet: 'https://portal.segen.co.uk/reseller/docs/US5000%20spec.pdf',
  },
  { ...BYD, id: 'hvs51', model: 'Battery-Box Premium HVS 5.1', nominalKwh: 5.12, usableKwh: 5.12, nominalV: 204.8, minV: 160, maxV: 240, powerKw: 5.12, weightKg: 91 },
  { ...BYD, id: 'hvs102', model: 'Battery-Box Premium HVS 10.2', nominalKwh: 10.24, usableKwh: 10.24, nominalV: 409.6, minV: 320, maxV: 480, powerKw: 10.24, weightKg: 167 },
  { ...BYD, id: 'hvm110', model: 'Battery-Box Premium HVM 11.0', nominalKwh: 11.04, usableKwh: 11.04, nominalV: 204.8, minV: 160, maxV: 236, powerKw: 10.24, weightKg: 167 },
  { ...BYD, id: 'hvm221', model: 'Battery-Box Premium HVM 22.1', nominalKwh: 22.08, usableKwh: 22.08, nominalV: 409.6, minV: 320, maxV: 472, powerKw: 20.48, weightKg: 319 },
])
