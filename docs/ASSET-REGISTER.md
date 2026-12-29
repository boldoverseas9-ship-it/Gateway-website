# Asset register

| Asset | Source | Creator | Licence | Attribution | Changes | Size |
|---|---|---|---|---|---|---|
| Truck, container, ship, crane, field, sacks, grain, road, sea | `src/journey/*.js`, generated in code | This project | Project-owned | None | n/a | Part of the script |
| All surface textures and lettering | Drawn in code | This project | Project-owned | None | n/a | None downloaded |
| `public/frames/wide`, 121 images | Rendered from the scene by `npm run frames` | This project | Project-owned | None | n/a | 6.9 MB |
| `public/frames/tall`, 121 images | As above | This project | Project-owned | None | n/a | 3.3 MB |
| `public/stills`, 6 images | As above | This project | Project-owned | None | n/a | 0.5 MB |
| Logo, `brand/logo-original.jpg` | Supplied by the client on 2026-12-29 | Gateway | Client-owned | None | Cut out by `scripts/brand.py`; mark and name set side by side; black letters turned ivory on dark backgrounds. A vector original is still wanted | 1280 px |
| GSAP 3 (old 3D version only) | npm | GreenSock | GSAP standard licence | None | None | Part of the script |
| Anek Latin variable | npm `@fontsource-variable/anek-latin` 6.0.1 | Ek Type | SIL OFL 1.1 | Keep the licence with the font files | None | 112 kB (Latin) |

## Cinematic stills (AI-generated, used as key pictures for the film)

All were made with Nano Banana 3 on Higgsfield on 2026-12-29 at 5440 x 3060 PNG, 2 credits each. Originals are in `style-frames/originals`. Terms: see the end of this section.

| File | Scene | Known flaws |
|---|---|---|
| `01-aerial-fields.png` | Opening | None seen at 1600 px; not inspected at full size |
| `02-drone-descent.png` | End of the descent | None seen at 1600 px; not inspected at full size |
| `03-harvest.png` | Harvest | None seen; checked main subject at full size |
| `04-commodities.png` | Commodities | None seen at 1600 px; not inspected at full size |
| `05-bulk-procurement.png` | Procurement and loading | None seen; checked main subject at full size |
| `06-road-transport.png` | Road | None seen; checked main subject at full size |
| `07-port-arrival.png` | Port arrival | Invented lettering, painted out in `retouched/`; that version is used |
| `08-global-destination.png` | Global trade and enquiry | Garbled crane signs, painted out in `retouched/`; that version is used. Hoisted container is green, not ivory |
| `../unused/truck-green-container-white-cab.png` | Not used | Colours reversed; kept as the truck reference |

## Film (AI-generated, used on the homepage)

Seven 6-second shots, 2560 x 1440, made with MiniMax H3 on Higgsfield on 2026-12-29, 12 credits each (84 in total). Each starts and ends on two of the stills above. Clips are in `style-frames/film`, which is kept out of git because of its size.

The logo on the truck was painted on afterwards, on this computer, by tracking the container side (`scripts/truck-logo.py`). Those masters are in `style-frames/film-branded`. Frozen ends are then trimmed and the cuts melted together (`style-frames/film-cut`). The page plays 474 pictures from it (29.1 MB desktop) or 237 (5.9 MB phone), plus a motion file (3.0 or 1.5 MB) used to draw the moments in between. `public/stills` holds seven of the pictures for the plain page.

Reviewed on 12-frame sheets, not frame by frame. Known flaw: around the warehouse exit, the load on the hand truck smears for a moment.

Terms: Higgsfield's help centre says outputs may be used commercially (search summary read 2026-12-29). The full Terms of Use and MiniMax's own terms have not been read and must be before launch.

The rows about `src/journey` and `public/frames` belong to the earlier 3D prototype, which the homepage no longer uses. No stock photographs or downloaded models are used. The film is illustrative and must not be captioned as Gateway's premises, vehicles or staff.
