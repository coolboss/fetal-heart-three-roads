# Three Roads – Fetal Heart Atlas

An interactive teaching atlas of congenital heart disease for obstetricians who do anomaly scans.

**Live app:** https://coolboss.github.io/fetal-heart-three-roads/

**Where to Deliver:** https://coolboss.github.io/fetal-heart-three-roads/#deliver

## The idea in one sentence
> The **haathi** needs the duct, the lungs need a **step**, and the door must not be **tight**.

- **HACI ≈ Haathi** – duct feeds the body (HLHS, critical AS, coarctation, interrupted arch) → grey baby → prostaglandin
- **STEP-T** – duct feeds the lungs (critical PS, TOF/PA, Ebstein, PA-IVS, tricuspid atresia) → blue baby → prostaglandin
- **T-H-T = TighT door** – atrial mixing/drainage (TGA, HLHS with intact septum, obstructed TAPVR) → blue fast → procedure, not a drug

## Tabs
| Tab | What it does |
|---|---|
| The City | Animated fetal circulation – three bypass roads, before and after birth |
| In a Nutshell | Haathi · step · tight door, grey vs blue baby, prostaglandin rule, shunts, the obstetrician's job |
| Three Roads | Classification, the "confession" on the 3VT view, the building-floors map, mnemonics |
| Atlas | 26 lesions – simulated 4CV / LVOT / RVOT / 3VT (+ abdomen, M-mode) beside normal, colour Doppler, flow map at fetal / birth / PGE1 |
| Where to Deliver | For obstetricians: pick the diagnosis on the fetal echo report, tick its warning words, get the colour (green, yellow, orange, red) – where, when, how to deliver and the first hour |
| TGA | Transposition: normal heart vs d-TGA vs ccTGA, and how each behaves |
| Lessons | 18 illustrated lessons and a Doppler lab with adjustable beam direction |
| Scan Room | If-X-think-Y rules, decision trees, finding → differential → next-check tables, level-of-care triage, sources |
| Quiz | Name that scan |

## Files
- `index.html` – the complete app in one file (open it in any browser)
- `src/` – source: ultrasound simulator (`us.js`), lesion data (`data.js`), lessons (`lessons.js`), app (`app.js`), page shell (`shell.html`)
- `deliver.html` – the Where to Deliver tool on its own (also shown inside the atlas tab); source in `src/deliver.html`
- `build.py` – rebuilds `index.html` and `deliver.html` from `src/`

Images are simulated teaching schematics, not real scans. Based on ISUOG 2023, ASE 2023, AHA 2014 and the references listed in the Scan Room tab. Not a substitute for a fetal echocardiogram or local protocols.
