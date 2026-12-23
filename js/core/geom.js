/* ==========================================================================
   geom.js — Tačna 2D i 3D geometrija za Mongeovu ortogonalnu projekciju (A3)
   Format papira A3 (horizontalni): širina = 420 mm, visina = 297 mm.
   Ishodište O(ox, oy): ox od lijevog ruba (mm), oy od donjeg ruba (mm).
   U Mongeovoj projekciji:
     +x -> DESNO
     +y -> DOLE (prva projekcija H')
     +z -> GORE (druga projekcija F'')
   ========================================================================== */

window.KGGeom = (function () {
  const A3_W = 420;
  const A3_H = 297;
  const EPS = 1e-7;

  // ----- 2D helpers (paper mm, top-left SVG origin: x right, y down) -----
  function p2(x, y) { return { x, y }; }
  function add2(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }
  function sub2(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
  function scale2(a, s) { return { x: a.x * s, y: a.y * s }; }
  function dot2(a, b) { return a.x * b.x + a.y * b.y; }
  function cross2(a, b) { return a.x * b.y - a.y * b.x; }
  function len2(a) { return Math.hypot(a.x, a.y); }
  function dist2(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function norm2(a) {
    const l = len2(a);
    return l < EPS ? { x: 1, y: 0 } : { x: a.x / l, y: a.y / l };
  }
  function perp2(a) { return { x: -a.y, y: a.x }; }
  function mid2(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }

  // Foot of perpendicular from point P onto line AB
  function footOnLine2(P, A, B) {
    const ab = sub2(B, A);
    const l2 = dot2(ab, ab);
    if (l2 < EPS) return { x: A.x, y: A.y };
    const t = dot2(sub2(P, A), ab) / l2;
    return add2(A, scale2(ab, t));
  }

  // Intersection of infinite lines AB and CD
  function intersectLines2(A, B, C, D) {
    const r = sub2(B, A);
    const s = sub2(D, C);
    const denom = cross2(r, s);
    if (Math.abs(denom) < EPS) return null;
    const t = cross2(sub2(C, A), s) / denom;
    return add2(A, scale2(r, t));
  }

  // Rotate 2D point P around center C by angleRad (math CCW in paper coords -> note y is down,
  // so standard screen CCW is -angleRad; use explicit sign!)
  function rotate2(P, C, angleRad) {
    const dx = P.x - C.x;
    const dy = P.y - C.y;
    const c = Math.cos(angleRad);
    const s = Math.sin(angleRad);
    return {
      x: C.x + dx * c - dy * s,
      y: C.y + dx * s + dy * c
    };
  }

  // Extend line segment AB past A by d1 and past B by d2
  function extendSeg2(A, B, d1, d2) {
    const u = norm2(sub2(B, A));
    return [sub2(A, scale2(u, d1)), add2(B, scale2(u, d2))];
  }

  // ----- 3D helpers -----
  function v3(x, y, z) { return { x, y, z }; }
  function add3(a, b) { return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }; }
  function sub3(a, b) { return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }; }
  function scale3(a, s) { return { x: a.x * s, y: a.y * s, z: a.z * s }; }
  function dot3(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
  function cross3(a, b) {
    return {
      x: a.y * b.z - a.z * b.y,
      y: a.z * b.x - a.x * b.z,
      z: a.x * b.y - a.y * b.x
    };
  }
  function len3(a) { return Math.hypot(a.x, a.y, a.z); }
  function dist3(a, b) { return len3(sub3(a, b)); }
  function norm3(a) {
    const l = len3(a);
    return l < EPS ? { x: 0, y: 0, z: 1 } : { x: a.x / l, y: a.y / l, z: a.z / l };
  }

  // ----- Monge Coordinate Conversion to A3 SVG (mm, top-left origin) -----
  function makeMonge(ox, oy) {
    const x0 = ox;
    const y0 = A3_H - oy; // oy measured from bottom of A3
    return {
      ox,
      oy,
      x0,
      y0,
      // 1st projection (H): (x, y) -> (x0 + x, y0 + y)
      H(pt) { return { x: x0 + pt.x, y: y0 + pt.y }; },
      // 2nd projection (F): (x, z) -> (x0 + x, y0 - z)
      F(pt) { return { x: x0 + pt.x, y: y0 - pt.z }; },
      // Point on x-axis at coordinate x
      X(x) { return { x: x0 + x, y: y0 }; },
      // Point on y-axis (H) at coordinate y
      Y(y) { return { x: x0, y: y0 + y }; },
      // Point on z-axis (F) at coordinate z
      Z(z) { return { x: x0, y: y0 - z }; },
      // Convert SVG (px, py) back to A3 bottom-left (mm)
      toPaperBL(p) { return { x: p.x, y: A3_H - p.y }; }
    };
  }

  // Solve missing coordinate of point P on plane E(ex, ey, ez): x/ex + y/ey + z/ez = 1
  // Supports Infinity for parallel traces. Validates non-degenerate plane.
  function solvePointOnPlane(E, pt) {
    const invX = (E.ex !== null && E.ex !== undefined && isFinite(E.ex) && Math.abs(E.ex) > EPS) ? 1 / E.ex : 0;
    const invY = (E.ey !== null && E.ey !== undefined && isFinite(E.ey) && Math.abs(E.ey) > EPS) ? 1 / E.ey : 0;
    const invZ = (E.ez !== null && E.ez !== undefined && isFinite(E.ez) && Math.abs(E.ez) > EPS) ? 1 / E.ez : 0;
    if (Math.abs(invX) < EPS && Math.abs(invY) < EPS && Math.abs(invZ) < EPS) {
      throw new Error('Ravnina E nema nijedan konačan odsječak (sva tri su ∞ ili 0).');
    }
    let { x, y, z } = pt;
    const missX = x === null || x === undefined || isNaN(x);
    const missY = y === null || y === undefined || isNaN(y);
    const missZ = z === null || z === undefined || isNaN(z);
    if (missX) {
      if (Math.abs(invX) < EPS) throw new Error('Ravnina E je paralelna sa x-osom (Ex = ∞), pa se x ne može izračunati iz E — zadaj x.');
      x = (1 - y * invY - z * invZ) / invX;
    } else if (missY) {
      if (Math.abs(invY) < EPS) throw new Error('Ravnina E je paralelna sa y-osom (Ey = ∞), pa se y ne može izračunati iz E — zadaj y.');
      y = (1 - x * invX - z * invZ) / invY;
    } else if (missZ) {
      if (Math.abs(invZ) < EPS) throw new Error('Ravnina E je paralelna sa z-osom (Ez = ∞), pa se z ne može izračunati iz E — zadaj z.');
      z = (1 - x * invX - y * invY) / invZ;
    }
    return { x, y, z };
  }

  // Unit normal to plane E(ex, ey, ez) oriented with nz >= 0 (pointing upward into 1st octant)
  function planeNormal(E) {
    const invX = (E.ex !== null && E.ex !== undefined && isFinite(E.ex) && Math.abs(E.ex) > EPS) ? 1 / E.ex : 0;
    const invY = (E.ey !== null && E.ey !== undefined && isFinite(E.ey) && Math.abs(E.ey) > EPS) ? 1 / E.ey : 0;
    const invZ = (E.ez !== null && E.ez !== undefined && isFinite(E.ez) && Math.abs(E.ez) > EPS) ? 1 / E.ez : 0;
    let n = norm3({ x: invX, y: invY, z: invZ });
    if (n.z < -EPS || (Math.abs(n.z) <= EPS && n.y < -EPS)) n = scale3(n, -1);
    return n;
  }

  // Build outward-oriented faces for a convex polyhedron given vertices array & faces (index arrays)
  function orientFacesOutward(verts, faces) {
    const c = { x: 0, y: 0, z: 0 };
    verts.forEach(v => { c.x += v.x; c.y += v.y; c.z += v.z; });
    c.x /= verts.length; c.y /= verts.length; c.z /= verts.length;
    return faces.map(f => {
      const v0 = verts[f[0]], v1 = verts[f[1]], v2 = verts[f[2]];
      let n = cross3(sub3(v1, v0), sub3(v2, v0));
      const fc = { x: 0, y: 0, z: 0 };
      f.forEach(idx => { fc.x += verts[idx].x; fc.y += verts[idx].y; fc.z += verts[idx].z; });
      fc.x /= f.length; fc.y /= f.length; fc.z /= f.length;
      if (dot3(n, sub3(fc, c)) < 0) {
        return { indices: [...f].reverse(), normal: norm3(scale3(n, -1)) };
      }
      return { indices: [...f], normal: norm3(n) };
    });
  }

  // Compute edge visibility for convex polyhedron from viewing direction `viewDir` (pointing toward viewer)
  // Returns array of { a, b, visible }
  function computeEdgeVisibility(verts, faces, viewDir) {
    const oriented = orientFacesOutward(verts, faces);
    const vd = norm3(viewDir);
    const edgeMap = new Map();

    oriented.forEach(face => {
      const front = dot3(face.normal, vd) > 1e-5;
      const m = face.indices.length;
      for (let i = 0; i < m; i++) {
        const a = face.indices[i];
        const b = face.indices[(i + 1) % m];
        const key = a < b ? `${a}-${b}` : `${b}-${a}`;
        if (!edgeMap.has(key)) {
          edgeMap.set(key, { a: Math.min(a, b), b: Math.max(a, b), visible: front });
        } else if (front) {
          edgeMap.get(key).visible = true;
        }
      }
    });

    return Array.from(edgeMap.values());
  }

  // Compute plane intercepts E(ex, ey, ez) from 3 non-collinear 3D points P, Q, R
  function planeFrom3Points(P, Q, R) {
    const n = cross3(sub3(Q, P), sub3(R, P));
    if (len3(n) < 1e-4) {
      throw new Error('Tačke ravnine (P, Q, R) su kolinearne ili se poklapaju — ne definišu ravninu.');
    }
    const d = dot3(n, P);
    if (Math.abs(d) < 1e-4) {
      throw new Error('Ravnina kroz zadane 3 tačke prolazi kroz ishodište O(0,0,0) — zadaj drugu tačku.');
    }
    return {
      ex: Math.abs(n.x) > 1e-6 ? d / n.x : Infinity,
      ey: Math.abs(n.y) > 1e-6 ? d / n.y : Infinity,
      ez: Math.abs(n.z) > 1e-6 ? d / n.z : Infinity
    };
  }

  function deg2rad(d) { return d * Math.PI / 180; }
  function rad2deg(r) { return r * 180 / Math.PI; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function fmt(n) { return (Math.round(n * 10) / 10).toFixed(1); }

  return {
    A3_W, A3_H, EPS,
    p2, add2, sub2, scale2, dot2, cross2, len2, dist2, norm2, perp2, mid2,
    footOnLine2, intersectLines2, rotate2, extendSeg2,
    v3, add3, sub3, scale3, dot3, cross3, len3, dist3, norm3,
    makeMonge, solvePointOnPlane, planeNormal, planeFrom3Points, orientFacesOutward, computeEdgeVisibility,
    deg2rad, rad2deg, clamp, fmt
  };
})();
