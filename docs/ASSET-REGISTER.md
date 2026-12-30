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

## Ship voyage (AI-generated, used from "How an order moves" to the footer)

All made on Higgsfield on 2026-12-29, 76 credits in total: departure (one still, one clip, 18), first arrival (four stills, one clip, 28), and the ship coming in from the left (one clip, 30), which is what the page now plays. The scenes are illustrative and are captioned that way on the page.

| File | What it is |
|---|---|
| `style-frames/originals/09-ship-departure-4k.png` | Master still, Nano Banana 3, 5440 x 3060, 2 credits. Never edited |
| `style-frames/retouched/09-ship-departure-4k-ocean.png` | Approved copy: bluer water, invented lettering removed (`scripts/ship-water-grade.py`, on this computer) |
| `style-frames/film-voyage/ship-voyage-silent.mp4` | Approved clip without sound, MiniMax H3, 2560 x 1440, 8 seconds, 16 credits. `ship-voyage-master.mp4` is the same clip as delivered |
| `style-frames/retouched/08-dock-ocean.png` | Copy of the docked-ship still with matching blue water. Made on this computer, no credits; the homepage film still uses the original |
| `style-frames/originals/10-...`, `11-...`, `12-...`, `13-arrival-...-4k.png` | Arrival stills as delivered, Nano Banana 3, 5440 x 3060, 2 credits each. 12 (docked) and 13 (approach) are the ones used; 10 also gave clear water for the empty port; 11 is unused |
| `style-frames/film-voyage/ship-arrival-silent.mp4` | Arrival clip without sound, MiniMax H3, 2560 x 1440, 10 seconds, 20 credits. `ship-arrival-master.mp4` is the same clip as delivered |
| `style-frames/retouched/12-arrival-docked-clean.png`, `12-arrival-tied-up.png`, `13-arrival-approach-clean.png` | Copies with invented lettering removed; the first also without ropes |
| `style-frames/retouched/14-port-empty.png`, `13-ship-mask.png` | The port without a ship and the ship's outline. Used to make the open-ocean part on this computer, no credits |
| `style-frames/film-voyage/ship-from-left-silent.mp4` | **In use.** Clip without sound, MiniMax H3, 2560 x 1440, 15 seconds, 30 credits. `ship-from-left-master.mp4` is the same clip as delivered |
| `style-frames/retouched/15-ocean-blue-start.png`, `15-dock-blue-end.png`, `15-dock-blue-tied.png` | The clip's first and last pictures with bluer water, and the last one with ropes. Made on this computer, no credits |
| `public/voyage/e78a9d16/wide`, `public/voyage/e78a9d16/small` | What the page plays: 193 pictures at 1600 px (9.0 MB) or 97 at 1200 px (2.3 MB), plus motion files (1.0 or 0.5 MB), fetched only when the visitor comes near. Built by `scripts/voyage-frames.py`; the earlier version by `scripts/voyage-frames-v1.py` |
| `public/voyage/still.webp`, `arrived.webp` | Shown instead when motion is turned off |

Known flaws of the clip in use: a few containers carry tiny invented markings while the ship is side-on, some foam lingers by the bow as it docks, and the ship berths without tugs.

Known flaws of the earlier clips, not in use: the camera drifts slightly forward as it rises, two small foam patches linger near the bow wave, and the clip is a little softer than the still. In the arrival, the bow wave is larger than a slowing ship would make, and the ship turns in without tugs.

Terms: Higgsfield's help centre says outputs may be used commercially (search summary read 2026-12-29). The full Terms of Use and MiniMax's own terms have not been read and must be before launch.

The rows about `src/journey` and `public/frames` belong to the earlier 3D prototype, which the homepage no longer uses. No stock photographs or downloaded models are used. The film is illustrative and must not be captioned as Gateway's premises, vehicles or staff.

## Globe on the Global trade page (public-domain sources, no credits)

Downloaded 2026-12-30 with approval, then prepared on this computer by `scripts/globe-assets.py`.

| File | What it is |
|---|---|
| `public/globe/land.webp`, `land-s.webp`, `sea.webp` | NASA Blue Marble Next Generation (Reto Stöckli, NASA Earth Observatory), 3600 x 1800, public domain, from Wikimedia Commons (`Blue Marble Next Generation + topography + bathymetry.jpg`). Land and sea separated and recoloured |
| `public/globe/coast.webp` | Coastlines from Natural Earth 1:50m land, public domain (`ne_50m_land.geojson`). No political borders are used or drawn |
| `public/globe/clouds.webp`, `ship.webp`, `wake.webp` | Made in code. The clouds are not real weather and the ship is not a real vessel |
| `public/globe/still.webp` | Picture of the finished globe, shown when the browser cannot draw it |

The routes in `src/globe/routes.json` are illustrative and hand-placed. All were checked to stay on water, apart from the Suez Canal. They are not Gateway Exports shipments or destinations, and the page says so. The four regions are examples until Gateway confirms where it trades.

## Sharp pictures for upright phones (made on this computer, no credits)

`public/film-phone` (237 pictures, 9.8 MB) and `public/voyage-phone` (97 pictures, 3.1 MB) are upright cuts from the same original 2560 x 1440 clips, built by `scripts/phone-frames.py`. Phones used to stretch pictures 540 px tall; these are 1344 px tall. The laptop sets and the original clips are unchanged.

## Large photographs for the inner pages

Cut on this computer from pictures already listed above. No new images and no credits.

| File in `public/stills` | Made from |
|---|---|
| `fields-wide`, `paddy-wide`, `harvest-wide`, `commodities-wide`, `procurement-wide` (2560 x 1440) | `style-frames/originals` 01, 02, 03, 04 and 05, by `scripts/page-stills.py` |
| `rice-close`, `chana-close`, `moong-close`, `maize-close` (1500 x 1875) | Close-ups of original 04, by the same script |
| `road-wide`, `sea-wide` (2560 x 1440) | Single frames of the film clips `6-to-port.mp4` and `7-rise.mp4` |

All are illustrative and are captioned that way wherever they could be taken for Gateway premises, land or vehicles.

## Printed sacks and repaired grain scenes (2026-12-30, made on this computer, no credits)

Built from the approved clips in `style-frames/film-cut`, which are untouched. Edited copies: `style-frames/film-printed`. Scripts: `scripts/film-vfx`.

| File | What it is |
|---|---|
| `public/film-2/wide`, `small` | What the homepage plays: 579 pictures at 1920 px (38.3 MB) or 300 at 1280 px (10.3 MB) |
| `public/film-2-phone` | Upright phone pictures: 300 (11.9 MB) |
| `public/stills/procurement-printed.webp` | Warehouse still with printed sacks, for the homepage |

In the grain close-ups everything is the approved clip as filmed. Smeared paddy is repaired with sharper frames of the same clip, and the paddy is lightly sharpened.

The Gateway logo (`brand/logo.png`, unchanged shape, one green ink) was painted on the sacks afterwards. The warehouse, sacks and workers are illustrative and AI-generated. They do not show Gateway property, packaging or staff.

`public/film` and `public/film-phone` are the earlier sets and are no longer loaded by the page.
