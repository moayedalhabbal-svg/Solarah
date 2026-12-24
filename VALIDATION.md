# How Solarah's numbers were checked

This document lists what was compared, with what, and how large the differences are. It is written for
an engineer or examiner who wants to judge the tool without reading its code. The tables are produced by
a script, not typed by hand, and an automatic test fails if the engine stops matching them.

Solarah has **not** been certified or independently audited. No result has yet been compared with
measurements from a real installation.

## Summary

| What | Compared with | Result | Target | Met |
| --- | --- | --- | --- | --- |
| Position of the sun | NREL Solar Position Algorithm (SPA), 5 places, 4 dates, every hour | within 0.007° | 0.1° | yes |
| Sunrise and sunset | the same | within 4 seconds | 1 minute | yes |
| Yearly yield, same weather | pvlib, 10 cities | 0% to 3% lower | 5% | yes, 10 of 10 |
| Yearly yield, PVWatts' own weather | PVWatts v8, 8 cities | −10% to +12% | 5% | 3 of 8. Caused by weather data, see below |
| Yearly yield, satellite atlas | Global Solar Atlas, 10 cities | 1% to 12% lower | none set | – |
| Egyptian household bill | 12 bills printed by the regulator | within EGP 0.50 | – | 12 of 12 |

**In short:** the solar formulas agree with established tools when they are given the same weather. The choice of
weather data matters far more, and changes a yearly yield by up to about 12%. Every result therefore shows a range of ±10%
rather than one exact number. That range is slightly narrower than the largest differences found here.

## 1. Position of the sun

Solarah uses the NOAA Solar Calculator equations. They were compared with NREL's SPA, a more detailed method, as
implemented in pvlib 0.16.2. Each row gives the largest difference over 24 hourly positions. The two solstices and two
equinoxes of 2025 are covered, including the midnight sun and the polar night in Tromsø.

<!-- sun -->
| Place | Date | Height, ° | Direction, ° | Sunrise, s | Solar noon, s | Sunset, s |
| --- | --- | --- | --- | --- | --- | --- |
| Cairo | 2025-03-20 | 0.004 | 0.003 | 0 | 0 | 2 |
| Cairo | 2025-06-21 | 0.006 | 0.004 | 1 | 1 | 3 |
| Cairo | 2025-09-22 | 0.006 | 0.004 | 0 | 1 | 2 |
| Cairo | 2025-12-21 | 0.005 | 0.004 | 1 | 1 | 2 |
| Sydney | 2025-03-20 | 0.002 | 0.003 | 1 | 1 | 1 |
| Sydney | 2025-06-21 | 0.006 | 0.004 | 2 | 2 | 3 |
| Sydney | 2025-09-22 | 0.005 | 0.004 | 1 | 2 | 2 |
| Sydney | 2025-12-21 | 0.006 | 0.004 | 0 | 1 | 2 |
| Quito | 2025-03-20 | 0.003 | 0.003 | 0 | 1 | 2 |
| Quito | 2025-06-21 | 0.006 | 0.004 | 1 | 1 | 3 |
| Quito | 2025-09-22 | 0.006 | 0.001 | 1 | 1 | 2 |
| Quito | 2025-12-21 | 0.006 | 0.004 | 1 | 1 | 2 |
| Singapore | 2025-03-20 | 0.003 | 0.003 | 0 | 1 | 2 |
| Singapore | 2025-06-21 | 0.006 | 0.004 | 1 | 2 | 2 |
| Singapore | 2025-09-22 | 0.006 | 0.004 | 1 | 2 | 2 |
| Singapore | 2025-12-21 | 0.006 | 0.004 | 2 | 2 | 2 |
| Tromsø | 2025-03-20 | 0.005 | 0.002 | 2 | 0 | 4 |
| Tromsø | 2025-06-21 | 0.004 | 0.004 | none in either | 1 | none in either |
| Tromsø | 2025-09-22 | 0.005 | 0.004 | 0 | 1 | 4 |
| Tromsø | 2025-12-21 | 0.004 | 0.004 | none in either | 1 | none in either |
<!-- end -->

