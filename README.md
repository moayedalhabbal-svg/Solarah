# Solarah

Solarah estimates a solar system for a home, a business or a factory from an electricity bill. It shows the size, the
price, the saving, the payback and the wiring, and where each number comes from. It works in English and Arabic.

**Website:** https://solarah-five.vercel.app

![The results page for a home in Cairo that pays EGP 1,500 a month](docs/images/results.png)

> Results are first estimates. They are not a construction design, and a qualified person has to check them on site.
> Solarah is a student project. It is not certified and has not been independently audited.

## What it does

- Reads a use from a bill, from kWh, from a list of appliances, from a floor area or from meter data.
- Simulates all 8,760 hours of a typical year with NASA weather data for the place.
- Tries many sizes with and without a battery and leads with the best one for the chosen goal. When solar does not pay, it says so and
  names what would change that.
- Uses real panels, inverters and batteries from their datasheets, and checks string voltage, current, cables, fuses and roof space.
- Draws a single-line diagram and a roof plan, lists the parts, and prints a report.
- Shows the source, year and confidence of every assumption beside the result, and lets you change the main ones.

## How it works

```text
answers ──► typical solar year ──► computeDesign() ──► results page, report, drawings, assistant
            (NASA POWER)           (src/engine)         (they calculate nothing themselves)
```

| Folder | Holds |
|---|---|
| `src/data` | numbers from outside, each with unit, source, year and confidence |
| `src/engine` | the formulas, without any text or screens |
| `src/components`, `src/pages`, `src/locales` | the screens and their texts |
| `supabase` | database scripts and the two server functions |

The formulas and constants are explained on the page `/methodology`. More detail for developers: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

Built with React, Vite and Supabase. The optional assistant uses Google Gemini and does not calculate anything.

## How it was checked

| What | Compared with | Largest difference |
|---|---|---|
| Position of the sun | NREL Solar Position Algorithm, 5 places | 0.007°, and 4 seconds for sunrise and sunset |
| Yearly energy, same weather | pvlib, 10 cities | 3% lower |
| Yearly energy, each tool with its own weather | NREL PVWatts, 8 cities | −10% to +12% |
| Yearly energy, each tool with its own weather | Global Solar Atlas, 10 cities | 12% lower |
| Egyptian household bill | 12 bills printed by the regulator | EGP 0.50 |

The target against PVWatts was 5%, and only 3 of 8 cities meet it. The difference comes from the weather files, not from the formulas.
The full tables are in [VALIDATION.md](VALIDATION.md). What changed from the earlier version, case by case, is in
[CHANGELOG_ENGINEERING.md](CHANGELOG_ENGINEERING.md).

## Limits

- No result has been compared with a real installation yet.
- System prices are published ranges, not quotes. This is the largest uncertainty in the payback.
- Appliance power, the effect of heavy shade and battery ageing are planning values without a source. They are marked "unverified" on the page.
- Roof strength, wind, fire rules and local wiring rules are not checked.
- For some countries no official electricity price could be confirmed. The calculator then asks for yours.
- No reviewing engineers have joined yet.
- The Arabic texts have not been proofread by a second person.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/moayedalhabbal-svg/Solarah.git
cd Solarah
npm ci
cp .env.example .env
npm run dev
```

Open http://localhost:5173. The calculator works without an account system. To set up accounts, forms, emails and the assistant, see
[docs/SETUP.md](docs/SETUP.md).

| Command | What it does |
|---|---|
| `npm test` | calculations, texts, database rules and server functions |
| `npm run test:e2e` | the site in a real browser (needs Google Chrome) |
| `npm run lint` | looks for mistakes in the code |
| `npm run build` | builds the website into `dist/` |

## Built with AI assistance

Version 3 was written with Claude, an AI model by Anthropic, working from a detailed brief. That covers the calculation engine, the
pages, the tests, the database scripts, the research of sources, the documentation and the Arabic texts. The tests compare the engine with outside tools and with
calculations worked out by hand, but no engineer has reviewed the code or the results yet.

Parts of the earlier versions were written with GitHub Copilot, as their commits record.

The assistant on the website, Sunora, is a separate thing: it uses Google Gemini to explain a finished design.

## Author

Mouayad Alhabbal, student of Sustainable Design Engineering.
[GitHub](https://github.com/moayedalhabbal-svg)
