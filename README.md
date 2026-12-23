# KG Engine — Konstruktivna geometrija (A3)

Interaktivna web aplikacija (100% statična, spremna za **GitHub Pages**) za **grafičke radove I–VII i Drugi parcijalni ispit** iz Konstruktivne geometrije na Mašinskom fakultetu Univerziteta u Tuzli (UNTZ):
- **Oblast 4**: Dvije transformacije (heksaedar, zarubljena piramida, oktaedar, piramida, prizma) i rotacija oko frontale `f`
- **Oblast 5**: Projiciranje geometrijskih tijela (kocka/piramida/prizma u općoj ravnini `E`, kocka sa bridom na pravcu `p(M,N)`, šesterostrana piramida sa osom `SV`, tetraedar `ABCD` sa vrhom na `F`, valjak i konus u ravnini `E`)

## Ključne osobine
- **Strogo 1 korak = 1 potez**: Svaki korak crta tačno jednu liniju, tačku, luk šestara, kružnicu ili elipsu — nikada više linija odjednom.
- **Odakle je uzeto**: Uz svaki korak piše odakle je uzeta svaka tačka, dužina, pravac i otvor šestara (sa brojem koraka). To se računa iz samog crteža (`js/core/sources.js`), ne piše se ručno; ako mjera nema porijeklo, test pada.
- **Animacije**: Šestar, lenjir, trokut, uglomjer i olovka pokazuju kako se korak izvodi; brzina, ponavljanje (`R`) i gašenje su u alatnoj traci.
- **Prave A3 dimenzije (`420 × 297 mm`)**: Svaka linija i luk prikazuju tačnu dužinu u milimetrima, ugao, otvor šestara (`r`) i koordinate od lijevog i donjeg ruba A3 papira za uneseno ishodište `O(ox, oy)`.
- **Izvoz i štampa 1:1**: Mogućnost izvoza u `A3 SVG` (`420mm × 297mm`) i direktne štampe 1:1.

## Pokretanje na GitHub Pages (self-hosting)
1. Napravi novi repozitorij na GitHubu (npr. `kg-engine`).
2. Ubaci sve fajlove iz foldera `kg-solver` (`index.html`, `styles.css`, `js/...`) u root repozitorija i uradi `git push`.
3. U repozitoriju idi na **Settings → Pages → Build and deployment**:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` (folder `/ (root)`) → **Save**.
4. Nakon ~1 minute aplikacija je live na `https://<tvoje-korisnicko-ime>.github.io/kg-engine/`.

## Lokalno pokretanje
Dovoljno je otvoriti `index.html` direktno u pregledniku (nije potreban Node, npm ni build korak).

## Raspored koda
- `js/core/` — geometrija, tijela, graditelj koraka, porijeklo mjera (`sources.js`) i `engine.js` (jedini ulaz: zadatak → koraci)
- `js/constructions/` — konstrukcije koje se ponavljaju (tačke, ravnine, obaranje, transformacija, tijela, krive)
- `js/solvers/` — redoslijed konstrukcija za pojedine zadatke
- `js/data/` — podaci zadataka, rokovi i čitanje unesenog teksta
- `js/ui/` — crtanje, alati (animacije), ekrani

## Testovi
```bash
node tests/sources.js          # svaka mjera ima porijeklo; `node tests/sources.js G6.8` ispisuje jedan zadatak
node tests/stress.js           # svi zadaci i varijacije brojeva (može i po dijelovima: 1/4 … 4/4)
```
