# Engineering changes in version 3

This compares the calculation on the public site before this revision (commit `2763a84`) with the new engine
(version 3.0.0) for the reference cases A to M. The old engine was run again for this table.

The two are different models, so almost every value moves by more than 5%. The reasons are below. No formula
was adjusted to reach a wanted result.

## Before and after

**How to read it.** Both columns are in US dollars, because the old site knew no other currency. New results are converted at the
rates of 24 December 2026. "Never" means not within 25 years. The old site had one price for each region of the world, so its savings use that
price or the one given in the case.

| Case | Use, kWh/day | Panels, kWp | Inverter, kW | Battery, kWh | Yield, kWh per kWp |
|---|---|---|---|---|---|
| A | 21.1 → 10.1 (−52%) | 4.4 → 2.2 (−50%) | 5.3 → 5.0 (−6%) | 12.4 → 4.6 (−63%) | 1,810 → 1,749 (−3%) |
| B | 4,500 → 4,500 (+0%) | 907.6 → 994.8 (+10%) | 1,089.1 → 880.0 (−19%) | 2,647.1 → 0.0 (−100%) | 1,810 → 1,676 (−7%) |
| C | 2,400 → 2,400 (+0%) | 484.0 → 467.3 (−3%) | 580.8 → 440.0 (−24%) | 1,411.8 → 0.0 (−100%) | 1,810 → 1,713 (−5%) |
| D | 24.4 → 24.1 (−1%) | 5.6 → 2.2 (−61%) | 6.7 → 3.0 (−55%) | 0.0 → 0.0 | 1,635 → 1,537 (−6%) |
| E | 13.3 → 13.2 (−1%) | 5.6 → 2.6 (−54%) | 6.7 → 3.0 (−55%) | 0.0 → 0.0 | 934 → 1,007 (+8%) |
| F | 8,000 → 8,000 (+0%) | 114.0 → 147.8 (+30%) | 136.8 → 132.0 (−4%) | 590.1 → 0.0 (−100%) | 1,606 → 1,488 (−7%) |
| G | 15.5 → 22.6 (+46%) | 3.2 → 2.2 (−31%) | 3.8 → 3.0 (−21%) | 0.0 → 0.0 | 1,810 → 1,758 (−3%) |
| H | 9.1 → 6.4 (−30%) | 2.0 → 2.2 (+10%) | 2.4 → 5.0 (+108%) | 5.4 → 4.6 (−15%) | 1,810 → 1,087 (−40%) |
| I | 8.2 → 8.2 (+0%) | 2.0 → 1.3 (−35%) | 2.4 → 3.0 (+25%) | 0.0 → 0.0 | 934 → 956 (+2%) |
| J | 9.9 → 9.9 (+0%) | 2.4 → 2.2 (−8%) | 2.9 → 3.0 (+3%) | 0.0 → 0.0 | 1,694 → 1,589 (−6%) |
| K | 15.5 → 22.6 (+46%) | 3.2 → 2.2 (−31%) | 3.8 → 3.0 (−21%) | 0.0 → 0.0 | 1,810 → 1,318 (−27%) |
| L | 12.0 → 0.5 (−96%) | 2.8 → 2.2 (−21%) | 3.4 → 3.0 (−12%) | 0.0 → 0.0 | 1,810 → 1,758 (−3%) |
| M, 13 panels | 29.6 → 29.6 (+0%) | 6.0 → 5.7 (−5%) | 7.2 → 5.0 (−31%) | 0.0 → 0.0 | 1,810 → 1,763 (−3%) |
| M, 15 panels | same as above | 6.0 → 6.2 (+3%) | 7.2 → 5.0 (−31%) | 0 → 9.1 | 1,810 → 1,748 (−3%) |

| Case | Price, USD | Saving a year, USD | Payback, years |
|---|---|---|---|
| A | 9,457 → 2,550 (−73%) | 393 → 100 (−75%) | never → never |
| B | 1,730,810 → 795,872 (−54%) | 95,825 → 204,499 (+113%) | 18.9 → 4.1 |
| C | 923,039 → 325,194 (−65%) | 51,101 → 40,704 (−20%) | 18.9 → 9.4 |
| D | 8,239 → 3,300 (−60%) | 937 → 541 (−42%) | 9.0 → 6.7 |
| E | 8,239 → 3,960 (−52%) | 596 → 712 (+19%) | 14.3 → 6.1 |
| F | 292,651 → 118,272 (−60%) | 27,886 → 33,507 (+20%) | 10.8 → 3.7 |
| G | 4,702 → 1,789 (−62%) | 119 → 191 (+61%) | never → 12.2 |
| H | 4,240 → 2,476 (−42%) | – | – |
| I | 2,944 → 1,980 (−33%) | 367 → 395 (+8%) | 8.2 → 5.4 |
| J | 3,537 → 3,300 (−7%) | 271 → 381 (+41%) | 13.5 → 9.3 |
| K | 4,702 → 1,789 (−62%) | 119 → 148 (+24%) | never → 16.8 |
| L | 4,130 → 1,789 (−57%) | 92 → 2 (−98%) | never → never |
| M, 13 panels | 8,832 → 4,532 (−49%) | 227 → 484 (+113%) | never → 12.3 |
| M, 15 panels, battery | 8,832 → 6,397 (−28%) | 227 → 493 (+117%) | never → 20.6 |

