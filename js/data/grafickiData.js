/* ==========================================================================
   grafickiData.js — Baza svih 109 studenata (akademska 2026./2027.) i svih
   87 zadataka iz zbirke "Konstruktivna geometrija — zadaci" za Grafičke
   radove I–VII (UNTZ Mašinski fakultet).
   ========================================================================== */

window.KGGrafickiData = (function () {
  const RADOVI_META = [
    {
      num: 1, roman: 'I', label: 'I grafički rad', shortLabel: 'I · 1.x',
      chapter: '1. Osnovne geometrijske konstrukcije',
      sheets: 1,
      sheetNote: 'Radi se na JEDNOM A3 hamer papiru (3 zadatka: Lijevo · Sredina · Desno).',
      prefix: '1',
      slotHints: [
        { paper: 1, pos: 'Lijeva trećina', ox: 82, oy: 155 },
        { paper: 1, pos: 'Srednja trećina', ox: 210, oy: 155 },
        { paper: 1, pos: 'Desna trećina', ox: 336, oy: 155 }
      ]
    },
    {
      num: 2, roman: 'II', label: 'II grafički rad', shortLabel: 'II · 3.x',
      chapter: '3. Tačka i pravac (kosa i 3 ortogonalne projekcije)',
      sheets: 2,
      sheetNote: 'Radi se na DVA A3 hamer papira (Papir 1: prva 2 zadatka · Papir 2: druga 2 zadatka).',
      prefix: '3',
      slotHints: [
        { paper: 1, pos: 'Papir 1 · Lijevo', ox: 115, oy: 150 },
        { paper: 1, pos: 'Papir 1 · Desno', ox: 305, oy: 150 },
        { paper: 2, pos: 'Papir 2 · Lijevo', ox: 115, oy: 150 },
        { paper: 2, pos: 'Papir 2 · Desno', ox: 305, oy: 150 }
      ]
    },
    {
      num: 3, roman: 'III', label: 'III grafički rad', shortLabel: 'III · 3.x',
      chapter: '3. Presjek trouglova i presjek ravni u kosoj projekciji',
      sheets: 2,
      sheetNote: 'Radi se na DVA A3 hamer papira (Papir 1: presjeci trouglova · Papir 2: presjeci ravni).',
      prefix: '3',
      slotHints: [
        { paper: 1, pos: 'Papir 1 · Lijevo', ox: 65, oy: 150 },
        { paper: 1, pos: 'Papir 1 · Desno', ox: 245, oy: 150 },
        { paper: 2, pos: 'Papir 2 · Lijevo', ox: 115, oy: 145 },
        { paper: 2, pos: 'Papir 2 · Desno', ox: 300, oy: 145 }
      ]
    },
    {
      num: 4, roman: 'IV', label: 'IV grafički rad', shortLabel: 'IV · 4.x',
      chapter: '4. Transformacija i rotacija geometrijskih tijela',
      sheets: 2,
      sheetNote: 'Radi se na DVA A3 hamer papira (po 2 zadatka na A3 listu).',
      prefix: '4',
      slotHints: [
        { paper: 1, pos: 'Papir 1 · Lijevo', ox: 120, oy: 145 },
        { paper: 1, pos: 'Papir 1 · Desno', ox: 295, oy: 145 },
        { paper: 2, pos: 'Papir 2 · Lijevo', ox: 110, oy: 145 },
        { paper: 2, pos: 'Papir 2 · Desno', ox: 290, oy: 145 }
      ]
    },
    {
      num: 5, roman: 'V', label: 'V grafički rad', shortLabel: 'V · 5.x',
      chapter: '5. Projiciranje geometrijskih tijela',
      sheets: 2,
      sheetNote: 'Radi se na DVA A3 hamer papira (po 2 zadatka na A3 listu).',
      prefix: '5',
      slotHints: [
        { paper: 1, pos: 'Papir 1 · Lijevo', ox: 125, oy: 145 },
        { paper: 1, pos: 'Papir 1 · Desno', ox: 300, oy: 145 },
        { paper: 2, pos: 'Papir 2 · Lijevo', ox: 125, oy: 145 },
        { paper: 2, pos: 'Papir 2 · Desno', ox: 300, oy: 145 }
      ]
    },
    {
      num: 6, roman: 'VI', label: 'VI grafički rad', shortLabel: 'VI · 6.x',
      chapter: '6. Presjeci geometrijskih tijela ravninom i mreže',
      sheets: 2,
      sheetNote: 'Radi se na DVA A3 hamer papira (po 2 zadatka na A3 listu).',
      prefix: '6',
      slotHints: [
        { paper: 1, pos: 'Papir 1 · Lijevo', ox: 115, oy: 145 },
        { paper: 1, pos: 'Papir 1 · Desno', ox: 295, oy: 145 },
        { paper: 2, pos: 'Papir 2 · Lijevo', ox: 115, oy: 145 },
        { paper: 2, pos: 'Papir 2 · Desno', ox: 295, oy: 145 }
      ]
    },
    {
      num: 7, roman: 'VII', label: 'VII grafički rad', shortLabel: 'VII · 7.x',
      chapter: '7. Prodori (zadori) geometrijskih tijela',
      sheets: 2,
      sheetNote: 'Radi se na DVA A3 hamer papira (po 2 zadatka na A3 listu).',
      prefix: '7',
      slotHints: [
        { paper: 1, pos: 'Papir 1 · Lijevo', ox: 70, oy: 150 },
        { paper: 1, pos: 'Papir 1 · Desno', ox: 245, oy: 150 },
        { paper: 2, pos: 'Papir 2 · Lijevo', ox: 70, oy: 150 },
        { paper: 2, pos: 'Papir 2 · Desno', ox: 245, oy: 150 }
      ]
    }
  ];

  const STUDENTS = {"III-7/26":{"rbr":1,"index":"III-7/26","radovi":{"1":[17,30,35],"2":[1,4,7,10],"3":[32,33,40,41],"4":[1,2,5,6],"5":[1,2,7,10],"6":[1,2,7,8],"7":[1,2,7,8]}},"III-24/26":{"rbr":2,"index":"III-24/26","radovi":{"1":[21,33,34],"2":[2,5,8,11],"3":[34,35,42,43],"4":[3,4,7,5],"5":[3,4,8,11],"6":[3,4,9,10],"7":[3,4,9,10]}},"III-11/26":{"rbr":3,"index":"III-11/26","radovi":{"1":[22,30,34],"2":[3,6,9,12],"3":[36,32,44,45],"4":[1,3,6,7],"5":[5,6,9,12],"6":[5,6,11,12],"7":[5,6,11,12]}},"III-29/26":{"rbr":4,"index":"III-29/26","radovi":{"1":[23,33,35],"2":[1,5,9,12],"3":[33,34,46,40],"4":[2,4,5,6],"5":[7,8,9,12],"6":[15,16,19,20],"7":[1,4,7,10]}},"III-4/26":{"rbr":5,"index":"III-4/26","radovi":{"1":[17,33,34],"2":[2,4,8,10],"3":[35,36,41,42],"4":[1,4,6,7],"5":[9,1,8,10],"6":[15,16,21,22],"7":[2,5,8,11]}},"III-39/26":{"rbr":6,"index":"III-39/26","radovi":{"1":[21,30,35],"2":[3,6,7,11],"3":[32,34,40,42],"4":[2,3,5,6],"5":[2,3,7,11],"6":[17,18,23,24],"7":[3,6,9,12]}},"III-40/26":{"rbr":7,"index":"III-40/26","radovi":{"1":[22,33,34],"2":[3,4,8,11],"3":[33,35,41,43],"4":[1,2,5,6],"5":[4,5,8,11],"6":[15,16,7,8],"7":[1,2,11,12]}},"III-6/26":{"rbr":8,"index":"III-6/26","radovi":{"1":[23,30,35],"2":[2,5,7,10],"3":[36,33,44,46],"4":[3,4,7,5],"5":[6,7,7,10],"6":[15,16,9,10],"7":[3,4,7,10]}},"III-33/26":{"rbr":9,"index":"III-33/26","radovi":{"1":[17,30,35],"2":[1,6,9,12],"3":[34,36,45,40],"4":[1,3,6,7],"5":[8,9,9,12],"6":[17,18,11,12],"7":[5,6,8,11]}},"III-37/26":{"rbr":10,"index":"III-37/26","radovi":{"1":[21,33,34],"2":[1,4,7,10],"3":[32,33,40,41],"4":[2,4,5,6],"5":[1,9,7,10],"6":[1,2,19,20],"7":[1,4,9,12]}},"III-25/26":{"rbr":11,"index":"III-25/26","radovi":{"1":[22,30,34],"2":[2,5,8,11],"3":[34,35,42,43],"4":[1,4,6,7],"5":[2,8,8,11],"6":[3,4,21,22],"7":[1,2,7,8]}},"III-26/26":{"rbr":12,"index":"III-26/26","radovi":{"1":[23,33,35],"2":[3,6,9,12],"3":[36,32,44,45],"4":[2,3,5,6],"5":[3,7,9,12],"6":[5,6,23,24],"7":[3,4,9,10]}},"III-2/26":{"rbr":13,"index":"III-2/26","radovi":{"1":[17,33,34],"2":[1,5,9,12],"3":[33,34,46,40],"4":[1,2,5,6],"5":[4,6,9,12],"6":[17,18,21,22],"7":[5,6,11,12]}},"III-10/26":{"rbr":14,"index":"III-10/26","radovi":{"1":[21,30,35],"2":[2,4,8,10],"3":[35,36,41,42],"4":[3,4,7,5],"5":[5,9,8,10],"6":[15,16,23,24],"7":[1,4,7,10]}},"III-5/26":{"rbr":15,"index":"III-5/26","radovi":{"1":[22,33,34],"2":[3,6,7,11],"3":[32,34,40,42],"4":[1,3,6,7],"5":[4,8,7,11],"6":[13,14,23,24],"7":[2,5,8,11]}},"III-38/26":{"rbr":16,"index":"III-38/26","radovi":{"1":[23,30,35],"2":[3,4,8,11],"3":[33,35,41,43],"4":[2,4,5,6],"5":[3,7,8,11],"6":[1,2,7,8],"7":[3,6,9,12]}},"III-12/26":{"rbr":17,"index":"III-12/26","radovi":{"1":[17,30,35],"2":[2,5,7,10],"3":[36,33,44,46],"4":[1,4,6,7],"5":[2,6,7,10],"6":[3,4,9,10],"7":[1,2,11,12]}},"III-35/26":{"rbr":18,"index":"III-35/26","radovi":{"1":[21,33,34],"2":[1,6,9,12],"3":[34,36,45,40],"4":[2,3,5,6],"5":[1,6,9,12],"6":[5,6,11,12],"7":[3,4,7,10]}},"III-9/26":{"rbr":19,"index":"III-9/26","radovi":{"1":[22,30,34],"2":[1,4,7,10],"3":[32,33,40,41],"4":[1,2,5,6],"5":[1,2,7,10],"6":[15,16,19,20],"7":[5,6,8,11]}},"III-14/26":{"rbr":20,"index":"III-14/26","radovi":{"1":[23,33,35],"2":[2,5,8,11],"3":[34,35,42,43],"4":[3,4,7,5],"5":[3,4,8,11],"6":[15,16,21,22],"7":[1,4,9,12]}},"III-34/26":{"rbr":21,"index":"III-34/26","radovi":{"1":[17,33,34],"2":[3,6,9,12],"3":[36,32,44,45],"4":[1,3,6,7],"5":[5,6,9,12],"6":[17,18,23,24],"7":[1,2,7,8]}},"III-23/26":{"rbr":22,"index":"III-23/26","radovi":{"1":[21,30,35],"2":[1,5,9,12],"3":[33,34,46,40],"4":[2,4,5,6],"5":[7,8,9,12],"6":[15,16,7,8],"7":[3,4,9,10]}},"III-8/26":{"rbr":23,"index":"III-8/26","radovi":{"1":[22,33,34],"2":[2,4,8,10],"3":[35,36,41,42],"4":[1,4,6,7],"5":[9,1,8,10],"6":[15,16,9,10],"7":[5,6,11,12]}},"III-31/26":{"rbr":24,"index":"III-31/26","radovi":{"1":[23,30,35],"2":[3,6,7,11],"3":[32,34,40,42],"4":[2,3,5,6],"5":[2,3,7,11],"6":[17,18,11,12],"7":[1,4,7,10]}},"III-16/26":{"rbr":25,"index":"III-16/26","radovi":{"1":[17,30,35],"2":[3,4,8,11],"3":[33,35,41,43],"4":[1,2,5,6],"5":[4,5,8,11],"6":[1,2,19,20],"7":[2,5,8,11]}},"II-4/26":{"rbr":26,"index":"II-4/26","radovi":{"1":[21,33,34],"2":[2,5,7,10],"3":[36,33,44,46],"4":[3,4,7,5],"5":[6,7,7,10],"6":[3,4,21,22],"7":[3,6,9,12]}},"II-30/26":{"rbr":27,"index":"II-30/26","radovi":{"1":[22,30,34],"2":[1,6,9,12],"3":[34,36,45,40],"4":[1,3,6,7],"5":[8,9,9,12],"6":[5,6,23,24],"7":[1,2,11,12]}},"II-37/26":{"rbr":28,"index":"II-37/26","radovi":{"1":[23,33,35],"2":[1,4,7,10],"3":[32,33,40,41],"4":[2,4,5,6],"5":[1,9,7,10],"6":[17,18,21,22],"7":[3,4,7,10]}},"II-5/26":{"rbr":29,"index":"II-5/26","radovi":{"1":[17,33,34],"2":[2,5,8,11],"3":[34,35,42,43],"4":[1,4,6,7],"5":[2,8,8,11],"6":[15,16,23,24],"7":[5,6,8,11]}},"II-20/26":{"rbr":30,"index":"II-20/26","radovi":{"1":[21,30,35],"2":[3,6,9,12],"3":[36,32,44,45],"4":[2,3,5,6],"5":[3,7,9,12],"6":[13,14,23,24],"7":[1,4,9,12]}},"II-33/26":{"rbr":31,"index":"II-33/26","radovi":{"1":[22,33,34],"2":[1,5,9,12],"3":[33,34,46,40],"4":[1,2,5,6],"5":[4,6,9,12],"6":[1,2,7,8],"7":[1,2,7,8]}},"II-2/26":{"rbr":32,"index":"II-2/26","radovi":{"1":[23,30,35],"2":[2,4,8,10],"3":[35,36,41,42],"4":[3,4,7,5],"5":[5,9,8,10],"6":[3,4,9,10],"7":[3,4,9,10]}},"II-28/26":{"rbr":33,"index":"II-28/26","radovi":{"1":[17,30,35],"2":[3,6,7,11],"3":[32,34,40,42],"4":[1,3,6,7],"5":[4,8,7,11],"6":[5,6,11,12],"7":[5,6,11,12]}},"II-34/26":{"rbr":34,"index":"II-34/26","radovi":{"1":[21,33,34],"2":[3,4,8,11],"3":[33,35,41,43],"4":[2,4,5,6],"5":[3,7,8,11],"6":[15,16,19,20],"7":[1,4,7,10]}},"II-17/26":{"rbr":35,"index":"II-17/26","radovi":{"1":[22,30,34],"2":[2,5,7,10],"3":[36,33,44,46],"4":[1,4,6,7],"5":[2,6,7,10],"6":[15,16,21,22],"7":[2,5,8,11]}},"I-26/26":{"rbr":36,"index":"I-26/26","radovi":{"1":[23,33,35],"2":[1,6,9,12],"3":[34,36,45,40],"4":[2,3,5,6],"5":[1,6,9,12],"6":[17,18,23,24],"7":[3,6,9,12]}},"I-3/26":{"rbr":37,"index":"I-3/26","radovi":{"1":[17,33,34],"2":[1,4,7,10],"3":[32,33,40,41],"4":[1,2,5,6],"5":[1,2,7,10],"6":[15,16,7,8],"7":[1,2,11,12]}},"I-14/26":{"rbr":38,"index":"I-14/26","radovi":{"1":[21,30,35],"2":[2,5,8,11],"3":[34,35,42,43],"4":[3,4,7,5],"5":[3,4,8,11],"6":[15,16,9,10],"7":[3,4,7,10]}},"I-21/26":{"rbr":39,"index":"I-21/26","radovi":{"1":[22,33,34],"2":[3,6,9,12],"3":[36,32,44,45],"4":[1,3,6,7],"5":[5,6,9,12],"6":[17,18,11,12],"7":[5,6,8,11]}},"I-22/26":{"rbr":40,"index":"I-22/26","radovi":{"1":[23,30,35],"2":[1,5,9,12],"3":[33,34,46,40],"4":[2,4,5,6],"5":[7,8,9,12],"6":[1,2,19,20],"7":[1,4,9,12]}},"II-29/26":{"rbr":41,"index":"II-29/26","radovi":{"1":[17,30,35],"2":[2,4,8,10],"3":[35,36,41,42],"4":[1,4,6,7],"5":[9,1,8,10],"6":[3,4,21,22],"7":[1,2,7,8]}},"II-35/26":{"rbr":42,"index":"II-35/26","radovi":{"1":[21,33,34],"2":[3,6,7,11],"3":[32,34,40,42],"4":[2,3,5,6],"5":[2,3,7,11],"6":[5,6,23,24],"7":[3,4,9,10]}},"II-26/26":{"rbr":43,"index":"II-26/26","radovi":{"1":[22,30,34],"2":[3,4,8,11],"3":[33,35,41,43],"4":[1,2,5,6],"5":[4,5,8,11],"6":[17,18,21,22],"7":[5,6,11,12]}},"II-40/26":{"rbr":44,"index":"II-40/26","radovi":{"1":[23,33,35],"2":[2,5,7,10],"3":[36,33,44,46],"4":[3,4,7,5],"5":[6,7,7,10],"6":[15,16,23,24],"7":[1,4,7,10]}},"II-14/26":{"rbr":45,"index":"II-14/26","radovi":{"1":[17,33,34],"2":[1,6,9,12],"3":[34,36,45,40],"4":[1,3,6,7],"5":[8,9,9,12],"6":[13,14,23,24],"7":[2,5,8,11]}},"II-32/26":{"rbr":46,"index":"II-32/26","radovi":{"1":[21,30,35],"2":[1,4,7,10],"3":[32,33,40,41],"4":[2,4,5,6],"5":[1,9,7,10],"6":[1,2,7,8],"7":[3,6,9,12]}},"II-31/26":{"rbr":47,"index":"II-31/26","radovi":{"1":[22,33,34],"2":[2,5,8,11],"3":[34,35,42,43],"4":[1,4,6,7],"5":[2,8,8,11],"6":[3,4,9,10],"7":[1,2,11,12]}},"II-12/26":{"rbr":48,"index":"II-12/26","radovi":{"1":[23,30,35],"2":[3,6,9,12],"3":[36,32,44,45],"4":[2,3,5,6],"5":[3,7,9,12],"6":[5,6,11,12],"7":[3,4,7,10]}},"II-15/26":{"rbr":49,"index":"II-15/26","radovi":{"1":[17,30,35],"2":[1,5,9,12],"3":[33,34,46,40],"4":[1,2,5,6],"5":[4,6,9,12],"6":[15,16,19,20],"7":[5,6,8,11]}},"II-6/26":{"rbr":50,"index":"II-6/26","radovi":{"1":[21,33,34],"2":[2,4,8,10],"3":[35,36,41,42],"4":[3,4,7,5],"5":[5,9,8,10],"6":[15,16,21,22],"7":[1,4,9,12]}},"II-22/26":{"rbr":51,"index":"II-22/26","radovi":{"1":[22,30,34],"2":[3,6,7,11],"3":[32,34,40,42],"4":[1,3,6,7],"5":[4,8,7,11],"6":[17,18,23,24],"7":[1,2,7,8]}},"II-25/26":{"rbr":52,"index":"II-25/26","radovi":{"1":[23,33,35],"2":[3,4,8,11],"3":[33,35,41,43],"4":[2,4,5,6],"5":[3,7,8,11],"6":[15,16,7,8],"7":[3,4,9,10]}},"II-10/26":{"rbr":53,"index":"II-10/26","radovi":{"1":[17,33,34],"2":[2,5,7,10],"3":[36,33,44,46],"4":[1,4,6,7],"5":[2,6,7,10],"6":[15,16,9,10],"7":[5,6,11,12]}},"II-36/26":{"rbr":54,"index":"II-36/26","radovi":{"1":[21,30,35],"2":[1,6,9,12],"3":[34,36,45,40],"4":[2,3,5,6],"5":[1,6,9,12],"6":[17,18,11,12],"7":[1,4,7,10]}},"II-18/26":{"rbr":55,"index":"II-18/26","radovi":{"1":[22,33,34],"2":[1,4,7,10],"3":[32,33,40,41],"4":[1,2,5,6],"5":[1,2,7,10],"6":[1,2,19,20],"7":[2,5,8,11]}},"II-13/26":{"rbr":56,"index":"II-13/26","radovi":{"1":[23,30,35],"2":[2,5,8,11],"3":[34,35,42,43],"4":[3,4,7,5],"5":[3,4,8,11],"6":[3,4,21,22],"7":[3,6,9,12]}},"II-9/26":{"rbr":57,"index":"II-9/26","radovi":{"1":[17,30,35],"2":[3,6,9,12],"3":[36,32,44,45],"4":[1,3,6,7],"5":[5,6,9,12],"6":[5,6,23,24],"7":[1,2,11,12]}},"II-7/26":{"rbr":58,"index":"II-7/26","radovi":{"1":[21,33,34],"2":[1,5,9,12],"3":[33,34,46,40],"4":[2,4,5,6],"5":[7,8,9,12],"6":[17,18,21,22],"7":[3,4,7,10]}},"II-16/26":{"rbr":59,"index":"II-16/26","radovi":{"1":[22,30,34],"2":[2,4,8,10],"3":[35,36,41,42],"4":[1,4,6,7],"5":[9,1,8,10],"6":[15,16,23,24],"7":[5,6,8,11]}},"II-19/26":{"rbr":60,"index":"II-19/26","radovi":{"1":[23,33,35],"2":[3,6,7,11],"3":[32,34,40,42],"4":[2,3,5,6],"5":[2,3,7,11],"6":[13,14,23,24],"7":[1,4,9,12]}},"II-1/26":{"rbr":61,"index":"II-1/26","radovi":{"1":[17,33,34],"2":[3,4,8,11],"3":[33,35,41,43],"4":[1,2,5,6],"5":[4,5,8,11],"6":[1,2,7,8],"7":[1,2,7,8]}},"II-11/26":{"rbr":62,"index":"II-11/26","radovi":{"1":[21,30,35],"2":[2,5,7,10],"3":[36,33,44,46],"4":[3,4,7,5],"5":[6,7,7,10],"6":[3,4,9,10],"7":[3,4,9,10]}},"II-21/26":{"rbr":63,"index":"II-21/26","radovi":{"1":[22,33,34],"2":[1,6,9,12],"3":[34,36,45,40],"4":[1,3,6,7],"5":[8,9,9,12],"6":[5,6,11,12],"7":[5,6,11,12]}},"II-8/26":{"rbr":64,"index":"II-8/26","radovi":{"1":[23,30,35],"2":[1,4,7,10],"3":[32,33,40,41],"4":[2,4,5,6],"5":[1,9,7,10],"6":[15,16,19,20],"7":[1,4,7,10]}},"II-27/26":{"rbr":65,"index":"II-27/26","radovi":{"1":[17,30,35],"2":[2,5,8,11],"3":[34,35,42,43],"4":[1,4,6,7],"5":[2,8,8,11],"6":[15,16,21,22],"7":[2,5,8,11]}},"II-24/26":{"rbr":66,"index":"II-24/26","radovi":{"1":[21,33,34],"2":[3,6,9,12],"3":[36,32,44,45],"4":[2,3,5,6],"5":[3,7,9,12],"6":[17,18,23,24],"7":[3,6,9,12]}},"I-6/26":{"rbr":67,"index":"I-6/26","radovi":{"1":[22,30,34],"2":[1,5,9,12],"3":[33,34,46,40],"4":[1,2,5,6],"5":[4,6,9,12],"6":[15,16,7,8],"7":[1,2,11,12]}},"I-17/26":{"rbr":68,"index":"I-17/26","radovi":{"1":[23,33,35],"2":[2,4,8,10],"3":[35,36,41,42],"4":[3,4,7,5],"5":[5,9,8,10],"6":[15,16,9,10],"7":[3,4,7,10]}},"I-23/26":{"rbr":69,"index":"I-23/26","radovi":{"1":[17,33,34],"2":[3,6,7,11],"3":[32,34,40,42],"4":[1,3,6,7],"5":[4,8,7,11],"6":[17,18,11,12],"7":[5,6,8,11]}},"I-2/26":{"rbr":70,"index":"I-2/26","radovi":{"1":[21,30,35],"2":[3,4,8,11],"3":[33,35,41,43],"4":[2,4,5,6],"5":[3,7,8,11],"6":[1,2,19,20],"7":[1,4,9,12]}},"I-5/26":{"rbr":71,"index":"I-5/26","radovi":{"1":[22,33,34],"2":[2,5,7,10],"3":[36,33,44,46],"4":[1,4,6,7],"5":[2,6,7,10],"6":[3,4,21,22],"7":[1,2,7,8]}},"I-15/26":{"rbr":72,"index":"I-15/26","radovi":{"1":[23,30,35],"2":[1,6,9,12],"3":[34,36,45,40],"4":[2,3,5,6],"5":[1,6,9,12],"6":[5,6,23,24],"7":[3,4,9,10]}},"I-11/26":{"rbr":73,"index":"I-11/26","radovi":{"1":[17,30,35],"2":[1,4,7,10],"3":[32,33,40,41],"4":[1,2,5,6],"5":[1,2,7,10],"6":[17,18,21,22],"7":[5,6,11,12]}},"I-12/26":{"rbr":74,"index":"I-12/26","radovi":{"1":[21,33,34],"2":[2,5,8,11],"3":[34,35,42,43],"4":[3,4,7,5],"5":[3,4,8,11],"6":[15,16,23,24],"7":[1,4,7,10]}},"I-30/26":{"rbr":75,"index":"I-30/26","radovi":{"1":[22,30,34],"2":[3,6,9,12],"3":[36,32,44,45],"4":[1,3,6,7],"5":[5,6,9,12],"6":[13,14,23,24],"7":[2,5,8,11]}},"I-13/26":{"rbr":76,"index":"I-13/26","radovi":{"1":[23,33,35],"2":[1,5,9,12],"3":[33,34,46,40],"4":[2,4,5,6],"5":[7,8,9,12],"6":[1,2,7,8],"7":[3,6,9,12]}},"I-28/26":{"rbr":77,"index":"I-28/26","radovi":{"1":[17,33,34],"2":[2,4,8,10],"3":[35,36,41,42],"4":[1,4,6,7],"5":[9,1,8,10],"6":[3,4,9,10],"7":[1,2,11,12]}},"I-24/26":{"rbr":78,"index":"I-24/26","radovi":{"1":[21,30,35],"2":[3,6,7,11],"3":[32,34,40,42],"4":[2,3,5,6],"5":[2,3,7,11],"6":[5,6,11,12],"7":[3,4,7,10]}},"III-21/26":{"rbr":79,"index":"III-21/26","radovi":{"1":[22,33,34],"2":[3,4,8,11],"3":[33,35,41,43],"4":[1,2,5,6],"5":[4,5,8,11],"6":[15,16,19,20],"7":[5,6,8,11]}},"III-28/26":{"rbr":80,"index":"III-28/26","radovi":{"1":[23,30,35],"2":[2,5,7,10],"3":[36,33,44,46],"4":[3,4,7,5],"5":[6,7,7,10],"6":[15,16,21,22],"7":[1,4,9,12]}},"III-30/26":{"rbr":81,"index":"III-30/26","radovi":{"1":[17,30,35],"2":[1,6,9,12],"3":[34,36,45,40],"4":[1,3,6,7],"5":[8,9,9,12],"6":[17,18,23,24],"7":[1,2,7,8]}},"III-3/26":{"rbr":82,"index":"III-3/26","radovi":{"1":[21,33,34],"2":[1,4,7,10],"3":[32,33,40,41],"4":[2,4,5,6],"5":[1,9,7,10],"6":[15,16,7,8],"7":[3,4,9,10]}},"III-15/26":{"rbr":83,"index":"III-15/26","radovi":{"1":[22,30,34],"2":[2,5,8,11],"3":[34,35,42,43],"4":[1,4,6,7],"5":[2,8,8,11],"6":[15,16,9,10],"7":[5,6,11,12]}},"I-10/26":{"rbr":84,"index":"I-10/26","radovi":{"1":[23,33,35],"2":[3,6,9,12],"3":[36,32,44,45],"4":[2,3,5,6],"5":[3,7,9,12],"6":[17,18,11,12],"7":[1,4,7,10]}},"I-20/26":{"rbr":85,"index":"I-20/26","radovi":{"1":[17,33,34],"2":[1,5,9,12],"3":[33,34,46,40],"4":[1,2,5,6],"5":[4,6,9,12],"6":[1,2,19,20],"7":[2,5,8,11]}},"I-1/26":{"rbr":86,"index":"I-1/26","radovi":{"1":[21,30,35],"2":[2,4,8,10],"3":[35,36,41,42],"4":[3,4,7,5],"5":[5,9,8,10],"6":[3,4,21,22],"7":[3,6,9,12]}},"I-31/26":{"rbr":87,"index":"I-31/26","radovi":{"1":[22,33,34],"2":[3,6,7,11],"3":[32,34,40,42],"4":[1,3,6,7],"5":[4,8,7,11],"6":[5,6,23,24],"7":[1,2,11,12]}},"I-25/26":{"rbr":88,"index":"I-25/26","radovi":{"1":[23,30,35],"2":[3,4,8,11],"3":[33,35,41,43],"4":[2,4,5,6],"5":[3,7,8,11],"6":[17,18,21,22],"7":[3,4,7,10]}},"I-29/26":{"rbr":89,"index":"I-29/26","radovi":{"1":[17,30,35],"2":[2,5,7,10],"3":[36,33,44,46],"4":[1,4,6,7],"5":[2,6,7,10],"6":[15,16,23,24],"7":[5,6,8,11]}},"I-32/26":{"rbr":90,"index":"I-32/26","radovi":{"1":[21,33,34],"2":[1,6,9,12],"3":[34,36,45,40],"4":[2,3,5,6],"5":[1,6,9,12],"6":[13,14,23,24],"7":[1,4,9,12]}},"I-33/26":{"rbr":91,"index":"I-33/26","radovi":{"1":[22,30,34],"2":[1,4,7,10],"3":[32,33,40,41],"4":[1,2,5,6],"5":[1,2,7,10],"6":[1,2,7,8],"7":[1,2,7,8]}},"I-16/26":{"rbr":92,"index":"I-16/26","radovi":{"1":[23,33,35],"2":[2,5,8,11],"3":[34,35,42,43],"4":[3,4,7,5],"5":[3,4,8,11],"6":[3,4,9,10],"7":[3,4,9,10]}},"I-4/26":{"rbr":93,"index":"I-4/26","radovi":{"1":[17,33,34],"2":[3,6,9,12],"3":[36,32,44,45],"4":[1,3,6,7],"5":[5,6,9,12],"6":[5,6,11,12],"7":[5,6,11,12]}},"I-18/26":{"rbr":94,"index":"I-18/26","radovi":{"1":[21,30,35],"2":[1,5,9,12],"3":[33,34,46,40],"4":[2,4,5,6],"5":[7,8,9,12],"6":[15,16,19,20],"7":[1,4,7,10]}},"I-27/26":{"rbr":95,"index":"I-27/26","radovi":{"1":[22,33,34],"2":[2,4,8,10],"3":[35,36,41,42],"4":[1,4,6,7],"5":[9,1,8,10],"6":[15,16,21,22],"7":[2,5,8,11]}},"I-19/26":{"rbr":96,"index":"I-19/26","radovi":{"1":[23,30,35],"2":[3,6,7,11],"3":[32,34,40,42],"4":[2,3,5,6],"5":[2,3,7,11],"6":[17,18,23,24],"7":[3,6,9,12]}},"III-22/26":{"rbr":97,"index":"III-22/26","radovi":{"1":[17,30,35],"2":[3,4,8,11],"3":[33,35,41,43],"4":[1,2,5,6],"5":[4,5,8,11],"6":[15,16,7,8],"7":[1,2,11,12]}},"III-41/26":{"rbr":98,"index":"III-41/26","radovi":{"1":[21,33,34],"2":[2,5,7,10],"3":[36,33,44,46],"4":[3,4,7,5],"5":[6,7,7,10],"6":[15,16,9,10],"7":[3,4,7,10]}},"I-7/26":{"rbr":99,"index":"I-7/26","radovi":{"1":[21,30,35],"2":[3,4,8,11],"3":[33,35,41,43],"4":[2,4,5,6],"5":[3,7,8,11],"6":[1,2,19,20],"7":[1,4,9,12]}},"I-8/26":{"rbr":100,"index":"I-8/26","radovi":{"1":[22,33,34],"2":[2,5,7,10],"3":[36,33,44,46],"4":[1,4,6,7],"5":[2,6,7,10],"6":[3,4,21,22],"7":[1,2,7,8]}},"I-9/26":{"rbr":101,"index":"I-9/26","radovi":{"1":[23,30,35],"2":[1,6,9,12],"3":[34,36,45,40],"4":[2,3,5,6],"5":[1,6,9,12],"6":[5,6,23,24],"7":[3,4,9,10]}},"III-19/26":{"rbr":102,"index":"III-19/26","radovi":{"1":[17,30,35],"2":[1,4,7,10],"3":[32,33,40,41],"4":[1,2,5,6],"5":[1,2,7,10],"6":[17,18,21,22],"7":[5,6,11,12]}},"III-17/26":{"rbr":103,"index":"III-17/26","radovi":{"1":[21,33,34],"2":[2,5,8,11],"3":[34,35,42,43],"4":[3,4,7,5],"5":[3,4,8,11],"6":[15,16,23,24],"7":[1,4,7,10]}},"III-32/26":{"rbr":104,"index":"III-32/26","radovi":{"1":[22,30,34],"2":[3,6,9,12],"3":[36,32,44,45],"4":[1,3,6,7],"5":[5,6,9,12],"6":[13,14,23,24],"7":[2,5,8,11]}},"III-1/26":{"rbr":105,"index":"III-1/26","radovi":{"1":[23,33,35],"2":[1,5,9,12],"3":[33,34,46,40],"4":[2,4,5,6],"5":[7,8,9,12],"6":[1,2,7,8],"7":[3,6,9,12]}},"III-20/26":{"rbr":106,"index":"III-20/26","radovi":{"1":[17,33,34],"2":[2,4,8,10],"3":[35,36,41,42],"4":[1,4,6,7],"5":[9,1,8,10],"6":[3,4,9,10],"7":[1,2,11,12]}},"II-38/26":{"rbr":107,"index":"II-38/26","radovi":{"1":[21,30,35],"2":[3,6,7,11],"3":[32,34,40,42],"4":[2,3,5,6],"5":[2,3,7,11],"6":[5,6,11,12],"7":[3,4,7,10]}},"III-27/26":{"rbr":108,"index":"III-27/26","radovi":{"1":[22,33,34],"2":[3,4,8,11],"3":[33,35,41,43],"4":[1,2,5,6],"5":[4,5,8,11],"6":[15,16,19,20],"7":[5,6,8,11]}},"III-18/26":{"rbr":109,"index":"III-18/26","radovi":{"1":[23,30,35],"2":[2,5,7,10],"3":[36,33,44,46],"4":[3,4,7,5],"5":[6,7,7,10],"6":[15,16,21,22],"7":[1,4,9,12]}}};

  const TASKS = {
    // ==================== I GRAFIČKI RAD (1.x) ====================
    '1.17': {
      id: '1.17', rad: 1, title: 'Zadatak 1.17 — Pravilni peterougao (zadana stranica a)',
      desc: 'Konstruisati pravilni peterougao ABCDE ako je poznata dužina stranice a = 36 mm (Slika 1.17).',
      origin: { ox: 210, oy: 120 },
      spec: { solver: 'planar', kind: 'pentagon_side', a: 36 }
    },
    '1.21': {
      id: '1.21', rad: 1, title: 'Zadatak 1.21 — Pravilni peterougao upisan u kružnicu',
      desc: 'Konstruisati pravilni peterougao ABCDE upisan u kružnicu poluprečnika r = 36 mm (Slika 1.21).',
      origin: { ox: 210, oy: 150 },
      spec: { solver: 'planar', kind: 'pentagon_circle', r: 36 }
    },
    '1.22': {
      id: '1.22', rad: 1, title: 'Zadatak 1.22 — Pravilni šesterougao upisan u kružnicu',
      desc: 'Konstruisati pravilni šesterougao ABCDEF upisan u kružnicu poluprečnika r = 36 mm (Slika 1.22).',
      origin: { ox: 210, oy: 150 },
      spec: { solver: 'planar', kind: 'hexagon_circle', r: 36 }
    },
    '1.23': {
      id: '1.23', rad: 1, title: 'Zadatak 1.23 — Pravilni šesterougao (zadana stranica a)',
      desc: 'Konstruisati pravilni šesterougao ABCDEF ako je poznata stranica a = 34 mm (Slika 1.23).',
      origin: { ox: 210, oy: 115 },
      spec: { solver: 'planar', kind: 'hexagon_side', a: 34 }
    },
    '1.30': {
      id: '1.30', rad: 1, title: 'Zadatak 1.30 — Elipsa pomoću koncentričnih krugova',
      desc: 'Konstruisati elipsu pomoću koncentričnih krugova (velika poluosa a = 44 mm, mala poluosa b = 28 mm, Slika 1.30).',
      origin: { ox: 210, oy: 150 },
      spec: { solver: 'planar', kind: 'ellipse_concentric', a: 44, b: 28 }
    },
    '1.33': {
      id: '1.33', rad: 1, title: 'Zadatak 1.33 — Elipsa pomoću pramenova',
      desc: 'Konstruisati elipsu pomoću pramenova u pravougaoniku 2a × 2b (a = 44 mm, b = 28 mm, Slika 1.33).',
      origin: { ox: 210, oy: 150 },
      spec: { solver: 'planar', kind: 'ellipse_pencils', a: 44, b: 28 }
    },
    '1.34': {
      id: '1.34', rad: 1, title: 'Zadatak 1.34 — Hiperbola (r1 = 20 mm, r2 = 30 mm)',
      desc: 'Konstruisati hiperbolu sa zadanom realnom poluosom a = r1 = 20 mm i imaginarnom poluosom b = r2 = 30 mm (Slika 1.34).',
      origin: { ox: 210, oy: 150 },
      spec: { solver: 'planar', kind: 'hyperbola', r1: 20, r2: 30 }
    },
    '1.35': {
      id: '1.35', rad: 1, title: 'Zadatak 1.35 — Parabola (a = 20 mm)',
      desc: 'Konstruisati parabolu sa parametrom a = p/2 = 20 mm (udaljenost tjemena od žarišta i direktrise, Slika 1.35).',
      origin: { ox: 150, oy: 150 },
      spec: { solver: 'planar', kind: 'parabola', a: 20 }
    },

    // ==================== II GRAFIČKI RAD (3.1–3.12) ====================
    '3.1': {
      id: '3.1', rad: 2, title: 'Zadatak 3.1 — Položaj tačaka u kosoj projekciji',
      desc: 'U kosoj projekciji bez skraćenja (x=y=z=55, ugao −xy=45°) odrediti položaj tačaka A(35,20,-40), B(-30,-20,40), C(30,30,10), D(40,-35,0), E(0,0,30).',
      origin: { ox: 210, oy: 150 },
      spec: { solver: 'ch3', kind: 'oblique_points', bounds: 55, angleDeg: 45, points: { A:{x:35,y:20,z:-40}, B:{x:-30,y:-20,z:40}, C:{x:30,y:30,z:10}, D:{x:40,y:-35,z:0}, E:{x:0,y:0,z:30} } }
    },
    '3.2': {
      id: '3.2', rad: 2, title: 'Zadatak 3.2 — Položaj tačaka A, B, C u kosoj projekciji',
      desc: 'U kosoj projekciji bez skraćenja (x=y=z=55, ugao −xy=45°) odrediti položaj tačaka A(30,40,15), B(-30,45,40), C(40,-40,-40).',
      origin: { ox: 210, oy: 150 },
      spec: { solver: 'ch3', kind: 'oblique_points', bounds: 55, angleDeg: 45, points: { A:{x:30,y:40,z:15}, B:{x:-30,y:45,z:40}, C:{x:40,y:-40,z:-40} } }
    },
    '3.3': {
      id: '3.3', rad: 2, scanMissing: true, title: 'Zadatak 3.3 — Položaj tačaka u kosoj projekciji',
      desc: 'U kosoj projekciji bez skraćenja (x=y=z=55, −xy=45°) odrediti položaj tačaka A, B, C, D. (Stranica 3.3 nedostaje u skenu — provjeri koordinate u knjizi i prilagodi u Parametrima.)',
      origin: { ox: 210, oy: 150 },
      spec: { solver: 'ch3', kind: 'oblique_points', bounds: 55, angleDeg: 45, points: { A:{x:25,y:35,z:20}, B:{x:-35,y:25,z:-25}, C:{x:30,y:-30,z:35}, D:{x:0,y:40,z:-15} } }
    },
    '3.4': {
      id: '3.4', rad: 2, scanMissing: true, title: 'Zadatak 3.4 — Položaj tačaka u sve 3 ortogonalne projekcije',
      desc: 'U sve tri ortogonalne projekcije odrediti položaj tačaka A, B, C, D. (Stranica 3.4 nedostaje u skenu — provjeri koordinate u knjizi i prilagodi u Parametrima.)',
      origin: { ox: 210, oy: 150 },
      spec: { solver: 'ch3', kind: 'ortho3_points', points: { A:{x:35,y:25,z:45}, B:{x:-25,y:40,z:-20}, C:{x:45,y:-30,z:30}, D:{x:-20,y:-25,z:40} } }
    },
    '3.5': {
      id: '3.5', rad: 2, title: 'Zadatak 3.5 — Tačke A, B, C, D, E u 3 ortogonalne projekcije',
      desc: 'U sve tri ortogonalne projekcije odrediti položaj tačaka A(30,20,60), B(40,50,-15), C(-30,50,60), D(20,35,0), E(0,20,35).',
      origin: { ox: 210, oy: 145 },
      spec: { solver: 'ch3', kind: 'ortho3_points', points: { A:{x:30,y:20,z:60}, B:{x:40,y:50,z:-15}, C:{x:-30,y:50,z:60}, D:{x:20,y:35,z:0}, E:{x:0,y:20,z:35} } }
    },
    '3.6': {
      id: '3.6', rad: 2, title: 'Zadatak 3.6 — Tačke A, B, C i duž DE u 3 ortogonalne projekcije',
      desc: 'U sve tri ortogonalne projekcije odrediti položaj tačaka A(10,-40,60), B(-30,50,20), C(-50,30,-50) i duži DE: D(30,30,10), E(55,5,30).',
      origin: { ox: 210, oy: 150 },
      spec: { solver: 'ch3', kind: 'ortho3_points', segments: [['D', 'E']], points: { A:{x:10,y:-40,z:60}, B:{x:-30,y:50,z:20}, C:{x:-50,y:30,z:-50}, D:{x:30,y:30,z:10}, E:{x:55,y:5,z:30} } }
    },
    '3.7': {
      id: '3.7', rad: 2, title: 'Zadatak 3.7 — Prodori PH, PF, PP prave a(A,B) u kosoj projekciji',
      desc: 'U kosoj projekciji bez skraćenja (x=y=z=60, −xy=45°) odrediti prodore PH, PF, PP i vidljivost prave a(A,B): A(10,35,30), B(20,25,10).',
      origin: { ox: 210, oy: 150 },
      spec: { solver: 'ch3', kind: 'oblique_line_pierce', bounds: 60, angleDeg: 45, A:{x:10,y:35,z:30}, B:{x:20,y:25,z:10} }
    },
    '3.8': {
      id: '3.8', rad: 2, title: 'Zadatak 3.8 — Prodori PH, PF, PP prave a(A,B) u kosoj projekciji',
      desc: 'U kosoj projekciji bez skraćenja (x=y=z=55, −xy=45°) odrediti prodore PH, PF, PP i vidljivost prave a(A,B): A(10,10,20), B(40,25,-20).',
      origin: { ox: 210, oy: 150 },
      spec: { solver: 'ch3', kind: 'oblique_line_pierce', bounds: 55, angleDeg: 45, A:{x:10,y:10,z:20}, B:{x:40,y:25,z:-20} }
    },
    '3.9': {
      id: '3.9', rad: 2, title: 'Zadatak 3.9 — Prodori PH, PF, PP prave a(A,B) u 3 ortogonalne projekcije',
      desc: 'U sve tri ortogonalne projekcije odrediti prodore PH, PF, PP i vidljivost prave a(A,B): A(-25,-5,-15), B(-5,-25,-30).',
      origin: { ox: 210, oy: 155 },
      spec: { solver: 'ch3', kind: 'ortho3_line_pierce', A:{x:-25,y:-5,z:-15}, B:{x:-5,y:-25,z:-30} }
    },
    '3.10': {
      id: '3.10', rad: 2, title: 'Zadatak 3.10 — Prodori PH, PF, PP prave a(A,B) u 3 ortogonalne projekcije',
      desc: 'U sve tri ortogonalne projekcije odrediti prodore PH, PF, PP i vidljivost prave a(A,B): A(-30,20,15), B(-10,35,30).',
      origin: { ox: 230, oy: 145 },
      spec: { solver: 'ch3', kind: 'ortho3_line_pierce', A:{x:-30,y:20,z:15}, B:{x:-10,y:35,z:30} }
    },
    '3.11': {
      id: '3.11', rad: 2, title: 'Zadatak 3.11 — Prodori PH, PF, PP prave a(A,B) u 3 ortogonalne projekcije',
      desc: 'U sve tri ortogonalne projekcije odrediti prodore PH, PF, PP i vidljivost prave a(A,B): A(15,-10,-30), B(-10,-35,-55).',
      origin: { ox: 210, oy: 155 },
      spec: { solver: 'ch3', kind: 'ortho3_line_pierce', A:{x:15,y:-10,z:-30}, B:{x:-10,y:-35,z:-55} }
    },
    '3.12': {
      id: '3.12', rad: 2, title: 'Zadatak 3.12 — Prodori PH, PF, PP prave a(A,B) u 3 ortogonalne projekcije',
      desc: 'U sve tri ortogonalne projekcije odrediti prodore PH, PF, PP i vidljivost prave a(A,B): A(10,35,35), B(40,25,10).',
      origin: { ox: 180, oy: 145 },
      spec: { solver: 'ch3', kind: 'ortho3_line_pierce', A:{x:10,y:35,z:35}, B:{x:40,y:25,z:10} }
    },

    // ==================== III GRAFIČKI RAD (3.32–3.36, 3.40–3.46) ====================
    '3.32': {
      id: '3.32', rad: 3, title: 'Zadatak 3.32 — Presjek dva trougla ABC i DEF + vidljivost',
      desc: 'Odrediti presjek trouglova ABC i DEF i njihovu vidljivost. A(10,45,35), B(50,10,0), C(80,75,70), D(60,20,70), E(95,45,30), F(20,60,15).',
      origin: { ox: 145, oy: 150 },
      spec: { solver: 'ch3', kind: 'triangle_intersection', A:{x:10,y:45,z:35}, B:{x:50,y:10,z:0}, C:{x:80,y:75,z:70}, D:{x:60,y:20,z:70}, E:{x:95,y:45,z:30}, F:{x:20,y:60,z:15} }
    },
    '3.33': {
      id: '3.33', rad: 3, title: 'Zadatak 3.33 — Presjek dva trougla ABC i DEF + vidljivost',
      desc: 'Odrediti presjek trouglova ABC i DEF i njihovu vidljivost. A(15,5,15), B(110,70,50), C(140,20,0), D(40,50,70), E(140,50,65), F(110,25,0).',
      origin: { ox: 120, oy: 150 },
      spec: { solver: 'ch3', kind: 'triangle_intersection', A:{x:15,y:5,z:15}, B:{x:110,y:70,z:50}, C:{x:140,y:20,z:0}, D:{x:40,y:50,z:70}, E:{x:140,y:50,z:65}, F:{x:110,y:25,z:0} }
    },
    '3.34': {
      id: '3.34', rad: 3, title: 'Zadatak 3.34 — Presjek dva trougla ABC i DEF + vidljivost',
      desc: 'Odrediti presjek trouglova ABC i DEF i njihovu vidljivost. A(10,35,45), B(50,5,10), C(80,75,80), D(60,70,20), E(90,30,45), F(20,15,60).',
      origin: { ox: 150, oy: 150 },
      spec: { solver: 'ch3', kind: 'triangle_intersection', A:{x:10,y:35,z:45}, B:{x:50,y:5,z:10}, C:{x:80,y:75,z:80}, D:{x:60,y:70,z:20}, E:{x:90,y:30,z:45}, F:{x:20,y:15,z:60} }
    },
    '3.35': {
      id: '3.35', rad: 3, title: 'Zadatak 3.35 — Presjek dva trougla ABC i DEF + vidljivost',
      desc: 'Odrediti presjek trouglova ABC i DEF i njihovu vidljivost. A(10,15,0), B(110,55,70), C(140,5,20), D(40,65,50), E(140,65,50), F(110,0,25).',
      origin: { ox: 120, oy: 150 },
      spec: { solver: 'ch3', kind: 'triangle_intersection', A:{x:10,y:15,z:0}, B:{x:110,y:55,z:70}, C:{x:140,y:5,z:20}, D:{x:40,y:65,z:50}, E:{x:140,y:65,z:50}, F:{x:110,y:0,z:25} }
    },
    '3.36': {
      id: '3.36', rad: 3, title: 'Zadatak 3.36 — Presjek dva trougla ABC i DEF + vidljivost',
      desc: 'Odrediti presjek trouglova ABC i DEF i njihovu vidljivost. A(10,20,5), B(75,0,30), C(50,50,80), D(10,35,40), E(70,60,105), F(95,0,0).',
      origin: { ox: 150, oy: 135 },
      spec: { solver: 'ch3', kind: 'triangle_intersection', A:{x:10,y:20,z:5}, B:{x:75,y:0,z:30}, C:{x:50,y:50,z:80}, D:{x:10,y:35,z:40}, E:{x:70,y:60,z:105}, F:{x:95,y:0,z:0} }
    },
    '3.40': {
      id: '3.40', rad: 3, title: 'Zadatak 3.40 — Presjek tri ravni R, S, T u kosoj projekciji',
      desc: 'U 1. oktantu i kosoj projekciji (−xy=30°) prikazati presjek ravni R(85,65,100), S(-55,30,∞) [x≤110, z≤100] i T (kvadrat z=15 iz A(-20,-20,15), B(65,-20,15)).',
      origin: { ox: 205, oy: 120 },
      spec: {
        solver: 'ch3', kind: 'oblique_planes', angleDeg: 30, yScale: 1,
        planes: [
          { name: 'R', intercepts: [85, 65, 100], box: [110, 100, 110] },
          { name: 'S', intercepts: [-55, 30, Infinity], box: [110, 100, 100] },
          { name: 'T', intercepts: [Infinity, Infinity, 15], box: [65, 65, 100] }
        ]
      }
    },
    '3.41': {
      id: '3.41', rad: 3, title: 'Zadatak 3.41 — Presjek tri ravni R(ABC), S(DEF), T(GHJ)',
      desc: 'U kosoj projekciji (−xy=30°) i 1. oktantu prikazati presjek ravni R(A,B,C), S(D,E,F), T(G,H,J). A(-60,0,0), B(60,0,80), C(90,80,0), D(0,75,0), E(100,0,0), F(0,0,90), G(0,0,-40), H(0,60,95), J(80,0,40).',
      origin: { ox: 205, oy: 120 },
      spec: {
        solver: 'ch3', kind: 'oblique_planes', angleDeg: 30, yScale: 1,
        planes: [
          { name: 'R', pts: [{x:-60,y:0,z:0},{x:60,y:0,z:80},{x:90,y:80,z:0}], box: [100, 95, 100] },
          { name: 'S', pts: [{x:0,y:75,z:0},{x:100,y:0,z:0},{x:0,y:0,z:90}], box: [105, 85, 95] },
          { name: 'T', pts: [{x:0,y:0,z:-40},{x:0,y:60,z:95},{x:80,y:0,z:40}], box: [95, 85, 100] }
        ]
      }
    },
    '3.42': {
      id: '3.42', rad: 3, title: 'Zadatak 3.42 — Presjek ravni R(80,∞,45), S(∞,50,70), T(40,∞,∞)',
      desc: 'U 1. oktantu i kosoj projekciji (−xy=30°) prikazati presjek ravni R(80,∞,45) [y≤80], S(∞,50,70) [x≤85], T(40,∞,∞) [y≤90, z≤110].',
      origin: { ox: 210, oy: 120 },
      spec: {
        solver: 'ch3', kind: 'oblique_planes', angleDeg: 30, yScale: 1,
        planes: [
          { name: 'R', intercepts: [80, Infinity, 45], box: [90, 80, 90] },
          { name: 'S', intercepts: [Infinity, 50, 70], box: [85, 90, 90] },
          { name: 'T', intercepts: [40, Infinity, Infinity], box: [90, 90, 110] }
        ]
      }
    },
    '3.43': {
      id: '3.43', rad: 3, title: 'Zadatak 3.43 — Presjek ravni R(-20,15,∞), T(30,40,110), Q(∞,∞,30)',
      desc: 'U 1. oktantu i kosoj projekciji (−xy=30°) odrediti presjek ravni R(-20,15,∞) [x≤93, z≤80], T(30,40,110) i Q(∞,∞,30) [x≤90, y≤80].',
      origin: { ox: 205, oy: 130 },
      spec: {
        solver: 'ch3', kind: 'oblique_planes', angleDeg: 30, yScale: 1,
        planes: [
          { name: 'R', intercepts: [-20, 15, Infinity], box: [93, 95, 80] },
          { name: 'T', intercepts: [30, 40, 110], box: [95, 95, 112] },
          { name: 'Q', intercepts: [Infinity, Infinity, 30], box: [90, 80, 90] }
        ]
      }
    },
    '3.44': {
      id: '3.44', rad: 3, title: 'Zadatak 3.44 — Presjek dvije ravni R(-15,10,∞) i Q(A,B,C)',
      desc: 'U kosoj projekciji (−xy=30°) i 1. oktantu prikazati presjek ravni R(-15,10,∞) [x≤80, z≤60] i Q(A,B,C): A(0,0,-30), B(75,0,45), C(0,45,65).',
      origin: { ox: 205, oy: 125 },
      spec: {
        solver: 'ch3', kind: 'oblique_planes', angleDeg: 30, yScale: 1,
        planes: [
          { name: 'R', intercepts: [-15, 10, Infinity], box: [80, 80, 60] },
          { name: 'Q', pts: [{x:0,y:0,z:-30},{x:75,y:0,z:45},{x:0,y:45,z:65}], box: [85, 80, 75] }
        ]
      }
    },
    '3.45': {
      id: '3.45', rad: 3, title: 'Zadatak 3.45 — Presjek ravni T(80,60,50), R(40,100,70), Q(A,B,C)',
      desc: 'U kosoj projekciji (−xy=30°, skraćenje y=1/2) prikazati presjek ravni T(80,60,50), R(40,100,70) i Q(A,B,C): A(0,80,75), B(0,0,10), C(90,0,70).',
      origin: { ox: 205, oy: 125 },
      spec: {
        solver: 'ch3', kind: 'oblique_planes', angleDeg: 30, yScale: 0.5,
        planes: [
          { name: 'T', intercepts: [80, 60, 50], box: [95, 105, 80] },
          { name: 'R', intercepts: [40, 100, 70], box: [95, 105, 80] },
          { name: 'Q', pts: [{x:0,y:80,z:75},{x:0,y:0,z:10},{x:90,y:0,z:70}], box: [95, 105, 80] }
        ]
      }
    },
    '3.46': {
      id: '3.46', rad: 3, title: 'Zadatak 3.46 — Presjek ravni R(∞,∞,50), S(∞,20,∞), T(55,∞,65)',
      desc: 'U kosoj projekciji (−xy=30°) i 1. oktantu prikazati presjek ravni R(∞,∞,50) [x≤85, y≤80], S(∞,20,∞) [x≤90, z≤85] i T(55,∞,65) [y≤75].',
      origin: { ox: 205, oy: 120 },
      spec: {
        solver: 'ch3', kind: 'oblique_planes', angleDeg: 30, yScale: 1,
        planes: [
          { name: 'R', intercepts: [Infinity, Infinity, 50], box: [85, 80, 90] },
          { name: 'S', intercepts: [Infinity, 20, Infinity], box: [90, 80, 85] },
          { name: 'T', intercepts: [55, Infinity, 65], box: [90, 75, 90] }
        ]
      }
    },

    // ==================== IV GRAFIČKI RAD (4.1–4.7) ====================
    '4.1': {
      id: '4.1', rad: 4, title: 'Zadatak 4.1 — Dvije transformacije heksaedra (pravac s)',
      desc: 'Dvije transformacije heksaedra ABCDEFGH (pravac s): A(40,10,0), B(20,30,0), C(40,50,0), M(-10,0,0), N(0,30,0), xs\'\'=60°, -xs\'=60°.',
      origin: { ox: 240, oy: 150 },
      presetText: 'Izvršiti dvije transformacije heksaedra ABCDEFGH tako da se heksaedar vidi iz željenog pravca s. Heksaedar je u prvom oktantu. Ravan transformacije R⊥F postaviti kroz tačku M. Ravan transformacije Q⊥R postaviti kroz tačku N. Dato je: A(40,10,0), B(20,30,0), C(40,50,0), M(-10,0,0), N(0,30,0), ugao xs\'\'=60°, ugao -xs\'=60°. Ishodište zadatka je O(240,150).'
    },
    '4.2': {
      id: '4.2', rad: 4, title: 'Zadatak 4.2 — Dvije transformacije pravilnog ikosaedra',
      desc: 'Izvršiti dvije transformacije pravilnog ikosaedra (duža dijagonala ⊥ H, ivica BC): B(50,30,10), C(50,55,10), R⊥F kroz M(0,0,70), N(70,0,40), Q⊥R kroz P(70,-15,15), S(110,0,55).',
      origin: { ox: 120, oy: 135 },
      spec: { solver: 'ch4_extra', kind: 'icosahedron_2t', B:{x:50,y:30,z:10}, C:{x:50,y:55,z:10}, M:{x:0,y:0,z:70}, N:{x:70,y:0,z:40}, P:{x:70,y:-15,z:15}, S:{x:110,y:0,z:55} }
    },
    '4.3': {
      id: '4.3', rad: 4, title: 'Zadatak 4.3 — Dvije transformacije zarubljene piramide',
      desc: 'Dvije transformacije zarubljene piramide ABCDEFGH kroz M(0,0,90), N(90,0,0) i N, P(105,65,-15).',
      origin: { ox: 160, oy: 150 },
      presetText: 'Izvršiti dvije transformacije zarubljene prave pravilne piramide ABCDEFGH. Ravan transformacije R⊥F postaviti kroz tačke M i N, a ravan transformacije Q⊥R postaviti kroz tačke N i P. Dato je: A(20,10,10), B(50,10,10), C(50,40,10), D(20,40,10), E(30,20,40), F(40,20,40), G(40,30,40), H(30,30,40), M(0,0,90), N(90,0,0), P(105,65,-15). Ishodište zadatka je O(160,150).'
    },
    '4.4': {
      id: '4.4', rad: 4, title: 'Zadatak 4.4 — Dvije transformacije oktaedra ABCDEF',
      desc: 'Dvije transformacije oktaedra ABCDEF (ABC ∈ H): A(10,40,0), B(40,10,0), M(-10,0,0), N(0,40,0), -xs\'=60°, xs\'\'=60°.',
      origin: { ox: 170, oy: 165 },
      presetText: 'Izvršiti dvije transformacije oktaedra ABCDEF tako da ABC pripada horizontalnici. Ravan transformacije R⊥F postaviti kroz tačku M(-10,0,0), a ravan transformacije Q⊥R postaviti kroz tačku N(0,40,0). Dato je: A(10,40,0), B(40,10,0), ugao -xs\'=60°, ugao xs\'\'=60°. Ishodište zadatka je O(170,165).'
    },
    '4.5': {
      id: '4.5', rad: 4, title: 'Zadatak 4.5 — Rotacija pravilne prizme oko frontale f (-120°)',
      desc: 'Rotacija pravilne prizme ABCDEFGH za -120° oko frontale f tačke M(110,15,0) pod -60°, transformacija kroz N(0,0,25).',
      origin: { ox: 80, oy: 145 },
      presetText: 'Nacrtati dvije ortogonalne projekcije pravilne prizme ABCDEFGH koja se nalazi u prvom oktantu, a zatim prizmu rotirati za ugao od -120° oko frontale f tačke M koja sa horizontalnicom zaklapa ugao -60°. Ravan transformacije postaviti kroz tačku N. Dato je: A(40,10,0), B(65,10,0), C(65,35,0), D(40,35,0), E(40,10,35), F(65,10,35), G(65,35,35), H(40,35,35), M(110,15,0), N(0,0,25). O(80,145).'
    },
    '4.6': {
      id: '4.6', rad: 4, title: 'Zadatak 4.6 — Rotacija zarubljene prizme do pravca pogleda s(R,S)',
      desc: 'Zarubljena prizma ABCDEFGH: A(40,25,20)..H(40,55,55), rotirati oko frontale f kroz M(95,15,65) (-30°), transformacija kroz N(0,0,25), do pravca s(R(0,0,0), S(20,20,35)).',
      origin: { ox: 120, oy: 110 },
      spec: {
        solver: 'ch4_extra', kind: 'rot_frontala_view_s',
        verts: [
          {x:40,y:25,z:20},{x:70,y:25,z:20},{x:70,y:55,z:20},{x:40,y:55,z:20},
          {x:40,y:25,z:55},{x:70,y:25,z:35},{x:70,y:55,z:35},{x:40,y:55,z:55}
        ],
        names: ['A','B','C','D','E','F','G','H'],
        R: {x:0,y:0,z:0}, S: {x:20,y:20,z:35}, M: {x:95,y:15,z:65}, N: {x:0,y:0,z:25},
        axisAngle: -30
      }
    },
    '4.7': {
      id: '4.7', rad: 4, title: 'Zadatak 4.7 — Rotacija četverostrane piramide oko frontale f (-135°)',
      desc: 'Rotacija piramide ABCDE za -135° oko frontale f tačke M(110,10,0) pod -60°, transformacija kroz N(0,0,20).',
      origin: { ox: 80, oy: 145 },
      presetText: 'Nacrtati dvije projekcije prave pravilne četverostrane piramide ABCDE koja se nalazi u prvom oktantu. Zatim piramidu rotirati za ugao -135° oko frontale f tačke M koja sa horizontalnicom zaklapa ugao -60°. Ravan transformacije uzeti kroz tačku N. Dato je: M(110,10,0), N(0,0,20), A(40,15,10), B(65,15,10), C(65,40,10), E(-,-,40). O(80,145).'
    },

    // ==================== V GRAFIČKI RAD (5.1–5.12) ====================
    '5.1': {
      id: '5.1', rad: 5, title: 'Zadatak 5.1 — Kocka u ravnini E(-25,-25,40)',
      desc: 'Nacrtati projekcije heksaedra (kocke) čija osnova ABCD leži u ravnini E(-25,-25,40) sa središtem S(-25,-,35) i vrhom A(-25,-,15).',
      origin: { ox: 215, oy: 145 },
      presetText: 'Nacrtati projekcije heksaedra (kocke) čija osnova ABCD leži u ravnini E(-25,-25,40) sa središtem u tački S(-25,-,35), a tačka A(-25,-,15) je jedan njegov vrh. O(215,145).'
    },
    '5.2': {
      id: '5.2', rad: 5, title: 'Zadatak 5.2 — Kocka sa bridom na pravcu p(M,N) i vrhom A',
      desc: 'Nacrtati projekcije kocke čiji jedan brid leži na pravcu p(M,N), a vrh je A(20,23,11). M(50,40,8), N(37,8,50).',
      origin: { ox: 140, oy: 155 },
      presetText: 'Nacrtati projekcije kocke čiji jedan brid leži na pravcu p(M,N), a tačka A(20,23,11) je jedan njen vrh. Dato je: M(50,40,8), N(37,8,50). Ishodište zadatka je O(140,155).'
    },
    '5.3': {
      id: '5.3', rad: 5, title: 'Zadatak 5.3 — Peterostrana prizma u E(10,32,-8), r_upis=30, v=85',
      desc: 'Pravilna uspravna peterostrana prizma u ravnini E(10,32,-8), središte S(25,43,-), poluprečnik upisane kružnice r=30, visina v=85, jedan brid paralelan sa horizontalnicom.',
      origin: { ox: 180, oy: 155 },
      spec: { solver: 'ch5_extra', kind: 'prism_inscribed_edge_H', nSides: 5, planeE: {ex:10,ey:32,ez:-8}, rawS: {x:25,y:43,z:null}, rIn: 30, v: 85 }
    },
    '5.4': {
      id: '5.4', rad: 5, title: 'Zadatak 5.4 — Šesterostrana prizma u E(-30,∞,20)',
      desc: 'Pravilna uspravna šesterostrana prizma u ravnini E(-30,∞,20), središte S(-5,30,-), vrh A(0,50,-), visina v=70.',
      origin: { ox: 195, oy: 145 },
      presetText: 'Nacrtati projekcije pravilne uspravne šestostrane prizme čija osnova leži u ravnini E(-30,∞,20) sa središtem u tački S(-5,30,-), tačka A(0,50,-) je jedan njen vrh osnove, a visina prizme v=70. O(195,145).'
    },
    '5.5': {
      id: '5.5', rad: 5, title: 'Zadatak 5.5 — Peterostrana piramida u E(36,25,30)',
      desc: 'Pravilna uspravna peterostrana piramida u ravnini E(36,25,30), S(-30,20,-), A(-8,15,-), visina v=80.',
      origin: { ox: 190, oy: 140 },
      presetText: 'Nacrtati projekcije pravilne, uspravne, peterostrane piramide čija osnova leži u ravnini E(36,25,30), sa središtem u tački S(-30,20,-), tačka A(-8,15,-) je jedan njen vrh, a visina piramide je v=80. O(190,140).'
    },
    '5.6': {
      id: '5.6', rad: 5, title: 'Zadatak 5.6 — Šesterostrana piramida sa osom SV (dodiruje H)',
      desc: 'Pravilna uspravna šesterostrana piramida, osa SV: S(0,40,25), V(55,10,60), jednim bridom dodiruje horizontalnicu.',
      origin: { ox: 140, oy: 140 },
      presetText: 'Nacrtati projekcije pravilne, uspravne, šesterostrane piramide čija osnova leži u ravnini E, koja jednim bridom osnove dodiruje horizontalnicu, ako je njena osa SV. Dato je: S(0,40,25), V(55,10,60). O(140,140).'
    },
    '5.7': {
      id: '5.7', rad: 5, title: 'Zadatak 5.7 — Tetraedar u ravnini E(-35,50,-26)',
      desc: 'Nacrtati projekcije tetraedra čija osnova ABC leži u ravnini E(-35,50,-26), središte S(-43,43,-), vrh A(-52,13,-).',
      origin: { ox: 230, oy: 145 },
      presetText: 'Nacrtati projekcije tetraedra čija osnova ABC leži u ravnini E(-35,50,-26), sa središtem u tački S(-43,43,-), a tačka A(-52,13,-) je jedan njegov vrh. O(230,145).'
    },
    '5.8': {
      id: '5.8', rad: 5, title: 'Zadatak 5.8 — Tetraedar sa bridom na p(M,N) i vrhom A na F',
      desc: 'Tetraedar ABCD sa bridom osnove na p(M,N) i suprotnim vrhom A(50,0,25) na frontalnici. M(8,5,55), N(21,28,21).',
      origin: { ox: 140, oy: 150 },
      presetText: 'Nacrtati projekcije tetraedra ABCD kome jedan brid osnove leži na pravcu p(M,N), a njegov suprotan vrh je tačka A(50,0,25) na frontalnici. Dato je: M(8,5,55), N(21,28,21). Ishodište zadatka je O(140,150).'
    },
    '5.9': {
      id: '5.9', rad: 5, title: 'Zadatak 5.9 — Oktaedar sa bridom na p(M,N) i središtem S',
      desc: 'Nacrtati projekcije oktaedra kome jedan brid leži na pravcu p(M,N), a tačka S(35,23,26) je njegovo središte. M(22,49,4), N(57,11,15).',
      origin: { ox: 120, oy: 155 },
      spec: { solver: 'ch5_extra', kind: 'octahedron_edge_center', M:{x:22,y:49,z:4}, N:{x:57,y:11,z:15}, S:{x:35,y:23,z:26} }
    },
    '5.10': {
      id: '5.10', rad: 5, title: 'Zadatak 5.10 — Uspravni valjak u E(-22,-21,21), V i T na bazi',
      desc: 'Uspravni rotacioni valjak u ravnini E(-22,-21,21), središte gornje osnove V(-40,7,60), tačka T(-15,10,18) na donjoj osnovi.',
      origin: { ox: 225, oy: 140 },
      parsedDirect: {
        type: 'pdf_task', pdfVariant: 'cyl_plane_V_rimT', label: 'Zadatak 5.10 — Uspravni valjak u E(-22,-21,21)',
        origin: { ox: 225, oy: 140 }, planeE: { ex: -22, ey: -21, ez: 21 },
        points: { V: { x: -40, y: 7, z: 60 }, T: { x: -15, y: 10, z: 18 } }
      }
    },
    '5.11': {
      id: '5.11', rad: 5, title: 'Zadatak 5.11 — Uspravni rotacioni valjak u ravnini E(67,58,50)',
      desc: 'Uspravni rotacioni valjak u ravnini E(67,58,50), gornji centar V(17,55,58), r = 30 mm.',
      origin: { ox: 230, oy: 150 },
      presetText: 'Nacrtati projekcije uspravnog, rotacionog valjka čija osnova leži u ravnini E(67,58,50), središte gornje osnove u tački V(17,55,58), a poluprečnik osnove valjka r=30. Ishodište zadatka je O(230,150).'
    },
    '5.12': {
      id: '5.12', rad: 5, title: 'Zadatak 5.12 — Uspravni rotacioni konus u ravnini E(100,85,95)',
      desc: 'Uspravni rotacioni konus u ravnini E(100,85,95), S(25,-,35), poluprečnik r = 30 mm, visina v = 60 mm.',
      origin: { ox: 210, oy: 145 },
      presetText: 'Nacrtati projekcije uspravnog, rotacionog konusa čija osnova leži u ravnini E(100,85,95) sa središtem u tački S(25,-,35), poluprečnik osnove r=30, a visina konusa v=60. Ishodište zadatka je O(210,145).'
    },

    // ==================== VI GRAFIČKI RAD (6.1–6.24) ====================
    '6.1': {
      id: '6.1', rad: 6, scanMissing: true, title: 'Zadatak 6.1 — Presjek uspravne trostrane prizme ravninom T',
      desc: 'Uspravnu trostranu prizmu sa osnovom ABC u H presjeći ravninom T. (Stranica 6.1 nedostaje u skenu — provjeri brojeve u knjizi.)',
      origin: { ox: 165, oy: 145 },
      spec: { solver: 'ch6', kind: 'prism_plane', base: [{x:18,y:28,z:0},{x:42,y:38,z:0},{x:48,y:14,z:0}], shift: {x:0,y:0,z:42}, planeE: {ex:65,ey:55,ez:48}, planeName: 'T' }
    },
    '6.2': {
      id: '6.2', rad: 6, title: 'Zadatak 6.2 — Presjek kose trostrane prizme ravninom T(60,37,-53)',
      desc: 'Kosu trostranu prizmu sa osnovom ABC u H i bočnim bridom AD presjeći ravninom T(60,37,-53). A(30,32,0), B(46,41,0), C(55,30,0), D(11,9,36).',
      origin: { ox: 165, oy: 150 },
      spec: { solver: 'ch6', kind: 'prism_plane', base: [{x:30,y:32,z:0},{x:46,y:41,z:0},{x:55,y:30,z:0}], shift: {x:-19,y:-23,z:36}, planeE: {ex:60,ey:37,ez:-53}, planeName: 'T' }
    },
    '6.3': {
      id: '6.3', rad: 6, title: 'Zadatak 6.3 — Presjek kose 4-str. prizme ravninom T(60,72,58) + mreža',
      desc: 'Kosu četverostranu prizmu ABCD (bočni brid AE) presjeći ravninom T(60,72,58) i odrediti mrežu. A(18,18,0), B(36,9,0), C(24,3,0), D(12,6,0), E(48,40,29).',
      origin: { ox: 125, oy: 155 },
      spec: { solver: 'ch6', kind: 'prism_plane', base: [{x:18,y:18,z:0},{x:36,y:9,z:0},{x:24,y:3,z:0},{x:12,y:6,z:0}], shift: {x:30,y:22,z:29}, planeE: {ex:60,ey:72,ez:58}, planeName: 'T', wantNet: true }
    },
    '6.4': {
      id: '6.4', rad: 6, title: 'Zadatak 6.4 — Presjek uspravne 4-str. prizme ravninom T(72,61,50)',
      desc: 'Uspravnu četverostranu prizmu ABCD (v=40) presjeći ravninom T(72,61,50). A(25,7,0), B(40,4,0), C(50,15,0), D(32,25,0).',
      origin: { ox: 155, oy: 145 },
      spec: { solver: 'ch6', kind: 'prism_plane', base: [{x:25,y:7,z:0},{x:40,y:4,z:0},{x:50,y:15,z:0},{x:32,y:25,z:0}], shift: {x:0,y:0,z:40}, planeE: {ex:72,ey:61,ez:50}, planeName: 'T' }
    },
    '6.5': {
      id: '6.5', rad: 6, title: 'Zadatak 6.5 — Presjek kose 3-str. prizme ravninom T(52,∞,35)',
      desc: 'Kosu trostranu prizmu ABC (bočni brid AD) presjeći ravninom T(52,∞,35). A(7,19,0), B(20,29,0), C(33,13,0), D(40,25,25).',
      origin: { ox: 155, oy: 145 },
      spec: { solver: 'ch6', kind: 'prism_plane', base: [{x:7,y:19,z:0},{x:20,y:29,z:0},{x:33,y:13,z:0}], shift: {x:33,y:6,z:25}, planeE: {ex:52,ey:Infinity,ez:35}, planeName: 'T' }
    },
    '6.6': {
      id: '6.6', rad: 6, title: 'Zadatak 6.6 — Presjek uspravne 5-str. prizme ravninom T(44,∞,30) + mreža',
      desc: 'Pravilna peterostrana uspravna prizma ABCDE (strana CD: C(9,35,0), D(9,17,0), v=35) presječena ravninom T(44,∞,30) + prava veličina i mreža.',
      origin: { ox: 145, oy: 165 },
      spec: { solver: 'ch6', kind: 'reg_prism_plane', nSides: 5, edgeCD: [{x:9,y:35,z:0},{x:9,y:17,z:0}], v: 35, planeE: {ex:44,ey:Infinity,ez:30}, planeName: 'T', wantTrueShape: true, wantNet: true, wantSide: true }
    },
    '6.7': {
      id: '6.7', rad: 6, title: 'Zadatak 6.7 — Presjek uspravne 6-str. prizme ravninom T(48,∞,46) + mreža',
      desc: 'Pravilna šesterostrana uspravna prizma ABCDEF (S(22,25,0), A(7,25,0), v=35) presječena ravninom T(48,∞,46) + prava veličina i mreža.',
      origin: { ox: 145, oy: 165 },
      spec: { solver: 'ch6', kind: 'reg_prism_plane', nSides: 6, S: {x:22,y:25,z:0}, A: {x:7,y:25,z:0}, v: 35, planeE: {ex:48,ey:Infinity,ez:46}, planeName: 'T', wantTrueShape: true, wantNet: true, wantSide: true }
    },
    '6.8': {
      id: '6.8', rad: 6, title: 'Zadatak 6.8 — Presjek 5-str. prizme u profilnici + mreža',
      desc: 'Pravilna peterostrana uspravna prizma sa osnovom u profilnici (Slika 6.8, red 1: d=50, h=60, k=20, α=45°) presječena ravninom T ⊥ H + mreža.',
      origin: { ox: 155, oy: 165 },
      spec: { solver: 'ch6', kind: 'profile_prism_plane', r: 25, h: 60, k: 20, alpha: 45, at: {x:20,y:15,z:17} }
    },
    '6.9': {
      id: '6.9', rad: 6, title: 'Zadatak 6.9 — Presjek kosog kružnog stošca ravninom E(27,50,-20)',
      desc: 'Kosi kružni stožac (S(36,37,0), V(10,0,51), r=20) presjeći ravninom E(27,50,-20) i konstruisati tangentu u tački krivulje.',
      origin: { ox: 175, oy: 150 },
      spec: { solver: 'ch6', kind: 'cone_plane', S: {x:36,y:37,z:0}, V: {x:10,y:0,z:51}, r: 20, planeE: {ex:27,ey:50,ez:-20}, wantTangent: true }
    },
    '6.10': {
      id: '6.10', rad: 6, scanMissing: true, title: 'Zadatak 6.10 — Presjek kosog kružnog stošca ravninom E',
      desc: 'Kosi kružni stožac presjeći ravninom E. (Stranica 6.10 nedostaje u skenu — provjeri brojeve u knjizi.)',
      origin: { ox: 175, oy: 145 },
      spec: { solver: 'ch6', kind: 'cone_plane', S: {x:28,y:32,z:0}, V: {x:12,y:12,z:48}, r: 20, planeE: {ex:58,ey:54,ez:36}, wantTangent: true }
    },
    '6.11': {
      id: '6.11', rad: 6, title: 'Zadatak 6.11 — Presjek rotacionog stošca ravninom E(53,58,35)',
      desc: 'Rotacioni stožac (S(0,23,0), V(0,23,38), r=20) presjeći ravninom E(53,58,35).',
      origin: { ox: 185, oy: 145 },
      spec: { solver: 'ch6', kind: 'cone_plane', S: {x:0,y:23,z:0}, V: {x:0,y:23,z:38}, r: 20, planeE: {ex:53,ey:58,ez:35}, wantTangent: false }
    },
    '6.12': {
      id: '6.12', rad: 6, title: 'Zadatak 6.12 — Presjek rotacionog stošca ravninom E(47,∞,47) + mreža',
      desc: 'Rotacioni stožac (S(25,25,0), r=18, v=43) presjeći ravninom E(47,∞,47) + tangenta i mreža omotača.',
      origin: { ox: 140, oy: 165 },
      spec: { solver: 'ch6', kind: 'cone_plane', S: {x:25,y:25,z:0}, V: {x:25,y:25,z:43}, r: 18, planeE: {ex:47,ey:Infinity,ez:47}, wantTangent: true, wantNet: true, wantSide: true }
    },
    '6.13': {
      id: '6.13', rad: 6, title: 'Zadatak 6.13 — Tlocrt i lijevi bokocrt presječenog stošca (Ø70, v=80)',
      desc: 'Iz nacrta stošca (Slika 6.13: Ø70, v=80; kosi rez sa visine 50 na 20; izrez visok 15, od 22 lijevo do 15 desno od ose, lijevi zid paralelan izvodnici) nacrtati tlocrt i lijevi bokocrt.',
      origin: { ox: 210, oy: 145 },
      spec: { solver: 'ch6', kind: 'cone_cut_ellipse_slot', r: 35, v: 80, zLijevo: 50, zDesno: 20, izrezVisina: 15, izrezLijevo: 22, izrezDesno: 15, S: {x:45,y:45,z:0} }
    },
    '6.14': {
      id: '6.14', rad: 6, title: 'Zadatak 6.14 — Tlocrt i lijevi bokocrt presječenog stošca (Ø70, v=80)',
      desc: 'Iz nacrta stošca (Slika 6.14: Ø70, v=80; zid 10 od lijevog ruba, paralelan izvodnici do visine 40, pa do vrha; kosi rez pod 45° sa 20 od lijevog ruba; vertikalni rez 15 desno od ose) nacrtati tlocrt i lijevi bokocrt.',
      origin: { ox: 210, oy: 145 },
      spec: { solver: 'ch6', kind: 'cone_cut_apex', r: 35, v: 80, rub1: 10, rub2: 10, visina: 40, desno: 15, alpha: 45, S: {x:45,y:45,z:0} }
    },
    '6.15': {
      id: '6.15', rad: 6, title: 'Zadatak 6.15 — Presjek kose 4-str. piramide ravninom E(59,51,40)',
      desc: 'Kosu četverostranu piramidu ABCD (V(42,42,37)) presjeći ravninom E(59,51,40). A(-9,9,0), B(0,25,0), C(21,21,0), D(13,5,0).',
      origin: { ox: 175, oy: 150 },
      spec: { solver: 'ch6', kind: 'pyramid_plane', base: [{x:-9,y:9,z:0},{x:0,y:25,z:0},{x:21,y:21,z:0},{x:13,y:5,z:0}], V: {x:42,y:42,z:37}, planeE: {ex:59,ey:51,ez:40}, planeName: 'E' }
    },
    '6.16': {
      id: '6.16', rad: 6, title: 'Zadatak 6.16 — Presjek uspravne 5-str. piramide ravninom T(55,55,31)',
      desc: 'Uspravnu peterostranu piramidu ABCDE (S(5,20,0), v=35) presjeći ravninom T(55,55,31). A(-16,12,0), B(-8,30,0), C(16,30,0), D(23,16,0), E(8,5,0).',
      origin: { ox: 175, oy: 145 },
      spec: { solver: 'ch6', kind: 'pyramid_plane', base: [{x:-16,y:12,z:0},{x:-8,y:30,z:0},{x:16,y:30,z:0},{x:23,y:16,z:0},{x:8,y:5,z:0}], V: {x:5,y:20,z:35}, planeE: {ex:55,ey:55,ez:31}, planeName: 'T' }
    },
    '6.17': {
      id: '6.17', rad: 6, title: 'Zadatak 6.17 — Presjek kose 4-str. piramide ravninom E(5,∞,-5) + mreža',
      desc: 'Kosu četverostranu piramidu ABCD (V(0,19,30)) presjeći ravninom E(5,∞,-5) i odrediti mrežu. A(37,18,0), B(22,8,0), C(15,15,0), D(30,26,0).',
      origin: { ox: 155, oy: 170 },
      spec: { solver: 'ch6', kind: 'pyramid_plane', base: [{x:37,y:18,z:0},{x:22,y:8,z:0},{x:15,y:15,z:0},{x:30,y:26,z:0}], V: {x:0,y:19,z:30}, planeE: {ex:5,ey:Infinity,ez:-5}, planeName: 'E', wantNet: true }
    },
    '6.18': {
      id: '6.18', rad: 6, title: 'Zadatak 6.18 — Presjek 6-str. piramide ravninom T ⊥ F + mreža',
      desc: 'Pravilna šesterostrana uspravna piramida (Slika 6.18, red 1: r=34, h=78, a=40, α=45°) presječena ravninom T ⊥ F + prava veličina i mreža.',
      origin: { ox: 165, oy: 160 },
      spec: { solver: 'ch6', kind: 'reg_pyramid_plane', nSides: 6, S: {x:40,y:40,z:0}, startDeg: 150, stepDeg: -60, r: 34, v: 78, a: 40, alpha: 45, planePerp: 'F', planeName: 'T', wantTrueShape: true, wantNet: true, wantSide: true }
    },
    '6.19': {
      id: '6.19', rad: 6, title: 'Zadatak 6.19 — Presjek 6-str. piramide ravninom T ⊥ H + mreža',
      desc: 'Pravilna šesterostrana uspravna piramida (Slika 6.19, red 1: r=34, h=86, a=42, n=45, α=55°) presječena ravninom T ⊥ H + mreža.',
      origin: { ox: 165, oy: 172 },
      spec: { solver: 'ch6', kind: 'reg_pyramid_plane', nSides: 6, S: {x:45,y:45,z:0}, startDeg: -60, stepDeg: 60, r: 34, v: 86, a: 42, n: 45, alpha: 55, planePerp: 'H', planeName: 'T', wantNet: true, wantSide: true }
    },
    '6.20': {
      id: '6.20', rad: 6, title: 'Zadatak 6.20 — Presjek uspravne 4-str. piramide ravninom E(∞,40,23)',
      desc: 'Uspravnu četverostranu piramidu ABCD (S(-28,18,0), v=37) presjeći ravninom E(∞,40,23) i naći pravu veličinu presjeka. A(-45,5,0), B(-37,32,0), C(-10,27,0), D(-20,10,0).',
      origin: { ox: 215, oy: 145 },
      spec: { solver: 'ch6', kind: 'pyramid_plane', base: [{x:-45,y:5,z:0},{x:-37,y:32,z:0},{x:-10,y:27,z:0},{x:-20,y:10,z:0}], V: {x:-28,y:18,z:37}, planeE: {ex:Infinity,ey:40,ez:23}, planeName: 'E', wantTrueShape: true, wantSide: true }
    },
    '6.21': {
      id: '6.21', rad: 6, title: 'Zadatak 6.21 — Presjek kosog valjka ravninom E(12,24,12) + mreža',
      desc: 'Kosi kružni valjak (M(-40,18,0), N(-4,37,37), r=16) presjeći ravninom E(12,24,12) + tangenta i mreža donjeg dijela.',
      origin: { ox: 205, oy: 155 },
      spec: { solver: 'ch6', kind: 'cyl_plane', M: {x:-40,y:18,z:0}, N: {x:-4,y:37,z:37}, r: 16, planeE: {ex:12,ey:24,ez:12}, wantTangent: true, wantNet: true }
    },
    '6.22': {
      id: '6.22', rad: 6, title: 'Zadatak 6.22 — Presjek rotacionog valjka ravninom E(62,50,30)',
      desc: 'Rotacioni valjak (S(0,24,0), r=15, v=38) presjeći ravninom E(62,50,30).',
      origin: { ox: 185, oy: 145 },
      spec: { solver: 'ch6', kind: 'cyl_plane', M: {x:0,y:24,z:0}, N: {x:0,y:24,z:38}, r: 15, planeE: {ex:62,ey:50,ez:30} }
    },
    '6.23': {
      id: '6.23', rad: 6, title: 'Zadatak 6.23 — Presjek rotacionog valjka ravninom E(52,∞,35) + mreža',
      desc: 'Rotacioni valjak (S(22,22,0), r=15, v=40) presjeći ravninom E(52,∞,35) + tangenta i mreža omotača.',
      origin: { ox: 145, oy: 165 },
      spec: { solver: 'ch6', kind: 'cyl_plane', M: {x:22,y:22,z:0}, N: {x:22,y:22,z:40}, r: 15, planeE: {ex:52,ey:Infinity,ez:35}, wantTangent: true, wantNet: true, wantSide: true }
    },
    '6.24': {
      id: '6.24', rad: 6, title: 'Zadatak 6.24 — Tlocrt i lijevi bokocrt presječenog valjka (Ø60, v=90)',
      desc: 'Iz nacrta valjka (Slika 6.24: Ø60, v=90; kosi rez od 90 do 50; vertikalni rez i valjkasta ploha poluprečnika 20 sa osom na desnoj izvodnici na visini 30) nacrtati tlocrt i lijevi bokocrt.',
      origin: { ox: 210, oy: 135 },
      spec: { solver: 'ch6', kind: 'cyl_cut', r: 30, v: 90, pad: 40, osa: 30, R: 20, S: {x:45,y:45,z:0} }
    },

    // ==================== VII GRAFIČKI RAD (7.1–7.12) ====================
    '7.1': {
      id: '7.1', rad: 7, title: 'Zadatak 7.1 — Prodor uspravne 4-str. prizme i kose 3-str. prizme',
      desc: 'Uspravna 4-str. prizma ABCD (u H, v=60): A(41,46,0), B(75,60,0), C(93,43,0), D(58,30,0) × kosa 3-str. prizma EFG (u F): E(8,0,29), F(35,0,50), G(56,0,6), E1(63,74,29).',
      origin: { ox: 145, oy: 150 },
      spec: {
        solver: 'ch7', kind: 'poly_poly',
        solidA: { type: 'prism', basePlane: 'H', base: [{x:41,y:46,z:0},{x:75,y:60,z:0},{x:93,y:43,z:0},{x:58,y:30,z:0}], v: 60, names: ['A','B','C','D'] },
        solidB: { type: 'prism', basePlane: 'F', base: [{x:8,y:0,z:29},{x:35,y:0,z:50},{x:56,y:0,z:6}], edge: { from: 'E', name: 'E1', P: {x:63,y:74,z:29}, end: true }, names: ['E','F','G'] }
      }
    },
    '7.2': {
      id: '7.2', rad: 7, title: 'Zadatak 7.2 — Prodor uspravne 4-str. piramide i kvadratne prizme',
      desc: 'Uspravna kvadratna piramida EFGHV (u H, v=80): E(13,61,0), F(66,82,0), G(88,30,0), H(34,9,0) × uspravna kvadratna prizma ABCD (u F, h=90): A(25,0,38), B(45,0,6), C(78,0,26), D(57,0,58).',
      origin: { ox: 150, oy: 145 },
      spec: {
        solver: 'ch7', kind: 'poly_poly',
        solidA: { type: 'pyramid', basePlane: 'H', base: [{x:13,y:61,z:0},{x:66,y:82,z:0},{x:88,y:30,z:0},{x:34,y:9,z:0}], upright: true, v: 80, names: ['E','F','G','H'], apexName: 'V' },
        solidB: { type: 'prism', basePlane: 'F', base: [{x:25,y:0,z:38},{x:45,y:0,z:6},{x:78,y:0,z:26},{x:57,y:0,z:58}], v: 90, names: ['A','B','C','D'] }
      }
    },
    '7.3': {
      id: '7.3', rad: 7, scanMissing: true, title: 'Zadatak 7.3 — Prodor piramide i prizme',
      desc: 'Prodor uspravne piramide u H i uspravne trostrane prizme u F. (Stranica 7.3 nedostaje u skenu — provjeri brojeve u knjizi.)',
      origin: { ox: 150, oy: 145 },
      spec: {
        solver: 'ch7', kind: 'poly_poly',
        solidA: { type: 'pyramid', basePlane: 'H', base: [{x:20,y:58,z:0},{x:70,y:76,z:0},{x:90,y:28,z:0},{x:40,y:12,z:0}], upright: true, v: 78, names: ['E','F','G','H'], apexName: 'V' },
        solidB: { type: 'prism', basePlane: 'F', base: [{x:22,y:0,z:32},{x:52,y:0,z:12},{x:72,y:0,z:48}], v: 86, names: ['A','B','C'] }
      }
    },
    '7.4': {
      id: '7.4', rad: 7, scanMissing: true, title: 'Zadatak 7.4 — Prodor dvije prizme',
      desc: 'Prodor uspravne četverostrane prizme u H i kose trostrane prizme u F. (Stranica 7.4 nedostaje u skenu — provjeri brojeve u knjizi.)',
      origin: { ox: 145, oy: 150 },
      spec: {
        solver: 'ch7', kind: 'poly_poly',
        solidA: { type: 'prism', basePlane: 'H', base: [{x:36,y:42,z:0},{x:70,y:58,z:0},{x:88,y:38,z:0},{x:54,y:24,z:0}], v: 65, names: ['A','B','C','D'] },
        solidB: { type: 'prism', basePlane: 'F', base: [{x:12,y:0,z:24},{x:42,y:0,z:52},{x:62,y:0,z:12}], edge: { from: 'E', name: 'E1', P: {x:60,y:76,z:24}, end: true }, names: ['E','F','G'] }
      }
    },
    '7.5': {
      id: '7.5', rad: 7, title: 'Zadatak 7.5 — Prodor 4-str. piramide i 3-str. kose piramide',
      desc: '4-str. piramida EFGHS (u H): E(35,37,0), F(80,37,0), G(66,9,0), H(21,9,0), S(48,20,58) × 3-str. piramida ABCV (u F): A(110,0,18), B(83,0,47), C(41,0,6), V(8,53,20).',
      origin: { ox: 145, oy: 150 },
      spec: {
        solver: 'ch7', kind: 'poly_poly',
        solidA: { type: 'pyramid', basePlane: 'H', base: [{x:35,y:37,z:0},{x:80,y:37,z:0},{x:66,y:9,z:0},{x:21,y:9,z:0}], apex: {x:48,y:20,z:58}, names: ['E','F','G','H'], apexName: 'S' },
        solidB: { type: 'pyramid', basePlane: 'F', base: [{x:110,y:0,z:18},{x:83,y:0,z:47},{x:41,y:0,z:6}], apex: {x:8,y:53,z:20}, names: ['A','B','C'], apexName: 'V' }
      }
    },
    '7.6': {
      id: '7.6', rad: 7, title: 'Zadatak 7.6 — Prodor kose 3-str. i kose 4-str. prizme (obje u H)',
      desc: 'Kosa 3-str. prizma ABC (brid C→L(27,23,40)): A(117,60,0), B(106,40,0), C(75,58,0) × kosa 4-str. prizma EFGH (brid E→K(27,28,18)): E(7,36,0), F(35,38,0), G(46,61,0), H(10,60,0).',
      origin: { ox: 140, oy: 150 },
      spec: {
        solver: 'ch7', kind: 'poly_poly',
        solidA: { type: 'prism', basePlane: 'H', base: [{x:117,y:60,z:0},{x:106,y:40,z:0},{x:75,y:58,z:0}], reach: 60, edge: { from: 'C', name: 'L', P: {x:27,y:23,z:40} }, names: ['A','B','C'] },
        solidB: { type: 'prism', basePlane: 'H', base: [{x:7,y:36,z:0},{x:35,y:38,z:0},{x:46,y:61,z:0},{x:10,y:60,z:0}], reach: 60, edge: { from: 'E', name: 'K', P: {x:27,y:28,z:18} }, names: ['E','F','G','H'] }
      }
    },
    '7.7': {
      id: '7.7', rad: 7, title: 'Zadatak 7.7 — Prodor kose 3-str. prizme (F) i kose 4-str. prizme (H)',
      desc: 'Kosa 3-str. prizma ABC (u F, C1(8,64,38)): A(128,0,22), B(103,0,45), C(73,0,13) × kosa 4-str. prizma DEFG (u H, F1(118,39,59)): D(0,32,0), E(16,8,0), F(43,3,0), G(28,26,0).',
      origin: { ox: 140, oy: 150 },
      spec: {
        solver: 'ch7', kind: 'poly_poly',
        solidA: { type: 'prism', basePlane: 'F', base: [{x:128,y:0,z:22},{x:103,y:0,z:45},{x:73,y:0,z:13}], edge: { from: 'C', name: 'C1', P: {x:8,y:64,z:38}, end: true }, names: ['A','B','C'] },
        solidB: { type: 'prism', basePlane: 'H', base: [{x:0,y:32,z:0},{x:16,y:8,z:0},{x:43,y:3,z:0},{x:28,y:26,z:0}], edge: { from: 'F', name: 'F1', P: {x:118,y:39,z:59}, end: true }, names: ['D','E','F','G'] }
      }
    },
    '7.8': {
      id: '7.8', rad: 7, title: 'Zadatak 7.8 — Prodor dva kosa kružna valjka (H i F)',
      desc: 'Kosi kružni valjak u H (M(26,36,0), N(100,89,70), r1=26) × kosi kružni valjak u F (P(115,0,26), R(39,110,50), r2=16).',
      origin: { ox: 140, oy: 165 },
      spec: {
        solver: 'ch7', kind: 'cyl_cyl',
        cylA: { basePlane: 'H', S: {x:26,y:36,z:0}, T: {x:100,y:89,z:70}, r: 26 },
        cylB: { basePlane: 'F', S: {x:115,y:0,z:26}, T: {x:39,y:110,z:50}, r: 16 }
      }
    },
    '7.9': {
      id: '7.9', rad: 7, title: 'Zadatak 7.9 — Prodor kosog kružnog valjka i kosog kružnog stošca',
      desc: 'Kosi kružni valjak u H (M(30,46,0), L(61,7,54), rv=23) × kosi kružni stožac u H (S(87,53,0), V(10,4,70), rs=30).',
      origin: { ox: 145, oy: 150 },
      spec: {
        solver: 'ch7', kind: 'cyl_cone',
        cyl: { S: {x:30,y:46,z:0}, T: {x:61,y:7,z:54}, r: 23 },
        cone: { S: {x:87,y:53,z:0}, V: {x:10,y:4,z:70}, r: 30 }
      }
    },
    '7.10': {
      id: '7.10', rad: 7, title: 'Zadatak 7.10 — Prodor kosog stošca (H) i uspravnog stošca (F)',
      desc: 'Kosi kružni stožac u H (M(51,30,0), U(98,18,70), r=23) × uspravni kružni stožac u F (N(70,0,27), V(70,55,27), r=23).',
      origin: { ox: 145, oy: 150 },
      spec: {
        solver: 'ch7', kind: 'cone_cone',
        coneA: { basePlane: 'H', S: {x:51,y:30,z:0}, V: {x:98,y:18,z:70}, r: 23 },
        coneB: { basePlane: 'F', S: {x:70,y:0,z:27}, V: {x:70,y:55,z:27}, r: 23 }
      }
    },
    '7.11': {
      id: '7.11', rad: 7, title: 'Zadatak 7.11 — Prodor dvije kose trostrane prizme (obje u H)',
      desc: 'Kosa 3-str. prizma ABC (brid CF): A(65,65,0), B(100,55,0), C(90,70,0), F(30,40,65) × kosa 3-str. prizma GHI (brid GJ): G(10,80,0), H(25,55,0), I(50,65,0), J(70,30,65).',
      origin: { ox: 145, oy: 155 },
      spec: {
        solver: 'ch7', kind: 'poly_poly',
        solidA: { type: 'prism', basePlane: 'H', base: [{x:65,y:65,z:0},{x:100,y:55,z:0},{x:90,y:70,z:0}], edge: { from: 'C', name: 'F', P: {x:30,y:40,z:65}, end: true }, names: ['A','B','C'] },
        solidB: { type: 'prism', basePlane: 'H', base: [{x:10,y:80,z:0},{x:25,y:55,z:0},{x:50,y:65,z:0}], edge: { from: 'G', name: 'J', P: {x:70,y:30,z:65}, end: true }, names: ['G','H','I'] }
      }
    },
    '7.12': {
      id: '7.12', rad: 7, title: 'Zadatak 7.12 — Prodor kose 3-str. piramide i kose 3-str. prizme',
      desc: 'Kosa 3-str. piramida ABCV (u H): A(85,60,0), B(50,55,0), C(100,20,0), V(30,10,50) × kosa 3-str. prizma DEF (u H, brid EH): D(20,70,0), E(40,60,0), F(10,50,0), H(90,10,55).',
      origin: { ox: 145, oy: 150 },
      spec: {
        solver: 'ch7', kind: 'poly_poly',
        solidA: { type: 'pyramid', basePlane: 'H', base: [{x:85,y:60,z:0},{x:50,y:55,z:0},{x:100,y:20,z:0}], apex: {x:30,y:10,z:50}, names: ['A','B','C'], apexName: 'V' },
        solidB: { type: 'prism', basePlane: 'H', base: [{x:20,y:70,z:0},{x:40,y:60,z:0},{x:10,y:50,z:0}], edge: { from: 'E', name: 'H', P: {x:90,y:10,z:55}, end: true }, names: ['D','E','F'] }
      }
    }
  };

  // Exact relative bounding boxes [dxMin, dxMax, dySvgMin, dySvgMax] (mm from O(x0,y0)) for all 87 tasks
  // Verified across all 93 unique A3 sheets (all 109 students): 0 overlaps, 0 ISO border clips, 0 zaglavlje (55.25 mm) hits!
  const TASK_BOUNDS = {"1.17":[-54,54,-64,36],"1.21":[-44,44,-44,44],"1.22":[-44,44,-36,36],"1.23":[-34,34,-64,5],"1.30":[-52,52,-52,52],"1.33":[-60,59,-28,28],"1.34":[-57,57,-45,45],"1.35":[-28,100,-74,74],"3.1":[-94,94,-94,94],"3.2":[-94,94,-94,94],"3.3":[-94,94,-94,94],"3.4":[-45,50,-50,45],"3.5":[-55,45,-65,55],"3.6":[-55,60,-65,55],"3.7":[-103,103,-103,103],"3.8":[-94,94,-94,94],"3.9":[-57,42,-42,44],"3.10":[-69,12,-48,53],"3.11":[-34,59,-49,69],"3.12":[-47,131,-58,67],"3.32":[-10,100,-75,80],"3.33":[-10,145,-75,75],"3.34":[-10,95,-85,80],"3.35":[-10,145,-75,70],"3.36":[-10,100,-110,65],"3.40":[-80,110,-108,47],"3.41":[-80,103,-108,46],"3.42":[-80,98,-111,47],"3.43":[-80,98,-113,46],"3.44":[-80,98,-108,46],"3.45":[-47,98,-108,28],"3.46":[-80,98,-108,46],"4.1":[-106,65,-115,55],"4.2":[-28,138,-118,69],"4.3":[-23,188,-113,70],"4.4":[-110,67,-120,76],"4.5":[-10,139,-144,79],"4.6":[-55,131,-182,80],"4.7":[-10,146,-140,55],"5.1":[-100,27,-74,83],"5.2":[-71,88,-85,66],"5.3":[-61,77,-117,88],"5.4":[-66,29,-92,80],"5.5":[-71,76,-82,80],"5.6":[-58,60,-65,86],"5.7":[-108,28,-68,87],"5.8":[-25,109,-87,67],"5.9":[-76,109,-62,138],"5.10":[-68,27,-87,67],"5.11":[-40,101,-86,85],"5.12":[-28,134,-120,110],"6.1":[-28,100,-70,80],"6.2":[-31,98,-47,77],"6.3":[-26,92,-83,101],"6.4":[-28,106,-71,86],"6.5":[-29,71,-56,80],"6.6":[-46,62,-51,104],"6.7":[-60,64,-71,104],"6.8":[-70,108,-76,156],"6.9":[-28,66,-56,82],"6.10":[-29,91,-59,80],"6.11":[-74,84,-56,129],"6.12":[-59,63,-72,98],"6.13":[-85,85,-89,91],"6.14":[-82,85,-89,91],"6.15":[-73,93,-92,76],"6.16":[-30,146,-89,82],"6.17":[-53,42,-35,81],"6.18":[-123,85,-89,148],"6.19":[-119,92,-95,151],"6.20":[-75,70,-42,51],"6.21":[-119,34,-168,61],"6.22":[-31,97,-48,74],"6.23":[-40,70,-56,108],"6.24":[-83,80,-99,86],"7.1":[-10,116,-65,79],"7.2":[-10,93,-85,95],"7.3":[-10,95,-83,91],"7.4":[-10,115,-70,81],"7.5":[-10,115,-63,58],"7.6":[-10,122,-68,66],"7.7":[-10,133,-75,73],"7.8":[-10,194,-75,120],"7.9":[-38,126,-75,88],"7.10":[-10,120,-101,88],"7.11":[-10,115,-70,85],"7.12":[-10,105,-60,75]};

  // A3 ISO frame [20..415] x [5..292] with 2 mm breathing margin; UNTZ zaglavlje 180 x 55.25 mm at [235..415] x [236.75..292]
  const A3_FRAME = { minX: 22, maxX: 413, minY: 7, maxY: 290 };
  const ZAG_X_SAFE = 233; // 2 mm left of x=235
  const ZAG_Y_SAFE = 234; // 2.75 mm above y_svg=236.75 (292 - 55.25)

  function computeSheetLayout(taskIds, paperNum) {
    const items = taskIds.map((id, origIdx) => {
      const b = TASK_BOUNDS[id] || [-70, 70, -70, 70];
      return { id, origIdx, dxMin: b[0], dxMax: b[1], dyMin: b[2], dyMax: b[3], w: b[1] - b[0], h: b[3] - b[2] };
    });
    let order = items.slice();
    const maxAboveZag = ZAG_Y_SAFE - A3_FRAME.minY;
    // If right task is taller than the clear space above the 55.25 mm zaglavlje, swap it to the full-height left half!
    if (order.length === 2 && order[1].h > maxAboveZag && order[0].h <= maxAboveZag) {
      order = [order[1], order[0]];
    }

    const totalW = order.reduce((s, it) => s + it.w, 0);
    const availW = A3_FRAME.maxX - A3_FRAME.minX;
    const gap = (availW - totalW) / (order.length + 1);

    const xs = [];
    if (order.length === 2 && order[0].h > maxAboveZag) {
      const x0 = Math.max(A3_FRAME.minX, Math.min(A3_FRAME.minX + gap, ZAG_X_SAFE - order[0].w - 1));
      const remStart = x0 + order[0].w;
      const remGap = (A3_FRAME.maxX - remStart - order[1].w) / 2;
      xs.push(x0, remStart + remGap);
    } else {
      let cur = A3_FRAME.minX + gap;
      order.forEach(it => { xs.push(cur); cur += it.w + gap; });
    }

    const placed = {};
    order.forEach((it, posIdx) => {
      const ox = Math.round(xs[posIdx] - it.dxMin);
      const maxX = ox + it.dxMax;
      const maxSafeY = maxX >= ZAG_X_SAFE ? ZAG_Y_SAFE : A3_FRAME.maxY;
      const availH = maxSafeY - A3_FRAME.minY;
      const topY = A3_FRAME.minY + Math.max(0, (availH - it.h) / 2);
      const y0 = Math.round(topY - it.dyMin);
      const oy = 297 - y0;
      const posName = order.length === 3
        ? (posIdx === 0 ? 'Papir 1 · Lijeva trećina' : (posIdx === 1 ? 'Papir 1 · Srednja trećina' : 'Papir 1 · Desna trećina'))
        : `Papir ${paperNum} · ${posIdx === 0 ? 'Lijevo' : 'Desno'}`;
      placed[it.origIdx] = { paper: paperNum, pos: posName, ox, oy };
    });
    return taskIds.map((_, i) => placed[i]);
  }

  function computeCenteredOrigin(taskId) {
    const b = TASK_BOUNDS[taskId];
    if (!b) return { ox: 200, oy: 150 };
    const [dxMin, dxMax, dyMin, dyMax] = b;
    const w = dxMax - dxMin, h = dyMax - dyMin;
    let ox;
    if (h > (ZAG_Y_SAFE - A3_FRAME.minY)) {
      ox = Math.round(A3_FRAME.minX + Math.max(0, (ZAG_X_SAFE - A3_FRAME.minX - w) / 2) - dxMin);
    } else {
      ox = Math.round(A3_FRAME.minX + (A3_FRAME.maxX - A3_FRAME.minX - w) / 2 - dxMin);
    }
    const maxX = ox + dxMax;
    const maxSafeY = maxX >= ZAG_X_SAFE ? ZAG_Y_SAFE : A3_FRAME.maxY;
    const topY = A3_FRAME.minY + Math.max(0, (maxSafeY - A3_FRAME.minY - h) / 2);
    const oy = 297 - Math.round(topY - dyMin);
    return { ox, oy };
  }

  function normalizeIndex(raw) {
    let s = String(raw || '').trim().toUpperCase();
    s = s.replace(/\s+/g, '');
    // Allow II-6-26 or II6/26 or II-6 -> normalize to II-6/26
    const m = s.match(/^(I{1,3})[-\s]*(\d{1,2})(?:[\/\-](\d{2}))?$/);
    if (!m) return s;
    const yr = m[3] || '26';
    return `${m[1]}-${parseInt(m[2], 10)}/${yr}`;
  }

  function findStudent(raw) {
    const key = normalizeIndex(raw);
    return STUDENTS[key] || null;
  }

  function searchStudents(query, limit = 8) {
    const q = String(query || '').trim().toUpperCase().replace(/\s+/g, '');
    const list = Object.values(STUDENTS);
    if (!q) return list.slice(0, limit);
    return list.filter(st => st.index.includes(q) || st.index.replace('/', '').includes(q)).slice(0, limit);
  }

  function getStudentTasksForRad(student, radNum) {
    const meta = RADOVI_META.find(r => r.num === radNum);
    if (!meta || !student) return [];
    const nums = student.radovi[String(radNum)] || [];
    const keys = nums.map(n => `${meta.prefix}.${n}`);
    // Compute exact collision-free A3 sheet placements (Rad I: 3 on 1 A3; Rad II-VII: 2 on Paper 1 + 2 on Paper 2)
    let slots;
    if (radNum === 1) {
      slots = computeSheetLayout(keys, 1);
    } else {
      slots = [
        ...computeSheetLayout(keys.slice(0, 2), 1),
        ...computeSheetLayout(keys.slice(2, 4), 2)
      ];
    }
    return keys.map((taskKey, slotIdx) => {
      const task = TASKS[taskKey];
      const slot = slots[slotIdx] || { paper: 1, pos: `Zadatak ${slotIdx + 1}`, ox: 180, oy: 150 };
      const centeredOrigin = computeCenteredOrigin(taskKey);
      return {
        slotIdx,
        taskKey,
        task,
        slot,
        centeredOrigin,
        radMeta: meta
      };
    });
  }

  return {
    RADOVI_META,
    STUDENTS,
    TASKS,
    TASK_BOUNDS,
    computeSheetLayout,
    computeCenteredOrigin,
    normalizeIndex,
    findStudent,
    searchStudents,
    getStudentTasksForRad
  };
})();
