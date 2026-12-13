/* ==========================================================================
   presets.js — Svi stvarni zadaci za II parcijalni ispit iz UNTZ Drive rokova
   i Vježbi 4 (Transformacija i rotacija) i Vježbi 5 (Projiciranje tijela).
   ========================================================================== */

window.KGPresets = [
  // ================= OBLAST 4: TRANSFORMACIJA I ROTACIJA =================
  {
    id: 'v4-1',
    category: 'transformacija',
    title: 'Zadatak 4.1 — Dvije transformacije heksaedra (pravac s)',
    source: 'Vježbe 4 · Popravni 12/04/2019',
    text: `Izvršiti dvije transformacije heksaedra ABCDEFGH tako da se heksaedar vidi iz željenog pravca s. Heksaedar je u prvom oktantu. Ravan transformacije R⊥F postaviti kroz tačku M. Ravan transformacije Q⊥R postaviti kroz tačku N. Dato je: A(40,10,0), B(20,30,0), C(40,50,0), M(-10,0,0), N(0,30,0), ugao xs''=60°, ugao -xs'=60°. Ishodište zadatka je O(240,150).`
  },
  {
    id: 'v4-3',
    category: 'transformacija',
    title: 'Zadatak 4.3 — Dvije transformacije zarubljene piramide',
    source: 'Završni 2014/15 · Slajdovi',
    text: `Izvršiti dvije transformacije zarubljene prave pravilne piramide ABCDEFGH. Ravan transformacije R⊥F postaviti kroz tačke M i N, a ravan transformacije Q⊥R postaviti kroz tačke N i P. Dato je: A(20,10,10), B(50,10,10), C(50,40,10), D(20,40,10), E(30,20,40), F(40,20,40), G(40,30,40), H(30,30,40), M(0,0,90), N(90,0,0), P(105,65,-15). Ishodište zadatka je O(160,150).`
  },
  {
    id: 'v4-4',
    category: 'transformacija',
    title: 'Zadatak 4.4 — Dvije transformacije oktaedra ABCDEF',
    source: 'Popravni 19.06.2025 · Zbirka',
    text: `Izvršiti dvije transformacije oktaedra ABCDEF tako da ABC pripada horizontalnici. Ravan transformacije R⊥F postaviti kroz tačku M(-10,0,0), a ravan transformacije Q⊥R postaviti kroz tačku N(0,40,0). Dato je: A(10,40,0), B(40,10,0), ugao -xs'=60°, ugao xs''=60°. Ishodište zadatka je O(170,165).`
  },
  {
    id: 'v4-7',
    category: 'transformacija',
    title: 'Zadatak 4.7 — Rotacija četverostrane piramide oko frontale f',
    source: 'Vježbe 4 · Zbirka',
    text: `Nacrtati dvije projekcije prave pravilne četverostrane piramide ABCDE koja se nalazi u prvom oktantu. Zatim piramidu rotirati za ugao -135° oko frontale f tačke M koja sa horizontalnicom zaklapa ugao -60°. Ravan transformacije uzeti kroz tačku N. Dato je: M(110,10,0), N(0,0,20), A(40,15,10), B(65,15,10), C(65,40,10), E(-,-,40). O(80,145).`
  },
  {
    id: 'v4-5',
    category: 'transformacija',
    title: 'Zadatak 4.5 — Rotacija pravilne prizme oko frontale f',
    source: 'Zbirka · Grafički rad',
    text: `Nacrtati dvije ortogonalne projekcije pravilne prizme ABCDEFGH koja se nalazi u prvom oktantu, a zatim prizmu rotirati za ugao od -120° oko frontale f tačke M koja sa horizontalnicom zaklapa ugao -60°. Ravan transformacije postaviti kroz tačku N. Dato je: A(40,10,0), B(65,10,0), C(65,35,0), D(40,35,0), E(40,10,35), F(65,10,35), G(65,35,35), H(40,35,35), M(110,15,0), N(0,0,25). O(80,145).`
  },

  // ================= OBLAST 5: PROJICIRANJE GEOMETRIJSKIH TIJELA =================
  {
    id: 'v5-1',
    category: 'projiciranje',
    title: 'Zadatak 5.1 — Projiciranje heksaedra (kocke) u ravnini E',
    source: 'Vježbe 5 · Popravni 19.06.2025 · Završni 2014/15',
    text: `Nacrtati projekcije heksaedra (kocke) čija osnova ABCD leži u ravnini E(-40,-40,60) sa središtem u tački S(-35,-,55), a tačka A(-40,-,25) je jedan njegov vrh. O(210,145).`
  },
  {
    id: 'v5-6',
    category: 'projiciranje',
    title: 'Zadatak 5.6 — Šesterostrana piramida sa osom SV (dodiruje H)',
    source: 'Vježbe 5 · Popravni 07/06/2019',
    text: `Nacrtati projekcije pravilne, uspravne, šesterostrane piramide čija osnova leži u ravnini E, koja jednim bridom osnove dodiruje horizontalnicu, ako je njena osa SV. Dato je: S(0,40,25), V(55,10,60). O(140,140).`
  },
  {
    id: 'v5-8',
    category: 'projiciranje',
    title: 'Zadatak 5.8 — Tetraedar ABCD, brid na pravcu p(M,N), vrh A na F',
    source: 'Popravni 12/04/2019 · Završni 18/01/2019 · 26/02/2021',
    text: `Nacrtati projekcije tetraedra ABCD kome jedan brid osnove leži na pravcu p(M,N), a njegov suprotan vrh je tačka A(50,0,25) na frontalnici. Dato je: M(8,5,55), N(21,28,21). Ishodište zadatka je O(140,150).`
  },
  {
    id: 'v5-2',
    category: 'projiciranje',
    title: 'Zadatak 5.2 — Kocka čiji brid leži na pravcu p(M,N) i vrh A',
    source: 'Popravni 24/08/2016 · 26/08/2018',
    text: `Nacrtati projekcije kocke čiji jedan brid leži na pravcu p(M,N), a tačka A(20,23,11) je jedan njen vrh. Dato je: M(50,40,8), N(37,8,50). Ishodište zadatka je O(140,155).`
  },
  {
    id: 'v5-5',
    category: 'projiciranje',
    title: 'Zadatak 5.5 — Peterostrana piramida u ravnini E (S, A, v)',
    source: 'Zbirka · Peta oblast',
    text: `Nacrtati projekcije pravilne, uspravne, peterostrane piramide čija osnova leži u ravnini E(36,25,30), sa središtem u tački S(-30,20,-), tačka A(-8,15,-) je jedan njen vrh, a visina piramide je v=80. O(190,140).`
  },
  {
    id: 'v5-12',
    category: 'projiciranje',
    title: 'Zadatak 5.12 — Uspravni rotacioni konus (stožac) u ravnini E',
    source: 'Popravni 2014/15 · Zbirka',
    text: `Nacrtati projekcije uspravnog, rotacionog konusa čija osnova leži u ravnini E(100,85,95) sa središtem u tački S(25,-,35), poluprečnik osnove r=30, a visina konusa v=60. Ishodište zadatka je O(210,145).`
  },
  {
    id: 'v5-11',
    category: 'projiciranje',
    title: 'Zadatak 5.11 — Uspravni rotacioni valjak u ravnini E',
    source: 'Popravni 26/02/2021 · Zbirka',
    text: `Nacrtati projekcije uspravnog, rotacionog valjka čija osnova leži u ravnini E(67,58,50), središte gornje osnove u tački V(17,55,58), a poluprečnik osnove valjka r=30. Ishodište zadatka je O(230,150).`
  }
];