| Case | What it is |
|---|---|
| A | Cairo home, six appliances, battery requested |
| B | Large hotel in Dubai |
| C | Textile factory in Alexandria, two shifts |
| D | Sydney home, 220 a month at 0.30 per kWh, no battery |
| E | Berlin home, 140 a month at 0.35 per kWh, no battery |
| F | Mall in Mumbai, 40 × 25 m flat roof |
| G | Cairo home with a bill of EGP 1,500 a month |
| H | Off-grid farm near Aswan: pump, fridge, lights |
| I | Berlin flat with 10 m² of roof |
| J | Home on the equator, Kenyan prices |
| K | Case G with heavy shade |
| L | Home that uses 15 kWh a month |
| M | Cairo home, 900 kWh a month, with 13 and with 15 panels asked for |

Notes on the comparison:

- D and E were in dollars before and are in AUD and EUR now, with the same numbers. The use in kWh is the same.
- G, K and L had to be typed as dollars into the old site, at its price of 0.06 a kWh.
- M: the old site did not accept a number of panels. It chose 15 for this use. The new engine uses 14 of the 15 panels asked for,
  because the datasheet of the chosen battery inverter allows 6.5 kW of panels and 15 would be 6.6 kW. The results page says that fewer panels are used.
- H: an off-grid site has no bill, so no saving is shown. The old site reported USD 170 a year against a grid that is not there, and
  484 kWh a year of missing power without a word to the user. The new design serves 99.99% of the use.

## Why the values changed

| Change | Reason | Cases |
|---|---|---|
| Use, kWh | An air conditioner runs only on days that average 22 °C or more, not all year, and appliance ratings were revised (planning values, unverified) | A, H |
| | An Egyptian bill is read with the real price brackets, not one dollar price | G, K |
| | A small home keeps its real use. The old site replaced it by 12 kWh a day | L |
| Panels | The old site always covered the whole use. The new one tries many sizes and leads with the best financial result | D, E, G, I, J, K, L |
| | The hotel's strings and the mall's roof are laid out with real panels: 440 W instead of 400 W, spaced so that rows do not shade each other | B, F |
| Inverter | The old size was 1.2 times the panels, a product that did not exist. Now it is a real model, normally smaller than the panels. For small systems the smallest model in the library is larger than needed, and a check says so | all |
| Battery | The old size was half a day of use, always. Now a battery is added only when it is asked for, needed off grid, or worth its price | A, B, C, F, H |
| Yield | One sun value for a whole region became 8,760 hours of NASA weather for the place, a temperature model and an itemised list of losses | all |
| | Shade had no effect before. Now heavy shade costs 25% | K |
| | Off grid, power that nobody can use is not counted as yield | H |
| Price | Unsourced dollar prices for each part became published prices of whole systems by country and size | all |
| Saving | The bill is calculated with and without solar, hour by hour, with the country's rules for exported power. Before, exports were worth nothing | D, E, G, I, J, M |
| | A real price replaced the regional one: 0.12 USD a kWh for a Dubai business instead of 0.06 | B |
| Payback | It follows from price and saving, and now includes maintenance, a new inverter and ageing of the panels | all |

Not every case got better. Case A is still never repaid, and a home like K needs 16.8 years. The site now says so and names the electricity price or the
system price that would change it.

## Electrical changes with a safety effect

| Before | After |
|---|---|
| One string of 13 panels had 644 V and one of 15 had 743 V, before counting cold weather, on an inverter type whose datasheet allows 550 V | Strings are split. The highest is 386 V in case M. A design above the limit cannot be produced |
| 595 A shown for the mall | Current for three phases, inverter by inverter |
| The same cable and fuse sizes on every design from 1 kW to 1,000 kW | Sized by current, heat and voltage drop, from the user's cable lengths |
| "Open the isolator, then verify 0 V" | The steps follow a manufacturer's isolation procedure and say that panels stay live in daylight |

## Changes during the final review

| Change | Effect |
|---|---|
| The automatic tilt now takes the direction of the panels into account | It assumed they face the equator. On a flat roof facing west in Cairo that lost 5.6% of the energy, in Berlin facing north 40% |
| The automatic tilt is never below 10°, so that rain can clean the glass (Trina Solar installation manual) | Case J: 1,589 kWh per kWp at 10°. Other reference cases do not change |
| Fields that the simple form hides no longer affect the result | Only for people who switched from expert to simple |
| The connection fee in Egypt was corrected from the regulator's circular | Case G: payback 13.0 → 12.2 years |

## Where the details are

- Formulas, constants and sources: the page `/methodology`
- Comparison with other tools: [VALIDATION.md](./VALIDATION.md)
- Inputs of every case: `src/engine/__tests__/cases.js`
- Old results in full: `docs/baseline/engine-2763a84.txt`
