# Arabic glossary

One Arabic term for each technical term. All Arabic text is in `src/locales/ar.json`, and the notes under data values are in `src/locales/notes.ar.json`.
Use these words when you add or change text. Model names, standards (IEC 62548) and formula symbols stay in Latin letters.

| English | Arabic | Note |
|---|---|---|
| Solarah | سولارا | The logo stays in Latin letters |
| Solar panel | لوح شمسي، ألواح | |
| Inverter | عاكس | Not محوّل, which means transformer |
| Hybrid inverter | عاكس هجين | |
| Transformer | محوّل | |
| String | سلسلة، سلاسل | Panels in series |
| Battery | بطارية | |
| kW, kWh, kWp | ك.و، ك.و.س، ك.و ذروة | |
| Volt, ampere, watt | فولت، أمبير، واط | |
| Datasheet | نشرة البيانات | |
| Single-line diagram | مخطط أحادي الخط | |
| Circuit breaker | قاطع | |
| Fuse | فيوز | |
| Isolator | مفتاح عزل | |
| Residual current device | قاطع تسرب أرضي | |
| Surge protection | حماية من زيادة الجهد | |
| Earthing | تأريض | |
| Voltage drop | هبوط الجهد | |
| Open-circuit voltage | جهد الدائرة المفتوحة | |
| Short-circuit current | تيار القصر | |
| Direct current, alternating current | تيار مستمر، تيار متردد | |
| Losses | فواقد | |
| Shade | ظل | |
| Tilt | ميل | |
| Payback | مدة الاسترداد | |
| Net present value | صافي القيمة الحالية | |
| Internal rate of return | معدل العائد الداخلي | |
| Discount rate | معدل الخصم | |
| Net metering | صافي القياس | |
| Net billing | صافي الفوترة | |
| Tariff bracket | شريحة | |
| Power sent to the grid | الكهرباء المصدّرة إلى الشبكة | |
| Off grid | مستقل عن الشبكة | |
| Installer | شركة تركيب | |

Numbers use Western digits (1,234.5) so that they match bills and datasheets. Money shows the currency code (EGP). Dates and numbers come from `Intl`.
Diagrams, charts and formulas are not mirrored. Only a "back" arrow is.

## Please proofread

Mouayad, no Arabic speaker has checked these texts. Start with the ones that matter most for safety and money. Find each key in `src/locales/ar.json`.

| Keys | Why |
|---|---|
| `next.safety.*` | Safety steps. A wrong word here could hurt someone |
| `next.points.eg*` | Egyptian rules. Compare the terms with the wording that the distribution companies use |
| `result.sentence.*`, `result.verdict.*` | The recommendation, in the first lines of every result |
| `checks.*` | Design checks |
| `terms.*` | Short explanations for beginners |
| `sld.*`, `parts.*` | Words on the diagram and the parts list. Are فيوز and قاطع تسرب أرضي what Egyptian electricians say? |
| `method.*` | Method page |
| `legal.*` | Privacy and terms. A lawyer should read these too |
| `src/locales/notes.ar.json` | Notes under data values, all new |

Words we were least sure about: عاكس or إنفرتر, فيوز or منصهر, تلافي الملاحظات, أقصى حمل, صافي الفوترة.
