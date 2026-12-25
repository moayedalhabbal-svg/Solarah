// Starting values for the appliance list. They are ordinary planning figures without a
// single source (UNVERIFIED), and the user can change watts, number and hours.
// `watts` is average power while in use, so a fridge is well below its nameplate.
// `where` says who is offered it: homes, businesses or both. `openHour` is the starting hour in a business.
// `season: 'hot'` counts the appliance only on days averaging above COOLING_DAY_MEAN_C.
const a = (id, name, watts, hoursPerDay, startHour, { season = 'all', where = 'both', openHour = startHour } = {}) =>
  Object.freeze({ id, name, watts, hoursPerDay, startHour, season, where, openHour })

export const COOLING_DAY_MEAN_C = 22

export const APPLIANCES = Object.freeze([
  a('ac', 'Air conditioning', 1500, 8, 14, { season: 'hot', openHour: 9 }),
  a('fan', 'Fan', 60, 8, 14, { season: 'hot', openHour: 9 }),
  a('lights', 'Lighting', 100, 6, 18, { openHour: 9 }),
  a('pc', 'Computer and internet', 100, 8, 9),
  a('fridge', 'Refrigerator', 60, 24, 0),
  a('tv', 'TV and entertainment', 150, 5, 18, { openHour: 9 }),
  a('wm', 'Washing machine', 500, 1, 11, { where: 'home' }),
  a('dish', 'Dishwasher', 900, 1, 20, { where: 'home' }),
  a('oven', 'Electric oven', 1500, 1, 17, { where: 'home' }),
  a('micro', 'Microwave', 1000, 0.5, 13),
  a('coffee', 'Coffee machine', 1000, 1, 8, { where: 'work' }),
  a('printer', 'Printer', 100, 3, 9, { where: 'work' }),
  a('server', 'Server', 300, 24, 0, { where: 'work' }),
  a('water', 'Water heater', 2000, 2, 6, { openHour: 8 }),
  a('pump', 'Water pump', 750, 3, 9),
  a('ev', 'Electric car charger', 3500, 3, 22, { openHour: 9 }),
])

export const applianceById = id => APPLIANCES.find(x => x.id === id)
/** What a home or a business is offered. */
export const appliancesFor = sector => APPLIANCES.filter(x => x.where !== (sector === 'residential' ? 'work' : 'home'))
