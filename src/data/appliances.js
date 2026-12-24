// Starting values for the appliance list. They are ordinary planning figures without a
// single source (UNVERIFIED), and the user can change watts, number and hours.
// `watts` is average power while in use, so a fridge is well below its nameplate.
// `season: 'hot'` counts the appliance only on days averaging above COOLING_DAY_MEAN_C.
const a = (id, name, watts, hoursPerDay, startHour, season = 'all') => Object.freeze({ id, name, watts, hoursPerDay, startHour, season })

export const COOLING_DAY_MEAN_C = 22

export const APPLIANCES = Object.freeze([
  a('ac', 'Air conditioning', 1500, 8, 14, 'hot'),
  a('fridge', 'Refrigerator', 60, 24, 0),
  a('wm', 'Washing machine', 500, 1, 11),
  a('tv', 'TV and entertainment', 150, 5, 18),
  a('lights', 'Lighting', 100, 6, 18),
  a('water', 'Water heater', 2000, 2, 6),
  a('pc', 'Computer and internet', 100, 8, 9),
  a('pump', 'Water pump', 750, 3, 9),
])

export const applianceById = id => APPLIANCES.find(x => x.id === id)
