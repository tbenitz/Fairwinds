# Fairwinds development and graphics review

Use the plain-language review as a guide to the reported area. A “Looks great” rating marks a detail worth preserving. Read the free comment alongside the rating. The diagnostic area is a suggestion, not a measured cause.

| Player observation | First place to check |
| --- | --- |
| Flat, shiny or repeated water, no bottom or foam | shaders/sea.js, shaders/surf.js, shaders/reef.js, src/life.js and the waterlines from src/coast.js |
| Faint wood grain or stiff sail | src/vessel.js and the material lighting in src/world.js |
| Bare beach, repeated stones, disappearing trees | src/coast.js and its distance thresholds |
| Clouds, overexposure or night | shaders/air.js, src/world.js and FW.sky in src/simulation.js |
| Drift, grounding or bad acceleration | src/simulation.js and tests/simulation.cjs |
| Bad camera motion or low frame rate | src/world.js, src/main.js and the exported frame timing |
| Missing review response | quality/diagnostics.js and quality/questions.json |

The browser runs classic scripts in index.html order. Keep the inline question bank in diagnostics.js synchronized with questions.json so local file launches never fetch a JSON file. Keep the scene seed, animation time and camera fixed when capturing reference images.

## Verification

Use Node 24 and Playwright with Chromium for development. The game itself needs neither tool.

```sh
node --test tests/simulation.cjs tests/surf.cjs tests/motion.cjs
npm install --no-save --no-package-lock playwright@1.62.1
npx playwright install chromium
node tests/review.cjs
```

To target one or more scenes use zero-based indices, for example `node tests/review.cjs 0 3 4`. Set CHROMIUM_PATH to a local Chromium binary when necessary. Review the generated images, report and changed-area masks under review-artifacts. The runner also captures the surf 1.3 seconds later and the sky 20 seconds later, with the sun and camera held fixed. Each selected region must change across more than 2% of pixels by over 10 levels on average. The runner compares at a filtered resolution to reduce sensitivity to antialiasing. It also checks for blank frames, browser errors, missing assets and shader failures. Capture latency includes software rendering and image readback. It is unsuitable as a device FPS estimate.

Reference images under quality/reference-images are regression baselines for the current release. The seven v0.1 captures in quality/previous and all 17 v0.2 captures in quality/previous/v02 power the in-game slider. These are fixed renderer outputs. Leave them in place when updating current baselines. They do not certify photorealism or player approval. An intentional visual change should include the matching new frame after inspection. Never promote unreviewed output automatically. Git history preserves earlier sets.

## Delivery

The site can run from the repository root. In GitHub Pages settings choose main and the root directory for branch deployment. If a Pages site uses GitHub Actions instead, run the visual workflow manually with publish selected to deploy a reviewed main revision after tests pass. Standard pushes run the review job. The workflow publishes only runtime files. Keep personal feedback and exported voyages out of the public repository.
