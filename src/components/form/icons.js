import {
  AirVent, Banknote, Building, Building2, CalendarClock, CarFront, Coffee, CookingPot, Droplets, Factory, Fan, FileSpreadsheet, Flame, Gauge, Hospital, Hotel, House, Laptop, LayoutGrid,
  Lightbulb, Microwave, Moon, Mountain, PiggyBank, PlugZap, Printer, Refrigerator, Ruler, School, Server, ShieldCheck, ShoppingBag, Sprout, Store, Sun, SunMedium, Tv, Utensils, UtilityPole, Warehouse, WashingMachine, Waves,
} from 'lucide-react'

export const SECTOR_ICONS = { residential: House, commercial: Building2, industrial: Factory }
export const METHOD_ICONS = { bill: Banknote, appliances: PlugZap, energy: Gauge, floorArea: Ruler, meter: FileSpreadsheet }
export const CONNECTION_ICONS = { grid: UtilityPole, offGrid: Mountain }
export const BUSINESS_ICONS = { office_sm: Building, office_lg: Building2, retail: Store, mall: ShoppingBag, hotel: Hotel, restaurant: Utensils, hospital: Hospital, school: School, warehouse: Warehouse }
export const SHIFT_ICONS = { one: Sun, two: CalendarClock, three: Moon }
export const ROOF_ICONS = { flat: LayoutGrid, pitched: House, ground: Sprout }
export const GOAL_ICONS = { lowestCost: PiggyBank, backup: ShieldCheck, maxSolar: SunMedium }
export const APPLIANCE_ICONS = {
  ac: AirVent, fan: Fan, lights: Lightbulb, pc: Laptop, fridge: Refrigerator, tv: Tv, wm: WashingMachine, dish: Waves, oven: CookingPot, micro: Microwave,
  coffee: Coffee, printer: Printer, server: Server, water: Flame, pump: Droplets, ev: CarFront,
}
