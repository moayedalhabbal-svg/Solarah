// Every external number in src/data points here by source id.
// `accessed` is the day the page or document was read.
//
// Confidence used on records:
//   high       read directly in the primary document
//   medium     reported by secondary sources that agree, or primary with a stated gap
//   low        indicative only: thin, commercial or conflicting sources
//   unverified an assumption with no source; must be listed in VALIDATION.md
export const CONFIDENCE = ['high', 'medium', 'low', 'unverified']

const ACCESSED = '2026-12-24'
const src = (name, url, year) => Object.freeze({ name, url, year, accessed: ACCESSED })

export const SOURCES = Object.freeze({
  nasaPower: src('NASA POWER, hourly and monthly API', 'https://power.larc.nasa.gov/docs/services/api/', 2026),
  egypteraApr26: src('EgyptERA, electricity tariff from April 2026', 'https://egyptera.org/en/TarrifApril2026.aspx', 2026),
  egypteraAug26: src('EgyptERA statement of August 2026, as reported by Shof News', 'https://shofnews.com/166308/sharaeh-kahraba-misr-2026/', 2026),
  egypteraCirc4: src('EgyptERA periodical book no. 4 of 2026, net metering rules', 'https://egyptera.org/ar/Download/journal/2026/4_2026.pdf', 2026),
  borsa2020: src('Al Borsa News on EgyptERA net metering recommendations', 'https://www.alborsaanews.com/2020/03/11/1306574', 2020),
  dewaSlab: src('DEWA slab tariff', 'https://www.dewa.gov.ae/en/consumer/billing/slab-tariff', 2026),
  dewaShams: src('DEWA Shams Dubai FAQ', 'https://www.dewa.gov.ae/en/consumer/solar-community/shams-dubai/shams-dubai-faq', 2026),
  saudi: src('Saudi electricity tariff guide', 'https://saudihomeenergy.com/en/guides/saudi-electricity-tariff/', 2026),
  saudi2027: src('Clenergize, Saudi electricity tariff 2027', 'https://clenergize.com/saudi-electricity-tariff-2027/', 2026),
  jordan: src('Jordan EMRC retail tariff booklet, published by NEPCO', 'https://www.nepco.com.jo/assets/doc/tariff.pdf', 2022),
  morocco: src('Kherba, ONEE household tariffs', 'https://kherba.com/tarifs', 2026),
  eurostatHome: src('Eurostat nrg_pc_204, household electricity prices, 2026-S1', 'https://ec.europa.eu/eurostat/databrowser/view/nrg_pc_204/default/table', 2026),
  eurostatBusiness: src('Eurostat nrg_pc_205, non-household electricity prices, 2026-S1', 'https://ec.europa.eu/eurostat/databrowser/view/nrg_pc_205/default/table', 2026),
  ofgemCap: src('Ofgem energy price cap', 'https://www.ofgem.gov.uk/your-energy-supply/your-energy-bill/energy-price-cap-unit-rates-and-standing-charges', 2026),
  ofgemSeg: src('Ofgem Smart Export Guarantee annual report 2025-26', 'https://www.ofgem.gov.uk/transparency-document/smart-export-guarantee-seg-annual-report-april-2025-march-2026', 2026),
  desnz341: src('UK DESNZ table 3.4.2, non-domestic prices, Q3 2026', 'https://assets.publishing.service.gov.uk/media/6b229fbffb80a545f4290f75/table_341.xlsx', 2026),
  eia: src('US EIA Electric Power Monthly, table 5.6.A, October 2026', 'https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_6_a', 2026),
  oeb: src('Ontario Energy Board, prices from 1 November 2026', 'https://www.oeb.ca/newsroom/2026/ontario-energy-board-announces-changes-electricity-prices-households-small-businesses', 2026),
  nepra: src('NEPRA tariff rationalisation decision, 11 February 2026, Annex C', 'https://nepra.org.pk/tariff/Tariff/Ex-WAPDA%20DISCOS/2026/TRF-100%20XWDISCOS%20AND%20KE%20RATIONALIZATION%20OF%20TARIFF%2011-02-2026%202935-57.pdf', 2026),
  nepraProsumer: src('Summary of the NEPRA Prosumer Regulations 2026', 'https://www.solarcitizen.com.pk/nepra-prosumer-regulations-2026/', 2026),
  nerc: src('NERC order 2026/125, Eko Electricity Distribution, December 2026', 'https://nerc.gov.ng/wp-content/uploads/2026/12/EKEDP_HOLDCO_YSS_December_2026_125.pdf', 2026),
  eskom: src('Eskom tariffs and charges booklet 2026/27', 'https://www.eskom.co.za/distribution/wp-content/uploads/2026/07/Eskom-Tariff-booklet_Final.pdf', 2026),
  germanyEeg: src('1KOMMA5, feed-in rates from 1 August 2026 (citing Bundesnetzagentur)', 'https://1komma5.com/de/solaranlage/einspeiseverguetung-photovoltaik/', 2026),
  dutchNetting: src('Dutch government, netting scheme ends', 'https://business.gov.nl/amendments/netting-scheme-solar-panels-ends/', 2026),
  jordanBylaw: src('EcoMENA on Jordan bylaw 58 of 2024', 'https://www.ecomena.org/jordans-solar-surge-policy-shifts-and-tech-innovations-fuel-distributed-pv-growth/', 2024),
  exchangeRate: src('Rates by Exchange Rate API', 'https://www.exchangerate-api.com', 2026),
  emberOwid: src('Ember and Energy Institute, via Our World in Data', 'https://ourworldindata.org/grapher/carbon-intensity-electricity', 2026),
  pvps2026: src('IEA PVPS, Trends in Photovoltaic Applications 2026, chapter 6', 'https://iea-pvps.org/wp-content/uploads/2026/09/Trends-In-PV-Applications-2026.pdf', 2026),
  lbnl2026: src('Berkeley Lab, Distributed Solar and Storage 2026 Data Update, p. 36', 'https://eta-publications.lbl.gov/sites/default/files/2026-08/distributed_solar_storage-2026_data_update_final.pdf', 2026),
  irena2025: src('IRENA, Renewable Power Generation Costs in 2025, section 3.5', 'https://www.irena.org/-/media/Files/IRENA/Agency/Publication/2026/Jul/IRENA_TEC_RPGC_in_2025_2026.pdf', 2026),
  egyptHomeCost: src('Reslink, Ases Kahraba and Mahmoud Darwish Group price guides', 'https://www.aseskahraba.com/en/blog/solar-system-cost-egypt-2026/', 2026),
  egyptBusinessCost: src('Mimah, Egypt tariff and solar payback guide', 'https://mimah.net/posts/egypt-electricity-tariff-solar-savings-2026', 2026),
  egyptBatteryCost: src('Ases Kahraba, solar and battery guide', 'https://www.aseskahraba.com/en/blog/solar-battery-electrical-integration/', 2026),
  usBatteryCost: src('Electrify Guide and Jouleio home battery price guides', 'https://electrifyguide.com/home-battery-cost-per-kwh-2026-complete-pricing-guide/', 2026),
  nrelEulp: src('NREL End-Use Load Profiles for the U.S. Building Stock, 2021 release, TMY3', 'https://data.openei.org/submissions/4520', 2021),
  pvlibLosses: src('pvlib, pvwatts_losses defaults (NREL PVWatts loss model)', 'https://github.com/pvlib/pvlib-python/blob/main/pvlib/pvsystem.py', 2026),
  pvlibThermal: src('pvlib, PVsyst cell temperature parameters', 'https://github.com/pvlib/pvlib-python/blob/main/pvlib/temperature.py', 2026),
  pvlibIam: src('pvlib, ASHRAE incidence angle modifier', 'https://github.com/pvlib/pvlib-python/blob/main/pvlib/iam.py', 2026),
  elandPv: src('Eland Cables, Photovoltaic Solar H1Z2Z2-K datasheet (EN 50618)', 'https://www.elandcables.com/media/uluhjuev/photovoltaic-solar-h1z2z2-k-cable-datasheet.pdf', 2026),
  alfanarLv: src('alfanar LV Power Cables catalogue, CU/XLPE/PVC table p. 43, derating table C.2', 'https://www.alfanar.com/catalogs/cables_wires/LV_power_cables.pdf', 2026),
  weidmullerFuse: src('Weidmüller PV Fact Sheet 03, DC fuses (quoting IEC 62548:2016)', 'https://www.bimblesolar.com/docs/03_PV-Fact-Sheet-CB-Fuses_EN.pdf', 2023),
  jordanKurtz: src('Jordan and Kurtz, Photovoltaic Degradation Rates: An Analytical Review', 'https://research-hub.nrel.gov/en/publications/photovoltaic-degradation-rates-an-analytical-review-2/', 2013),
  smaIsolation: src('SMA operating manual, Disconnecting the Inverter from Voltage Sources', 'https://manuals.sma.de/STP50-40/en-US/489941643.html', 2026),
  smaSafety: src('SMA operating manual, Important Safety Information', 'https://manuals.sma.de/STP50-40/en-US/388638859.html', 2026),
  smaPeople: src('SMA operating manual, Target Group', 'https://manuals.sma.de/STP50-40/en-US/535576587.html', 2026),
  jinkoManual: src('JinkoSolar, Photovoltaic Module Installation Manual, edition 03/2021', 'https://www.jinkosolar.com/uploads/604b2316/TUV%20Manual%20IEC2005%20(2021.03&ef&bc&89.pdf', 2021),
  trinaManual: src('Trina Solar, Installation Manual, IEC and UL version, July 2017', 'https://cdn.shopify.com/s/files/1/0079/6003/5417/files/Trina-Solar-Panel-Installation-Manual-IEC-UL-July-2017-EN.pdf', 2017),
  iec62446: src('IEC 62446-1, contents page: tests and documents for grid-connected PV', 'https://www.vde-verlag.de/iec-normen/preview-pdf/info_iec62446-1{ed1.0}b.pdf', 2016),
  dewaProcess: src('DEWA, solar connection process', 'https://www.dewa.gov.ae/en/consumer/solar-community/connection-process', 2026),
  walesGrid: src('Welsh Government, Connecting on-site generation to the grid: technical note', 'https://www.gov.wales/node/76706', 2026),
  mastr: src('Verbraucherzentrale, Marktstammdatenregister', 'https://www.verbraucherzentrale.de/wissen/energie/erneuerbare-energien/marktstammdatenregister-besitzer-muessen-solaranlagen-und-co-anmelden-33124', 2026),
  cecModules: src('CEC module library distributed with NREL SAM', 'https://github.com/NREL/SAM/blob/develop/deploy/libraries/CEC%20Modules.csv', 2026),
})

/** A sourced number. `source` is a key of SOURCES, or null for an unverified assumption. */
export function record(value, unit, source, confidence, note = '') {
  if (!CONFIDENCE.includes(confidence)) throw new Error(`Unknown confidence: ${confidence}`)
  if (source !== null && !SOURCES[source]) throw new Error(`Unknown source: ${source}`)
  if (source === null && confidence !== 'unverified') throw new Error('A record without a source must be unverified')
  return Object.freeze({ value, unit, source, confidence, note })
}