*One correction made during this check.* At first the sunrise in Sydney and Singapore differed by up to 85 seconds. The cause was in the
reference, not in Solarah. When sunrise falls on the previous UTC day, pvlib's function `sun_rise_set_transit_spa` returns the
next day's sunrise with an earlier date. At the time it gave for Sydney, SPA itself puts the sun at −1.13°, while sunrise is
defined at −0.833°. The reference sunrise is now found directly from the SPA height of the sun.

## 2. Yearly yield on identical weather

This is the fair test of the formulas. Both tools received the same 8,760 hours of NASA POWER weather, the same panel and the
same list of losses. They use different methods for everything else:

| Step | Solarah | pvlib reference |
| --- | --- | --- |
| Sun position | NOAA equations | NREL SPA |
| Light from the sky | Hay and Davies | Perez 1990 |
| Reflection from the glass | ASHRAE | Physical (Fresnel) model |
| Panel temperature | PVsyst model, no wind | Sandia model, with hourly wind |

<!-- same-weather -->
| City | Solarah, kWh/kWp | pvlib, kWh/kWp | Difference | Difference in sunlight on the panels |
| --- | --- | --- | --- | --- |
| Cairo | 1758 | 1785 | -1.5% | -1.8% |
| Alexandria | 1687 | 1719 | -1.8% | -2.0% |
| Dubai | 1651 | 1672 | -1.3% | -1.8% |
| Riyadh | 1770 | 1793 | -1.3% | -1.6% |
| Berlin | 1007 | 1038 | -3.0% | -3.1% |
| Madrid | 1633 | 1656 | -1.4% | -1.9% |
| Nairobi | 1590 | 1590 | 0.0% | -0.3% |
| Mumbai | 1469 | 1478 | -0.7% | -1.3% |
| Sydney | 1537 | 1561 | -1.6% | -2.0% |
| Phoenix | 1922 | 1933 | -0.6% | -1.2% |
<!-- end -->

Solarah is slightly lower everywhere. That is expected: the Hay and Davies model ignores the brighter band of sky near the horizon,
which Perez includes, so it gives a little less light on a tilted panel. The reflection and temperature models together differ slightly in the other direction. No formula was adjusted to improve this table.

## 3. Yearly yield against PVWatts

PVWatts (NREL) was run in December 2026 with 14% losses and a 96% efficient inverter, before any of Solarah's engine was
written. It uses its own weather.

<!-- pvwatts -->
| City | Solarah, kWh/kWp | PVWatts, kWh/kWp | Difference | Difference in sunlight | Performance ratio, ours / theirs | Weather station, km away |
| --- | --- | --- | --- | --- | --- | --- |
| Cairo | 1688 | 1566 | +7.8% | +8.9% | 0.758 / 0.766 | 18 |
| Alexandria | – | not obtained | – | – | – | – |
| Dubai | 1584 | 1765 | -10.3% | -10.6% | 0.750 / 0.747 | 106 |
| Riyadh | 1698 | 1765 | -3.8% | -4.3% | 0.748 / 0.744 | 13 |
| Berlin | 966 | 864 | +11.8% | +12.2% | 0.793 / 0.796 | 5 |
| Madrid | 1567 | 1401 | +11.8% | +11.3% | 0.775 / 0.771 | 13 |
| Nairobi | 1510 | 1391 | +8.6% | +9.2% | 0.764 / 0.769 | 3 |
| Mumbai | – | not obtained | – | – | – | – |
| Sydney | 1475 | 1415 | +4.3% | +5.0% | 0.776 / 0.781 | 7 |
| Phoenix | 1845 | 1791 | +3.0% | +2.0% | 0.753 / 0.745 | 1 |
<!-- end -->

Five of the eight cities miss the 5% target. In each one the difference in yield is almost the same as the difference in
sunlight reaching the panels, and the performance ratio (energy delivered per unit of sunlight) agrees within 1.1%. So
the gap comes from the weather files. Outside the United States, PVWatts uses ground stations, and for Dubai the station is
106 km away. Solarah uses satellite data from 2005 to 2024 for the place itself.

Alexandria and Mumbai are missing because the free PVWatts service stopped answering after its request limit was reached.

## 4. Yearly yield against the Global Solar Atlas

The atlas (World Bank and Solargis) also uses satellite data, with a much finer grid than NASA's, whose sunlight cells are about 100 km wide.

