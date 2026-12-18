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

## Rebuilding the data

To rebuild the data, download the source catalogues (HYG v4.1 CSV, the 2MRS v2.4 tarball, a Gaia DR3 cone around 61 Cyg, and the Solar System Scope 2k maps) into one folder, then run:

```bash
python3 tools/build_data.py <download_dir> data/sky.js
python3 tools/build_textures.py <texture_dir> data/textures.js
```

## Licence

`data/sky.js` is built from HYG and Gaia, so it is shared under their CC BY-SA terms. `data/textures.js` contains Solar System Scope maps under CC BY 4.0. Attribution for all of them is shown in the page footer.
