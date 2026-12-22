# Fizică – clasa a VI-a: plan și rezultat

- [x] Citit și transcris caietul (tasks/transcriere.md), cu `[neclar]` și semnalări
- [x] Poze rotite, tăiate pe pagină, WebP ≤150 KB (img/, 21 de pagini; pagina cu data nașterii exclusă)
- [x] index.html: Teorie (14 lecții), Grafice (SVG), Exersează, Test, robotel, recompense, fundal cu descoperiri
- [x] Teste jsdom (tests/fizica.test.mjs): 15 teste, rulate de 5 ori la rând fără eșec
- [x] Card „Fizică” pe pagina principală (local, nepublicat)
- [ ] Răspunsurile utilizatorului la `[neclar]` și la semnalările științifice
- [ ] Confirmarea utilizatorului pentru publicare (repo + GitHub Pages; pozele devin publice)

## Rezultat
- Dark mode și CSS de tipar sunt adăugate de la zero (aplicația `ro` nu le are).
- „O bancă pe capitol”: caietul are doar 2 capitole, deci băncile sunt pe teme (11) + „Toate amestecate”.
- Termenul „substanță” nu e definit în caiet, deci nu e în glosar.

## Audit și reparații (decembrie 2026)
- [x] Transformări fără rotunjire la 6 zecimale; „10.000” acceptat
- [x] Regula multiplilor din lecția 4; datele lecțiilor 1–5 (septembrie); etalon = măsurare indirectă
- [x] Contrast în modul întunecat; viteze realiste; „masă” și „substanță” în robotel
- [x] „Reia greșelile” păstrează datele graficului în întrebare
- [x] 19 teste trec