<!-- atlas -->
| City | Solarah, kWh/kWp | Atlas, kWh/kWp | Difference | Difference in horizontal sunlight | Best tilt, ours / theirs |
| --- | --- | --- | --- | --- | --- |
| Cairo | 1688 | 1807 | -6.6% | -1.0% | 25° / 26° |
| Alexandria | 1620 | 1780 | -9.0% | -2.4% | 26° / 27° |
| Dubai | 1584 | 1775 | -10.8% | -4.2% | 22° / 26° |
| Riyadh | 1698 | 1854 | -8.4% | +0.7% | 22° / 26° |
| Berlin | 967 | 1071 | -9.7% | -1.9% | 38° / 37° |
| Madrid | 1568 | 1655 | -5.3% | -0.6% | 35° / 35° |
| Nairobi | 1534 | 1549 | -1.0% | +9.3% | 0° / 0° |
| Mumbai | 1410 | 1594 | -11.5% | -0.4% | 22° / 22° |
| Sydney | 1476 | 1531 | -3.6% | +2.9% | 32° / 32° |
| Phoenix | 1846 | 1895 | -2.6% | +0.1% | 31° / 32° |
<!-- end -->

Horizontal sunlight agrees within 5% everywhere except Nairobi, where NASA is 9% higher. The likely reason is that
one coarse cell cannot follow the highlands around the city, but this was not proved. Solarah's yield is lower than the atlas in every city. Part of this is because Solarah subtracts more losses, among
them 3% for shading and 3% for downtime. In Cairo, for example, the atlas delivers 78% of the sunlight and Solarah 76%. The
best tilt found by each tool agrees within 4°.

## 5. Bills

Egypt prints example bills in its tariff statement of August 2026. Solarah's tariff engine reproduces all 12, from 50 to 2,000 kWh a month, within
EGP 0.50 (`src/engine/__tests__/bill.test.js`). Bills in other countries are checked against hand calculations from the published rates. Where no official tariff could be
confirmed, Solarah asks for a price instead of guessing.

## 6. Electrical and financial calculations

No outside tool was used here. Each of these is compared with a calculation worked out by hand and written into the test:

- string voltage on the coldest and hottest day, the number of panels in a string, and strings per tracker;
- cable current, voltage drop and size, for one and three phases, with the correction for hot air;
- fuse and breaker choice;
- roof capacity and the spacing between rows on a flat roof;
- net present value, internal rate of return, payback, cost per kWh, and equipment replacement;
- hour-by-hour energy flow with and without a battery.

## 7. Rules that must always hold

These are tested on 13 reference projects and on a grid of 7 cities, 3 sectors, several sizes, with and without
batteries, on and off the grid:

- energy balances in every hour and over the year;
- no string goes above the voltage limit on the coldest day or below the inverter's minimum on the hottest;
- a battery never goes below empty or above full;
- the saving is never more than the original bill plus income from exports;
- more shade never gives more energy;
- a grid-tied design has no battery, and an off-grid design buys nothing;
- no missing, infinite or broken number reaches the screen, in English or Arabic.

## 8. The website itself

Playwright runs the main journeys in Chrome: a home, an expert design, a hotel, a factory, an off-grid farm, Arabic on a phone, a shared link,
the printed report, signing up, resetting a password, and saving and reopening a design. It checks that the report shows the same headline
figures as the screen. The account and database service is imitated in these tests, so they do **not** prove that the live database works.

## What has not been checked

- Real production from an installed system, or a real installer's design.
- Appliance wattages, the effect of heavy shading, and battery ageing. These are planning values, marked "unverified" on the results page.
- Prices of systems. They are published ranges for countries or regions, not quotes.
- Wind load, roof strength, fire rules and local wiring rules. A qualified engineer must check these.
- Dust. The 2% allowance assumes regular cleaning. Studies in Egypt report much higher losses without it.

## Run it again

```
npm test                                          # all calculations
npm run test:e2e                                  # browser journeys, needs Google Chrome
npx vite-node scripts/validation/build.mjs        # rebuild the tables above
```

`scripts/validation/reference.py` recreates the pvlib and SPA values. The saved outside values are in `docs/validation/`.
