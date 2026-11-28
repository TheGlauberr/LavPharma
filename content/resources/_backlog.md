# Resources backlog

Folders and files starting with `_` are not published. Pick the next item, research it from official sources, and open a PR on `resources/<slug>`.

| # | Slug (planned) | Title (working) | Type | Countries | Sector | Status |
|---|---|---|---|---|---|---|
| 1 | el-salvador-drug-registration-srs | How to register a medicine in El Salvador (SRS) | guide | El Salvador | human | Drafted, waiting for Laura |
| 2 | central-america-rtca-11-03-59 | Central America drug registration explained: RTCA 11.03.59 | explainer | Central America | human | Done (drafted), waiting for Laura |
| 3 | what-is-a-registration-holder | What is a registration holder (titular del registro) | explainer | Central America | human | Done (drafted), waiting for Laura |
| 4 | guatemala-drug-registration-mspas | How to register a medicine in Guatemala (MSPAS / DRCPFA) | guide | Guatemala | human | Planned |
| 5 | central-america-vet-registration-rtca-65-05-51 | Veterinary product registration in Central America (RTCA 65.05.51) | explainer | Central America | vet | Planned |
| 6 | cpp-gmp-apostille-documents | CPP, GMP and apostille: the foreign documents you need | explainer | Latin America | human | Planned |
| 7 | ecuador-drug-registration-arcsa | How to register a medicine in Ecuador (ARCSA) | guide | Ecuador | human | Drafted, waiting for Laura |
| 8 | honduras-drug-registration-arsa | How to register a medicine in Honduras (ARSA) | guide | Honduras | human | Drafted, waiting for Laura |
| 9 | costa-rica-drug-registration-ministerio-de-salud | How to register a medicine in Costa Rica (Ministerio de Salud) | guide | Costa Rica | human | Drafted, waiting for Laura |
| 10 | panama-drug-registration-dnfd | How to register a medicine in Panama (DNFD) | guide | Panama | human | Drafted, waiting for Laura |
| 11 | nicaragua-drug-registration-minsa | How to register a medicine in Nicaragua (ANRS) | guide | Nicaragua | human | Drafted, waiting for Laura |
| 12 | paraguay-drug-registration-dinavisa | How to register a medicine in Paraguay (DINAVISA) | guide | Paraguay | human | Drafted, waiting for Laura |
| 13 | uruguay-drug-registration-msp | How to register a medicine in Uruguay (MSP) | guide | Uruguay | human | Drafted, waiting for Laura |
| 14 | bolivia-drug-registration-agemed | How to register a medicine in Bolivia (AGEMED) | guide | Bolivia | human | Drafted, waiting for Laura |

Items 2 and 3 are already listed as `related` in article 1; they appear there once published.

Items 4 and 5 (Guatemala, Central America vet) are drafted on the `feat/insights` branch and not yet on main.

The gated checklist "How to register a medicine in Central America: country by country" lives in `content/checklist/central-america.json`. Its PDFs are built with `node scripts/build-checklist.mjs`. Items Laura must confirm carry a `check` note and show as yellow tags in the draft PDF. When she approves, resolve every `check`, add `"reviewedBy": "Laura Vidal"` and rebuild: the download form then shows in production.
