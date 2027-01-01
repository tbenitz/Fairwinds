# Fairwinds

Sail the Florida Keys aboard a 36-foot cruising sloop. The first passage starts just off Key West Bight with the sails up and autopilot following a roughly 59-nautical-mile route to Garden Key in the Dry Tortugas. This is the first playable region of a larger sailing project.

![A sailing yacht off Key West](quality/reference-images/scene-01.jpg)

[Play Fairwinds](https://tbenitz.github.io/Fairwinds/) · [Coral cove](https://tbenitz.github.io/Fairwinds/?review=cove) · [Breaking waves](https://tbenitz.github.io/Fairwinds/?review=surf) · [Cloud drift](https://tbenitz.github.io/Fairwinds/?review=clouds) · [Underwater reef](https://tbenitz.github.io/Fairwinds/?review=reef)

## New in 0.3

Open the [sunset reflections](https://tbenitz.github.io/Fairwinds/?review=sunset), [mainsail](https://tbenitz.github.io/Fairwinds/?review=sail), [teak deck](https://tbenitz.github.io/Fairwinds/?review=deck), [cabin](https://tbenitz.github.io/Fairwinds/?review=cabin), [moonlit water](https://tbenitz.github.io/Fairwinds/?review=night) or [accelerated passage](https://tbenitz.github.io/Fairwinds/?review=passage). Each opens a temporary scene. **Esc** returns to your passage.

Sailcloth casts a shadow on the deck and uses transmitted light on its reverse face. Reflected scenery follows the camera and ripples. The deck has plugged and caulked planks, while the cabin uses varnished wood, framed cabinets and warm lighting. New wet sand, tide marks and coastal grasses follow the shore.

At high speed the chart, route and reef stay tied to your actual simulated position. The animation clock limits wave encounters and smooths the hull response. Balanced mode reuses cloud lighting across small camera movements and spends more geometry on the water near rocks.

## Start a passage

Open `index.html` in Chrome with WebGL 2 enabled. The boat, coastline, weather presets, audio and renderer are included locally. No account, package installation or server is required. Sound starts when you select the speaker.

- Select the Fairwinds logo for a new voyage. Choose Key West, the Dry Tortugas, Boca Grande Key, the Marquesas Keys, Loggerhead Key or Sunset Key. Select Free sail to start without a destination.
- Select **1×** to change time. Try 100× near shore, 1,000× for a short crossing or 10,000× for a rapid passage. The clock follows the location and date. At high rates, illustrated wave motion runs more slowly than the navigation clock.
- Open **Chart** to search the six stops, zoom and drag, plot a destination, insert waypoints and watch the route. Check the dashed course before starting autopilot. It can tack and use the auxiliary motor for difficult approaches and light air.
- Open **Sails** to raise or lower sails, adjust sheet ease, take a reef, start the engine or anchor. Turning takes over from autopilot. Normal speed resumes at a land approach, waypoint, arrival or new severe weather. After an approach slowdown, acceleration is available again.
- Select the **clock** to change the date, local time or weather. The date field uses UTC and the clock displays Key West time.
- Use the **camera** menu to go below deck, see the sails and teak up close, look underwater or capture a clean 2560 × 1440 PNG.
- The browser stores autosaves, one separate manual save and graphics baselines in IndexedDB. Storage belongs to the current browser and origin. Manual saves reopen paused at 1×. A private window or restricted storage can prevent persistence.

| Control | Action |
| --- | --- |
| A / D or left / right | Steer to port / starboard |
| P / S / G | Toggle autopilot / sails panel / chart |
| Space / − / + | Pause or resume / slow down / speed up |
| Drag / wheel / C | Look / zoom / cycle cameras |
| M / H | Sound / hide or show instruments |
| F8 / Esc | Graphics review / close |

## Review a visual change

Open **Settings → Review graphics** or `quality/review.html`. Choose one of 17 scenes. Scenes start in motion and offer questions relevant to the view. Use **Freeze**, **Animate** and **Reset** to inspect the same moment. The links above open directly in motion. Use **Return to review** to show the controls or **Esc** to sail. Review uses a temporary boat and clock, leaving the passage untouched.

1. Pick a simple question such as “Can you see the wood grain?” Choose a rating and optionally write a comment.
2. Select **Release 0.2** on any scene, or **Release 0.1** on scenes 01, 02, 03, 04, 08, 11 and 14. Press **Compare** and drag the split. Release comparisons use the fixed view at one second and 960 × 540 resolution. Your own saved frame takes priority when available.
3. Select **Save before** to keep a local baseline for that scene. Return to the same scene on the same device after an update and select **Compare** to drag the split. Use the same graphics quality and window size.
4. Select **Mark image** and draw over a capture to point out a problem.
5. Select **Export JSON** before leaving the page. The file includes the answers from this session, scene captures, area to investigate, camera transforms, simulated conditions and recent frame statistics. Nothing is posted to GitHub.

![The animated sky at sunset](quality/reference-images/scene-04.jpg)

## Water and weather

![Shallow water at Loggerhead Key](quality/reference-images/scene-16.jpg)

- Each boulder supplies up to twelve points around its wet edge. A local 512 × 512 signed distance field covers a 64 m square. The surface uses distance, direction and sheltered gaps to shape crests, returning wash and patches of foam. Droplets rise and fall from exposed edges. These are wave and spray approximations.
- Refracted rays pick up rippled sand, coral, stones and seagrass from the bottom. The 2048 × 2048 reef pattern repeats every 32 m with larger variations in visibility. The underwater view shares the map and builds a subset of the coral and grass in 3D.
- One wind-driven 3D cloud volume uses blended distance fields and time-varying turbulence. The renderer samples it along the line of sight and toward the sun. The water uses simpler samples for reflections and shadows. Watch scene 17 for 20 seconds with the camera still.

## Scope and data

The landmarks, shoreline meshes, reefs, depth contours and harbor are procedural approximations. Only the Florida Keys corridor contains land. This game is unsuitable for marine navigation. The hull uses a performance curve, apparent wind, trim, reefing, current, rudder response and sampled wave heights. There is one playable boat. Other vessels are scenery. Cameras use fixed onboard positions and orbit controls. See [the roadmap](ROADMAP.md) for the remaining work.

**Weather** uses [Open-Meteo](https://open-meteo.com/) forecast and historical products under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Only choosing Forecast or Historical sends simulated coordinates and the date range to the provider. The game interpolates hourly atmospheric values across points along the corridor. Offline, missing and expired data are identified on the HUD. Swell, current and tide remain synthetic. [Forecast API](https://open-meteo.com/en/docs) · [Historical API](https://open-meteo.com/en/docs/historical-weather-api) · [Service terms](https://open-meteo.com/en/terms)

**Rendering** uses Three.js r169, bundled locally as a classic script with the original [MIT license](vendor/THREE-LICENSE.txt). All game meshes, material artwork and sound layers are generated by the project. The sky uses approximate solar and lunar ephemerides, procedural stars and volumetric clouds. The ocean uses seven displaced wave components, a normal field, a depth-based seabed model and planar reflections. The 2K deck and sail maps remain independent of the display resolution. Adaptive resolution is enabled initially. Performance mode reduces cloud samples and omits the extra reflection pass and shadow map.

## Development

- Run `node --test tests/simulation.cjs tests/surf.cjs tests/motion.cjs` for navigation, sailing, astronomy, time acceleration, saves, weather, rock contours, wave alignment, fast travel and review prompts.
- Run `node tools/standalone.cjs` to produce a portable HTML build. Building is optional.
- Follow [the review guide](AGENTS.md) for screenshots, visual regression checks and release setup.
