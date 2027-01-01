# Fairwinds development roadmap

## Florida Keys · 0.3

The playable Florida Keys passage covers six stops, a single cruising yacht and a continuous local sea. It includes manual steering, autopilot, sail handling, an interactive chart, all 13 acceleration settings, day and night, local saves and a visual review system.

This build represents the regional prototype. Real coordinates locate the stops, while the illustrative land areas and bottom contours use hand-shaped geometry. Navigation, boat dynamics and cloud lighting are approximations.

The second pass adds foam guided by measured rock contours, refracted shallow water, a shared reef map, a moving 3D cloud bank and 17 repeatable graphics checks.

The third pass addresses temporal stability, sail lighting, cloud structure, shoreline reflections, night exposure, onboard wood and the transition between reef and distant water. The review tool now offers camera-specific prompts and all 17 prior-release comparisons.

## Next work in order

1. Review shallow water, rock wash, open-ocean chop, clouds and boat materials on a physical 8 GB Chromebook. Use the saved comparison workflow before changing a scene. Record frame-time percentiles with audio enabled and disabled.
2. Replace the illustrative harbor with licensed coastline, elevation and bathymetry tiles. Establish source metadata and coverage tests for each new region. Extend beyond the Florida Keys once the first region meets the visual target.
3. Validate live and archived wind downloads in the intended browser. Add measured tides, swell and marine currents. Bundle data with provenance where redistribution permits.
4. Add moving traffic collision avoidance and harbor maneuvers, free walking, more detailed underwater ecology and wildlife behavior.
5. Evaluate WebGPU compute waves, higher density cloud volumes, compressed 4K maps, richer reflections and temporal reconstruction on supported devices. Retain a low-cost WebGL 2 path.
6. Expand the fleet, worldwide ports and long-distance routing. Add a mountainous coast and transatlantic benchmark alongside the regional scenes.
7. Build career, historical voyage objectives, timed challenges, damage, provisioning and survival. Multiplayer is a later project.

The first region has no global terrain, real marine chart coverage, true wind-driven cloth solver, fully navigable vessel interior or career progression.
