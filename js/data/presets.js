/* ==========================================================================
   presets.js — Svi stvarni zadaci za II parcijalni ispit iz UNTZ Drive rokova
   (Vježbe 4 & 5) + svih 30 zadataka iz RGGF zbirke (Mr. Sakić Noris):
     - Oblast 4: Transformacija i rotacija (5)
     - Oblast 5: UNTZ Rokovi & Vježbe 5 (7)
     - Zbirka · Obla tijela: Konus 1–11 + Valjak 1–4 (15)
     - Zbirka · Rogljasta tijela: Kocka 1–5 + Prizma 1–5 + Piramida 1–4 + Oktaedar 1 (15)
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

  // ================= OBLAST 5: PROJICIRANJE (UNTZ DRIVE) =================
  {
    id: 'v5-1',
    category: 'projiciranje',
    title: 'Zadatak 5.1 — Projiciranje heksaedra (kocke) u ravnini E',
    source: 'Vježbe 5 · Popravni 19.06.2025',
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
    source: 'Popravni 12/04/2019 · 26/02/2021',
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
  },

  // ================= ZBIRKA · OBLA TIJELA (KONUS 1–11, VALJAK 1–4) =================
  {
    id: 'rggf-k1',
    category: 'zbirka_obla',
    title: 'Konus 1 — U ravnini E, vrh V, jednom izvodnicom dodiruje Π2',
    source: 'RGGF Zbirka · Konus #1',
    text: `Nacrtati projekcije rotacionog stošca kome osnova leži u ravnini E(45,-60,60), ima vrh u tački V(90,0,105), a jednom izvodnicom dodiruje Π2. O(60,150).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cone_touch_F', label: 'Konus 1 — u ravnini E, vrh V, dodiruje Π2',
      origin: { ox: 60, oy: 150 }, planeE: { ex: 45, ey: -60, ez: 60 }, points: { V: { x: 90, y: 0, z: 105 } }
    }
  },
  {
    id: 'rggf-k2',
    category: 'zbirka_obla',
    title: 'Konus 2 — Zadana osa SV i tačka T na plaštu stošca',
    source: 'RGGF Zbirka · Konus #2',
    text: `Nacrtati projekcije rotacionog stošca kome je zadana osa p≡SV[S(0,35,40), V(60,75,75)] i tačka T(30,35,35) na plaštu stošca. O(80,150).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cone_axis_point_T', label: 'Konus 2 — osa SV i tačka T na plaštu',
      origin: { ox: 80, oy: 150 }, points: { S: { x: 0, y: 35, z: 40 }, V: { x: 60, y: 75, z: 75 }, T: { x: 30, y: 35, z: 35 } }
    }
  },
  {
    id: 'rggf-k3',
    category: 'zbirka_obla',
    title: 'Konus 3 — Vrh V, osnova u E, izvodnice pod uglom 60°',
    source: 'RGGF Zbirka · Konus #3',
    text: `Nacrtati projekcije rotacionog stošca kome je vrh u tački V(-15,110,25), osnova u ravnini E(-45,-30,60), a izvodnice zatvaraju sa osnovom ugao od 60°. O(150,150).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cone_vertex_plane_angle', label: 'Konus 3 — vrh V, osnova u E, ugao 60°',
      origin: { ox: 150, oy: 150 }, planeE: { ex: -45, ey: -30, ez: 60 }, points: { V: { x: -15, y: 110, z: 25 } }, angleDeg: 60
    }
  },
  {
    id: 'rggf-k4',
    category: 'zbirka_obla',
    title: 'Konus 4 — Ravnina E(∞,65,80), S, tačka A na obodu, h=70',
    source: 'RGGF Zbirka · Konus #4',
    text: `Nacrtati tri projekcije rotacionog stošca čija osnova leži u ravnini E(∞,65,80), sa središtem u tački S(50,-,40), tačka A(20,-,15) je na obodu osnove, a visina stošca je h=70. O(60,150).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cone_plane_S_A_h', label: 'Konus 4 — E(∞,65,80), S, A na obodu, h=70',
      origin: { ox: 60, oy: 150 }, planeE: { ex: Infinity, ey: 65, ez: 80 }, points: { S: { x: 50, y: null, z: 40 }, A: { x: 20, y: null, z: 15 } }, v: 70
    }
  },
  {
    id: 'rggf-k5',
    category: 'zbirka_obla',
    title: 'Konus 5 — Osa na VA, izvodnica na VB, vrh V, h=80',
    source: 'RGGF Zbirka · Konus #5',
    text: `Nacrtati projekcije rotacionog stošca kome je osa na pravcu p≡VA[V(0,30,80), A(30,50,30)], izvodnica na pravcu i≡VB[V, B(50,80,40)], ako je vrh u tački V, a visina stošca h=80. O(60,150).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cone_axis_ray_gen_ray', label: 'Konus 5 — osa VA, izvodnica VB, h=80',
      origin: { ox: 60, oy: 150 }, points: { V: { x: 0, y: 30, z: 80 }, A: { x: 30, y: 50, z: 30 }, B: { x: 50, y: 80, z: 40 } }, v: 80
    }
  },
  {
    id: 'rggf-k6',
    category: 'zbirka_obla',
    title: 'Konus 6 — Osa na VT, vrh V, osnova prolazi tačkom A',
    source: 'RGGF Zbirka · Konus #6',
    text: `Na pravcu p≡VT[V(-110,80,10), T(-30,25,80)] leži osa stošca, kome je vrh u tački V, a osnova prolazi tačkom A(-70,70,80). Nacrtati projekcije stošca. O(170,130).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cone_axis_VT_base_A', label: 'Konus 6 — osa VT, vrh V, osnova kroz A',
      origin: { ox: 170, oy: 130 }, points: { V: { x: -110, y: 80, z: 10 }, T: { x: -30, y: 25, z: 80 }, A: { x: -70, y: 70, z: 80 } }
    }
  },
  {
    id: 'rggf-k7',
    category: 'zbirka_obla',
    title: 'Konus 7 — Osa na SR, središte S, r=35, h=80',
    source: 'RGGF Zbirka · Konus #7',
    text: `Nacrtati projekcije rotacionog stošca kome je osa na pravcu p≡SR[S(95,35,35), R(110,15,20)], središte osnove u tački S, poluprečnik osnove r=35 i visina stošca h=80. O(30,160).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cone_axis_SR_r_h', label: 'Konus 7 — osa SR, središte S, r=35, h=80',
      origin: { ox: 30, oy: 160 }, points: { S: { x: 95, y: 35, z: 35 }, R: { x: 110, y: 15, z: 20 } }, r: 35, v: 80
    }
  },
  {
    id: 'rggf-k8',
    category: 'zbirka_obla',
    title: 'Konus 8 — S(30,30,35), prečnik 50, osnova ⊥ Π2 pod 30°, h=60',
    source: 'RGGF Zbirka · Konus #8',
    text: `Nacrtati projekcije rotacionog stošca kome je središte osnove u tački S(30,30,35), prečnik R=50, osnova okomita na Π2 i sa Π1 zatvara ugao od 30°, a visina stošca h=60. O(90,150).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cone_S_perpF_angleH', label: 'Konus 8 — S, 2r=50, osnova ⊥ Π2 (30°), h=60',
      origin: { ox: 90, oy: 150 }, points: { S: { x: 30, y: 30, z: 35 } }, r: 25, v: 60, angleDeg: 30
    }
  },
  {
    id: 'rggf-k9',
    category: 'zbirka_obla',
    title: 'Konus 9 — Istostrani stožac u E(150,130,100), r=40, d1=35, d2=45',
    source: 'RGGF Zbirka · Konus #9',
    text: `Nacrtati projekcije istostranog rotacionog stošca čija osnova poluprečnika r=40 leži u ravnini E(150,130,100) sa središtem u tački S udaljenom za d1=35 od Π1, a za d2=45 od Π2. O(40,150).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cone_equilateral_plane_d1d2', label: 'Konus 9 — istostrani u E, r=40, d1=35, d2=45',
      origin: { ox: 40, oy: 150 }, planeE: { ex: 150, ey: 130, ez: 100 }, points: {}, r: 40, d1: 35, d2: 45
    }
  },
  {
    id: 'rggf-k10',
    category: 'zbirka_obla',
    title: 'Konus 10 — Istostrani stožac, osa na AS, središte S, r=30',
    source: 'RGGF Zbirka · Konus #10',
    text: `Na pravcu p≡AS[A(10,10,75), S(80,60,30)] leži osa istostranog stošca, sa središtem u tački S i poluprečnikom osnove r=30. Nacrtati projekcije stošca. O(50,150).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cone_equilateral_axis_AS', label: 'Konus 10 — istostrani, osa AS, S, r=30',
      origin: { ox: 50, oy: 150 }, points: { A: { x: 10, y: 10, z: 75 }, S: { x: 80, y: 60, z: 30 } }, r: 30
    }
  },
  {
    id: 'rggf-k11',
    category: 'zbirka_obla',
    title: 'Konus 11 — Tri izvodnice dužine d=90 na VA, VB i VC',
    source: 'RGGF Zbirka · Konus #11',
    text: `Nacrtati projekcije uspravnog rotacionog stošca kome tri izvodnice, dužine d=90, leže na pravcima: a≡VA[V(90,80,70), A(0,25,40)], b≡VB[V, B(5,45,25)] i c≡VC[V, C(70,50,30)]. O(50,140).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cone_three_generators', label: 'Konus 11 — 3 izvodnice d=90 (VA, VB, VC)',
      origin: { ox: 50, oy: 140 }, points: { V: { x: 90, y: 80, z: 70 }, A: { x: 0, y: 25, z: 40 }, B: { x: 5, y: 45, z: 25 }, C: { x: 70, y: 50, z: 30 } }, genLen: 90
    }
  },
  {
    id: 'rggf-v1',
    category: 'zbirka_obla',
    title: 'Valjak 1 — U ravnini E(-30,-30,30), gornji centar V, tačka T na donjem obodu',
    source: 'RGGF Zbirka · Valjak #1',
    text: `Nacrtati projekcije uspravnog rotacionog valjka kome osnova leži u ravnini E(-30,-30,30), ako mu je središte gornje osnove V(-55,10,80), a tačka T(-20,15,25) na obodu donje osnove. O(130,130).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cyl_plane_V_rimT', label: 'Valjak 1 — u E, gornji V, T na donjem obodu',
      origin: { ox: 130, oy: 130 }, planeE: { ex: -30, ey: -30, ez: 30 }, points: { V: { x: -55, y: 10, z: 80 }, T: { x: -20, y: 15, z: 25 } }
    }
  },
  {
    id: 'rggf-v2',
    category: 'zbirka_obla',
    title: 'Valjak 2 — Osa na SR, S donji centar, tačka T na plaštu, h=80',
    source: 'RGGF Zbirka · Valjak #2',
    text: `Nacrtati projekcije uspravnog rotacionog valjka kome osa leži na pravcu p≡SR[S(95,35,35), R(110,15,20)], ako je S središte donje osnove, tačka T(50,35,50) na njegovom plaštu, a visina valjka je h=80. O(50,150).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cyl_axis_SR_mantleT_h', label: 'Valjak 2 — osa SR, T na plaštu, h=80',
      origin: { ox: 50, oy: 150 }, points: { S: { x: 95, y: 35, z: 35 }, R: { x: 110, y: 15, z: 20 }, T: { x: 50, y: 35, z: 50 } }, v: 80
    }
  },
  {
    id: 'rggf-v3',
    category: 'zbirka_obla',
    title: 'Valjak 3 — U ravnini E(30,30,30), S(-20,-,20), T na gornjem obodu',
    source: 'RGGF Zbirka · Valjak #3',
    text: `Nacrtati projekcije uspravnog rotacionog valjka kome osnova leži u ravnini E(30,30,30), ako je središte osnove u tački S(-20,-,20), a tačka T(20,40,40) na obodu gornje osnove. O(90,140).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cyl_plane_S_topRimT', label: 'Valjak 3 — u E, S, tačka T na gornjem obodu',
      origin: { ox: 90, oy: 140 }, planeE: { ex: 30, ey: 30, ez: 30 }, points: { S: { x: -20, y: null, z: 20 }, T: { x: 20, y: 40, z: 40 } }
    }
  },
  {
    id: 'rggf-v4',
    category: 'zbirka_obla',
    title: 'Valjak 4 — Poznata osa SV[S(20,40,40), V(80,40,60)], r=30',
    source: 'RGGF Zbirka · Valjak #4',
    text: `Nacrtati projekcije uspravnog rotacionog valjka kome je poznata osa SV[S(20,40,40), V(80,40,60)] i poluprečnik osnove r=30. O(60,140).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cyl_axis_SV_r', label: 'Valjak 4 — osa SV, r=30',
      origin: { ox: 60, oy: 140 }, points: { S: { x: 20, y: 40, z: 40 }, V: { x: 80, y: 40, z: 60 } }, r: 30
    }
  },

  // ================= ZBIRKA · ROGLJASTA TIJELA (KOCKA 1–5, PRIZMA 1–5, PIRAMIDA 1–4, OKTAEDAR 1) =================
  {
    id: 'rggf-c1',
    category: 'zbirka_rogljasta',
    title: 'Kocka 1 — U E(130,110,80), A∈Π1 (d=40 od Π2), B∈Π2, a=50',
    source: 'RGGF Zbirka · Kocka #1',
    text: `Nacrtati projekcije kocke čija osnova leži u ravnini E(130,110,80), sa vrhom A na Π1 udaljen za d=40 od Π2, vrh B je na Π2, a brid kocke je a=50. O(40,160).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cube_plane_A_H_B_F_a', label: 'Kocka 1 — u E, A∈Π1 (d=40), B∈Π2, a=50',
      origin: { ox: 40, oy: 160 }, planeE: { ex: 130, ey: 110, ez: 80 }, points: {}, d2: 40, edgeA: 50
    }
  },
  {
    id: 'rggf-c2',
    category: 'zbirka_rogljasta',
    title: 'Kocka 2 — Brid osnove na pravcu p≡MN, središte osnove S',
    source: 'RGGF Zbirka · Kocka #2',
    text: `Nacrtati projekcije kocke kojoj jedan brid osnove leži na pravcu p≡MN[M(-45,60,5), N(-90,15,20)], ako je tačka S(-60,30,35) središte osnove. O(170,150).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cube_edge_line_center_S', label: 'Kocka 2 — brid na p(M,N), središte S',
      origin: { ox: 170, oy: 150 }, points: { M: { x: -45, y: 60, z: 5 }, N: { x: -90, y: 15, z: 20 }, S: { x: -60, y: 30, z: 35 } }
    }
  },
  {
    id: 'rggf-c3',
    category: 'zbirka_rogljasta',
    title: 'Kocka 3 — Ploha u E(140,120,90), suprotni centar V, 4 brida ∥ Π2',
    source: 'RGGF Zbirka · Kocka #3',
    text: `Nacrtati projekcije kocke kojoj jedna ploha leži u ravnini E(140,120,90), a središte suprotne plohe u tački V(75,70,85), dok su joj četiri brida paralelna sa Π2. O(40,140).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cube_plane_V_4edges_F', label: 'Kocka 3 — ploha u E, centar V, 4 brida ∥ Π2',
      origin: { ox: 40, oy: 140 }, planeE: { ex: 140, ey: 120, ez: 90 }, points: { V: { x: 75, y: 70, z: 85 } }
    }
  },
  {
    id: 'rggf-c4',
    category: 'zbirka_rogljasta',
    title: 'Kocka 4 — Vrh A(100,45,40), suprotna ploha u E, vrh F∈Π2',
    source: 'RGGF Zbirka · Kocka #4',
    text: `Nacrtati projekcije kocke kojoj je jedan vrh u tački A(100,45,40), suprotna ploha u ravnini E(130,80,110) čiji je vrh F u Π2. O(60,130).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'cube_vertex_A_oppPlane_E_F_in_P2', label: 'Kocka 4 — vrh A, suprotna ploha u E, F∈Π2',
      origin: { ox: 60, oy: 130 }, planeE: { ex: 130, ey: 80, ez: 110 }, points: { A: { x: 100, y: 45, z: 40 } }
    }
  },
  {
    id: 'rggf-c5',
    category: 'zbirka_rogljasta',
    title: 'Kocka 5 — Kvadrat ABCD sa dijagonalom AC u E(∞,40,70)',
    source: 'RGGF Zbirka · Kocka #5',
    text: `Kvadrat ABCD kome je dijagonala AC[A(15,-,20), C(70,-,50)] leži u ravnini E(∞,40,70) i predstavlja osnovu kocke. Nacrtati tri projekcije kocke. O(110,150).`
  },
  {
    id: 'rggf-pr1',
    category: 'zbirka_rogljasta',
    title: 'Prizma 1 — Trostrana uspravna u E(40,∞,30), A, S, h=60',
    source: 'RGGF Zbirka · Prizma #1',
    text: `Istostrani trougao ABC koji leži u ravnini E(40,∞,30) sa vrhom u tački A(-30,20,-) i središtem u tački S(-10,40,-), predstavlja osnovu uspravne trostrane prizme visine h=60. Nacrtati projekcije prizme. O(70,140).`
  },
  {
    id: 'rggf-pr2',
    category: 'zbirka_rogljasta',
    title: 'Prizma 2 — Četverostrana, osa SV i tačka T na bočnom bridu',
    source: 'RGGF Zbirka · Prizma #2',
    text: `Nacrtati projekcije uspravne četverostrane prizme kojoj je data osa SV[S(45,65,40), V(85,20,75)] i tačka T(50,25,70) na bočnom bridu. O(70,150).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'prism_axis_SV_edgeT', label: 'Prizma 2 — 4-str., osa SV, T na bočnom bridu', nSides: 4,
      origin: { ox: 70, oy: 150 }, points: { S: { x: 45, y: 65, z: 40 }, V: { x: 85, y: 20, z: 75 }, T: { x: 50, y: 25, z: 70 } }
    }
  },
  {
    id: 'rggf-pr3',
    category: 'zbirka_rogljasta',
    title: 'Prizma 3 — Dvije stranice na paralelnim pravcima a(A,M) i b(N), h=80',
    source: 'RGGF Zbirka · Prizma #3',
    text: `Nacrtati projekcije uspravne četverostrane prizme kojoj su dvije stranice donje osnove na paralelnim pravcima a≡AM[A(20,40,10), M(80,55,40)] i b≡N(20,10,50), ako je jedan vrh osnove u tački A, a visina prizme h=80. O(100,150).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'prism_parallel_lines_a_b', label: 'Prizma 3 — 4-str., paralelni pravci a∥b, h=80',
      origin: { ox: 100, oy: 150 }, points: { A: { x: 20, y: 40, z: 10 }, M: { x: 80, y: 55, z: 40 }, N: { x: 20, y: 10, z: 50 } }, v: 80
    }
  },
  {
    id: 'rggf-pr4',
    category: 'zbirka_rogljasta',
    title: 'Prizma 4 — Baze u paralelnim ravninama P∥E, prostorna dijagonala MN',
    source: 'RGGF Zbirka · Prizma #4',
    text: `Nacrtati projekcije pravilne četverostrane prizme kojoj su baze u međusobno paralelnim ravninama P(100,-75,-80) ∥ E(-10,-,-), a prostorna dijagonala na pravcu a≡MN[M(135,40,40), N(185,-35,55)]. O(15,120).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'prism_parallel_planes_diag_MN', label: 'Prizma 4 — paralelne ravnine P∥E, dijagonala MN',
      origin: { ox: 15, oy: 120 }, planeP: { ex: 100, ey: -75, ez: -80 }, planeE2x: -10,
      points: { M: { x: 135, y: 40, z: 40 }, N: { x: 185, y: -35, z: 55 } }
    }
  },
  {
    id: 'rggf-pr5',
    category: 'zbirka_rogljasta',
    title: 'Prizma 5 — Šestostrana uspravna u E(-40,∞,30), S, A, h=70',
    source: 'RGGF Zbirka · Prizma #5',
    text: `Nacrtati projekcije pravilne uspravne šestostrane prizme čija osnova leži u ravnini E(-40,∞,30) sa središtem u tački S(-5,40,-), tačka A(0,70,-) je jedan njen vrh osnove, a visina prizme h=70. O(140,150).`
  },
  {
    id: 'rggf-pi1',
    category: 'zbirka_rogljasta',
    title: 'Piramida 1 — Šestostrana, osa SV, bočni brid b=75, AB ∥ Π2',
    source: 'RGGF Zbirka · Piramida #1',
    text: `Nacrtati projekcije pravilne šestostrane piramide čija je osa SV[S(30,40,50), V(70,80,10)], dužina bridova b=75, a brid osnove AB paralelan sa Π2. O(80,140).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'pyramid_axis_SV_latEdge_b_AB_F', label: 'Piramida 1 — 6-str., osa SV, b=75, AB∥Π2', nSides: 6,
      origin: { ox: 80, oy: 140 }, points: { S: { x: 30, y: 40, z: 50 }, V: { x: 70, y: 80, z: 10 } }, latEdge: 75
    }
  },
  {
    id: 'rggf-pi2',
    category: 'zbirka_rogljasta',
    title: 'Piramida 2 — Šestostrana u E(110,80,70), vrh V, rogalj u Π1',
    source: 'RGGF Zbirka · Piramida #2',
    text: `Na ravnini E(110,80,70) nalazi se baza pravilne uspravne šestostrane piramide sa vrhom u tački V(70,70,70). Jedan rogalj baze leži u prvoj projekcionoj ravni. Nacrtati projekcije piramide. O(90,150).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'pyramid_plane_E_V_corner_H', label: 'Piramida 2 — 6-str. u E, vrh V, rogalj u Π1', nSides: 6,
      origin: { ox: 90, oy: 150 }, planeE: { ex: 110, ey: 80, ez: 70 }, points: { V: { x: 70, y: 70, z: 70 } }
    }
  },
  {
    id: 'rggf-pi3',
    category: 'zbirka_rogljasta',
    title: 'Piramida 3 — Kvadrat ABCD sa dijagonalom AC u E(30,30,-40), h=65',
    source: 'RGGF Zbirka · Piramida #3',
    text: `Kvadrat ABCD sa dijagonalom AC[A(50,50,-), C(-10,60,-)] koji leži u ravnini E(30,30,-40) predstavlja osnovu uspravne piramide visine h=65. Nacrtati projekcije piramide. O(100,150).`
  },
  {
    id: 'rggf-pi4',
    category: 'zbirka_rogljasta',
    title: 'Piramida 4 — Petostrana, h=70, u ravnini K(-100,80,100), S, A',
    source: 'RGGF Zbirka · Piramida #4',
    text: `Nacrtati projekcije pravilne petostrane piramide visine h=70, čija osnova leži u ravnini K(-100,80,100), središte osnove je u tački S(-35,30,-), a jedan vrh osnove je u tački A(-20,25,-). O(140,150).`
  },
  {
    id: 'rggf-o1',
    category: 'zbirka_rogljasta',
    title: 'Oktaedar 1 — Osa na p≡MN, rogalj osnog presjeka A(70,60,45)',
    source: 'RGGF Zbirka · Oktaedar #1',
    text: `Pravac p≡MN[M(0,85,90), N(60,15,0)] predstavlja osu oktaedra, a tačka A(70,60,45) jedan njegov rogalj osnog presjeka. Nacrtati projekcije oktaedra. O(90,160).`,
    parsed: {
      type: 'pdf_task', pdfVariant: 'octahedron_axis_MN_corner_A', label: 'Oktaedar 1 — osa MN, rogalj A',
      origin: { ox: 90, oy: 160 }, points: { M: { x: 0, y: 85, z: 90 }, N: { x: 60, y: 15, z: 0 }, A: { x: 70, y: 60, z: 45 } }
    }
  }
];
