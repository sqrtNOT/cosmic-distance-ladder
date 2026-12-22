# How Far? - The Cosmic Distance Ladder

An interactive zoom from the size of the Earth to the edge of the observable universe. It shows how each distance is *measured*, not just what it is. At every rung you take the measurement yourself and do the maths. Then you compare your result with the original historical value and the modern one, with error bars, and see how your errors carry up the ladder.

**Live:** https://sqrtnot.github.io/cosmic-distance-ladder/ - write-up on [my portfolio](https://sqrtnot.github.io/cosmic-distance-ladder.html)

## The rungs

| # | Rung | Method | Historical | Modern |
|---|------|--------|------------|--------|
| 1 | Earth's radius | Noon shadow at Alexandria vs Syene | Eratosthenes, c. 240 BC | Satellite geodesy |
| 2 | Moon | Lunar parallax | Hipparchus, c. 130 BC | Lunar laser ranging |
| 3 | Astronomical Unit | Parallax of Mars at opposition | Cassini & Richer, 1672 | Radar ranging |
| 4 | Nearby stars | Stellar parallax (61 Cygni) | Bessel, 1838 | Gaia |
| 5 | Andromeda | Cepheid period–luminosity law | Hubble, 1925 | HST and JWST Cepheids |
| 6 | Distant galaxies | Type Ia supernovae, then the Hubble law | Hubble (redshifts), 1929 | SH0ES supernovae |
| 7 | The observable universe | Hubble constant and the CMB | Penzias & Wilson, 1965 | Planck |

Each rung lists its assumptions and the rungs it depends on. It also has "what if" switches, such as dust extinction, the 1925 Cepheid calibration, and Syene being 0.36° off the Tropic, plus a short quiz.

## Where the error bars come from

Your error bar at each rung is built from what you actually did, then combined in quadrature with what you inherit from the rungs below:

- **Direct readings** (shadow, Moon, Mars and 61 Cygni): record several readings and the error comes from their scatter. With one reading it is the instrument's resolution: the Sun's half-degree blur on the shadow edge, or the seeing that makes Mars and the star jump between exposures.
- **Fits:** the Cepheid error comes from how cleanly your period folds the data plus the width of Leavitt's law. The supernova error comes from your fit's χ² plus the scatter left after the decline-rate correction. H₀'s error comes from the scatter of the points about your line.
- **Cross-checks** can replace parts of the ladder: radar ranging for the AU, and the NGC 4258 water maser as a geometric anchor for the Cepheids. The last rung shows how much each rung contributes to your error on H₀, next to the Hubble tension between the ladder and the CMB.

Your readings are kept in the page's URL, so "Copy a link to your ladder" shares exactly what you measured.

## Real data

- **Stars:** [HYG v4.1](https://codeberg.org/astronexus/hyg) (CC BY-SA 4.0). This covers every catalogued star within 60 pc, plus naked-eye stars out to 2 kpc, placed at their true distance and galactic longitude.
- **Galaxies:** 2MASS Redshift Survey v2.4 (Huchra et al. 2012), about 43,500 galaxies placed at cz / H₀.
- **61 Cygni field:** Gaia DR3, ESA/Gaia/DPAC (CC BY-SA 3.0 IGO).
- **Mars on 1672 Oct 1:** JPL Horizons. This gives its position near ψ² Aquarii, its orientation and its disc size.
- **Milky Way arms:** Reid et al. (2014) log-spiral fits. Local Group galaxy structure uses published sizes, inclinations and ring and arm parameters. Sources are cited in the code.
- **Planet maps:** Solar System Scope, CC BY 4.0, based on NASA data.

These parts are illustrative rather than real: large-scale structure beyond about 300 Mpc, the supernova host galaxy, and the orientation of the Solar System in the map.

## Running locally

There's no build step. The page loads `data/*.js`, so serve the folder over HTTP:

```bash
python3 -m http.server 8417
```

Then open http://localhost:8417.

The measurement model (`js/ladder.js`) has no DOM, and `node tests/check.mjs` checks it: the modern readings must reproduce the modern values, the Syene shadow must match the real geography, and the error bars must respond to readings and cross-checks. GitHub Actions runs it on every push.

## Rebuilding the data

To rebuild the data, download the source catalogues (HYG v4.1 CSV, the 2MRS v2.4 tarball, a Gaia DR3 cone around 61 Cyg, and the Solar System Scope 2k maps) into one folder, then run:

```bash
python3 tools/build_data.py <download_dir> data/sky.js
python3 tools/build_textures.py <texture_dir> data/textures.js
```

## Licence

`data/sky.js` is built from HYG and Gaia, so it is shared under their CC BY-SA terms. `data/textures.js` contains Solar System Scope maps under CC BY 4.0. Attribution for all of them is shown in the page footer.
