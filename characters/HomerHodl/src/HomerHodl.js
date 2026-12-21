(() => {
  "use strict";
  const BL = window.BL;
  const { geometry, pushVert, face, box, tube, merge, forward, moved, turnedX, turnedY, cached } = BL.models;
  const { createNode, addChild, removeChild } = BL.scene;
  const { hexToRgb } = BL.math;
  const spin = ({ profile, segments, color, emissive = 0, sx = 1, sz = 1 }) => {
    const geo = geometry(), rgb = hexToRgb(color);
    const rings = profile.map(([r, y]) => {
      if (r === 0) return pushVert(geo, 0, y, 0);
      const ring = [];
      for (let s = 0; s < segments; s++) ring.push(pushVert(geo, Math.cos(s / segments * Math.PI * 2) * r * sx, y, Math.sin(s / segments * Math.PI * 2) * r * sz));
      return ring;
    });
    for (let p = 0; p < rings.length - 1; p++) {
      const a = rings[p], b = rings[p + 1];
      for (let s = 0; s < segments; s++) {
        const s2 = (s + 1) % segments;
        if (typeof a === "number") face(geo, [a, b[s], b[s2]], rgb, { emissive });
        else if (typeof b === "number") face(geo, [a[s], b, a[s2]], rgb, { emissive });
        else face(geo, [a[s], b[s], b[s2], a[s2]], rgb, { emissive });
      }
    }
    return geo;
  };
  const ell = (rx, ry, rz, color, [x, y, z], tilt = 0, lat = 8, segments = 16) => {
    const profile = [];
    for (let i = 0; i <= lat; i++) {
      const a = Math.PI * (1 - i / lat);
      profile.push([i === 0 || i === lat ? 0 : Math.sin(a), Math.cos(a) * ry]);
    }
    const geo = spin({ profile, segments, color, sx: rx, sz: rz });
    if (tilt) turnedX(geo, tilt);
    return moved(geo, x, y, z);
  };
  const stickCache = new Map();
  const stickGeometry = (h, color) => {
    const key = `${h}/${color}`;
    let geo = stickCache.get(key);
    if (!geo) {
      const r = 0.032 * h, bottom = -0.18 * h, top = 0.56 * h, end = 0.018 * h;
      geo = spin({ profile: [[0, bottom], [0.7 * r, bottom], [r, bottom + end], [r, top - end], [0.7 * r, top], [0, top]], segments: 6, color });
      stickCache.set(key, geo);
    }
    return geo;
  };
  const MAKEUP = { steel: "#3d4046", bore: "#0e0e10", wood: "#7a3f22", woodDk: "#4e2814", bead: "#c9a54a", glass: "#dfe9ee", cap: "#d2404a", yellow: "#f2cf2a", red: "#d81f2e" };
  const makeupCache = new Map();
  const makeupGunGeometry = (h) => {
    let geo = makeupCache.get(h);
    if (!geo) {
      const pal = MAKEUP;
      const part = (w, hh, d, color, x, y, z) => box({ w: w * h, h: hh * h, d: d * h, color, offset: { x: x * h, y: y * h, z: z * h } });
      const stock = part(0.085, 0.12, 0.28, pal.wood, 0, 0, -0.37);
      for (let i = 0; i < stock.verts.length; i += 3) {
        const front = (stock.verts[i + 2] / h + 0.51) / 0.28;
        stock.verts[i] *= 1 - front * 0.12;
        stock.verts[i + 1] = stock.verts[i + 1] * (1 - front * 0.35) + (-0.04 + front * 0.025) * h;
      }
      const R = 0.025, BORE = 0.018, L = 0.6, Y = -0.005;
      const barrel = (x) => [
        forward(spin({ profile: [[R * h, 0], [R * h, L * h], [BORE * h, L * h]], segments: 6, color: pal.steel }), { x: x * h, y: Y * h, z: 0.06 * h }),
        forward(spin({ profile: [[BORE * h, L * h], [BORE * h, (L - 0.04) * h], [0, (L - 0.04) * h]], segments: 6, color: pal.bore }), { x: x * h, y: Y * h, z: 0.06 * h })
      ];
      const jar = (z, fill) => {
        const top = -0.075, bottom = -0.225, r = 0.054, level = bottom + 0.09;
        return [
          moved(spin({ profile: [[0, 0], [(r - 0.006) * h, 0], [r * h, 0.012 * h], [r * h, (level - bottom) * h]], segments: 6, color: fill }), 0, bottom * h, z * h),
          moved(spin({ profile: [[r * h, 0], [r * h, 0.018 * h], [0.6 * r * h, 0.038 * h], [0.016 * h, (top - level) * h]], segments: 6, color: pal.glass }), 0, level * h, z * h),
          moved(spin({ profile: [[0.017 * h, 0], [0.017 * h, 0.012 * h], [0.011 * h, 0.018 * h], [0.011 * h, (Y - top) * h]], segments: 4, color: pal.cap }), 0, top * h, z * h)
        ];
      };
      const pieces = [
        stock,
        part(0.09, 0.14, 0.02, pal.woodDk, 0, -0.04, -0.516),
        part(0.09, 0.1, 0.3, pal.steel, 0, -0.005, -0.07),
        part(0.1, 0.065, 0.2, pal.wood, 0, -0.045, 0.22),
        part(0.065, 0.18, 0.066, pal.wood, 0, -0.14, -0.184),
        part(0.045, 0.012, 0.106, pal.steel, 0, -0.13, -0.098),
        part(0.014, 0.045, 0.012, pal.steel, 0, -0.083, -0.112),
        ...barrel(-R), ...barrel(R),
        part(0.012, 0.012, 0.5, pal.steel, 0, 0.022, 0.4),
        part(0.012, 0.05, 0.016, pal.steel, 0, 0.055, 0.59),
        part(0.016, 0.016, 0.016, pal.bead, 0, 0.082, 0.59),
        part(0.012, 0.035, 0.014, pal.steel, -0.016, 0.0625, -0.18),
        part(0.012, 0.035, 0.014, pal.steel, 0.016, 0.0625, -0.18),
        ...jar(0.4, pal.yellow), ...jar(0.54, pal.red)
      ];
      geo = merge(...pieces);
      makeupCache.set(h, geo);
    }
    return geo;
  };
  const arc = (cx, cy, rx, ry, a0, a1, n = 14) => {
    const pts = [];
    for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
    return pts;
  };
  const TATTOO = {
    text: "secp256k1", ink: "#1f2a44", lift: 0.07, size: 0.3, pen: 0.095, slant: 0.2, gap: 0.22, at: -2.75,
    glyphs: {
      s: [1, [...arc(0.5, 0.75, 0.38, 0.25, 15, 270), ...arc(0.5, 0.25, 0.4, 0.25, 90, -165)]],
      e: [1, [[0.1, 0.5], [0.92, 0.5], ...arc(0.5, 0.5, 0.42, 0.5, 0, 320)]],
      c: [1, arc(0.52, 0.5, 0.42, 0.5, 45, 315)],
      p: [1, [[0.1, 1], [0.1, -0.45]], arc(0.52, 0.5, 0.42, 0.5, 0, 360, 20)],
      2: [1, [...arc(0.5, 1.02, 0.4, 0.38, 160, -30), [0.08, 0], [0.95, 0]]],
      5: [1, [[0.9, 1.4], [0.18, 1.4], [0.12, 0.82], ...arc(0.5, 0.45, 0.42, 0.45, 125, -150)]],
      6: [1, arc(0.62, 0.72, 0.5, 0.68, 75, 195), arc(0.5, 0.42, 0.42, 0.42, 0, 360, 20)],
      k: [0.95, [[0.1, 1.4], [0.1, 0]], [[0.85, 1], [0.12, 0.38]], [[0.38, 0.6], [0.92, 0]]],
      1: [0.75, [[0.1, 1.12], [0.42, 1.4], [0.42, 0]]]
    }
  };
  const tattoo = (arm, u) => {
    const v = arm.verts, geo = geometry(), { text, lift, glyphs, size, pen, slant, gap, at: y0 } = TATTOO, tris = [];
    for (const f of arm.faces) for (let j = 1; j + 1 < f.i.length; j++) tris.push(f.i[0] * 3, f.i[j] * 3, f.i[j + 1] * 3);
    const middle = (y) => {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let i = 0; i < v.length; i += 3) if (Math.abs(v[i + 1] - y * u) < 0.7 * u) {
        x0 = Math.min(x0, v[i]); x1 = Math.max(x1, v[i]); z0 = Math.min(z0, v[i + 2]); z1 = Math.max(z1, v[i + 2]);
      }
      return [(x0 + x1) / 2, (z0 + z1) / 2];
    };
    const hi = middle(y0 + 1.2), lo = middle(y0 - 1.2);
    const axis = (y) => {
      const t = (y - y0 + 1.2) / 2.4;
      return [lo[0] + (hi[0] - lo[0]) * t, y * u, lo[1] + (hi[1] - lo[1]) * t];
    };
    const reach = (o, a) => {
      const dx = Math.cos(a), dz = Math.sin(a);
      let far = 0;
      for (let n = 0; n < tris.length; n += 3) {
        const p = tris[n], q = tris[n + 1], s = tris[n + 2];
        const e1 = [v[q] - v[p], v[q + 1] - v[p + 1], v[q + 2] - v[p + 2]], e2 = [v[s] - v[p], v[s + 1] - v[p + 1], v[s + 2] - v[p + 2]];
        const h = [-dz * e2[1], dz * e2[0] - dx * e2[2], dx * e2[1]], det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
        if (Math.abs(det) < 1e-12) continue;
        const w = [o[0] - v[p], o[1] - v[p + 1], o[2] - v[p + 2]], b1 = (w[0] * h[0] + w[1] * h[1] + w[2] * h[2]) / det;
        if (b1 < 0 || b1 > 1) continue;
        const k = [w[1] * e1[2] - w[2] * e1[1], w[2] * e1[0] - w[0] * e1[2], w[0] * e1[1] - w[1] * e1[0]], b2 = (dx * k[0] + dz * k[2]) / det;
        if (b2 < 0 || b1 + b2 > 1) continue;
        far = Math.max(far, (e2[0] * k[0] + e2[1] * k[1] + e2[2] * k[2]) / det);
      }
      return far;
    };
    const at = (a, y) => { const o = axis(y), r = reach(o, a) + lift * u; return [o[0] + Math.cos(a) * r, y * u, o[2] + Math.sin(a) * r]; };
    let width = -gap;
    for (const ch of text) width += glyphs[ch][0] + gap;
    const radius = reach(axis(y0), 0) / u, place = ([gx, gy]) => at((width / 2 - gx) * size / radius, y0 + (gy - 0.5) * size);
    let left = 0;
    for (const ch of text) {
      const [advance, ...strokes] = glyphs[ch];
      for (const stroke of strokes) {
        const pts = stroke.map(([x, y]) => [left + x + slant * (y - 0.5), y]), edges = pts.map((p, i) => {
          const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          const nx = -(b[1] - a[1]) / len * pen, ny = (b[0] - a[0]) / len * pen;
          return [place([p[0] + nx, p[1] + ny]), place([p[0] - nx, p[1] - ny])];
        });
        for (let i = 0; i + 1 < pts.length; i++) {
          const mid = (width / 2 - (pts[i][0] + pts[i + 1][0]) / 2) * size / radius;
          BL.heroBody.poly(geo, [edges[i][0], edges[i + 1][0], edges[i + 1][1], edges[i][1]], TATTOO.ink, [Math.cos(mid), 0, Math.sin(mid)]);
        }
      }
      left += advance + gap;
    }
    return geo;
  };
  const CROWN = { a: 0.262, b: 0.232, foot: 0.315, band: 0.4, valley: 0.418, tip: 0.58, flare: 0.22, points: 10, around: 40, rows: 1, wall: 0.94 };
  const spread = (y) => 1 + CROWN.flare * (y - CROWN.foot) / (CROWN.tip - CROWN.foot);
  const onCrown = (t, y, out = 1) => {
    const s = Math.sin(t), c = Math.cos(t), k = spread(y) * out;
    return [Math.sign(s) * Math.sqrt(Math.abs(s)) * CROWN.a * k, y, Math.sign(c) * Math.sqrt(Math.abs(c)) * CROWN.b * k];
  };
  const edge = (t) => {
    const u = t * CROWN.points / (2 * Math.PI), d = Math.abs(u - Math.round(u)) * 2;
    return CROWN.valley + (CROWN.tip - CROWN.valley) * (1 - d) ** 2;
  };
  const pointAngle = (i) => i / CROWN.points * 2 * Math.PI;
  const bead = (r, color, segments = 5) => spin({ profile: [[0, -r], [0.92 * r, -0.45 * r], [0.92 * r, 0.45 * r], [0, r]], segments, color });
  const hexStone = (r, color, lift = 0) => forward(spin({ profile: [[r, lift], [0, lift + 0.45 * r]], segments: 6, color, emissive: 0.15 }));
  const crownGeometry = cached(() => {
    const geo = geometry(), N = CROWN.around, M = CROWN.rows, angle = (i) => i / N * 2 * Math.PI;
    const gold = hexToRgb("#ffcf3a"), inside = hexToRgb("#c98f17"), rim = hexToRgb("#ffe27a");
    const at = (t, y, out) => pushVert(geo, ...onCrown(t, y, out));
    const wall = (out) => {
      const ids = [];
      for (let i = 0; i < N; i++) {
        const top = edge(angle(i)), col = [];
        for (let j = 0; j <= M; j++) col.push(at(angle(i), CROWN.foot + (top - CROWN.foot) * j / M, out));
        ids.push(col);
      }
      return ids;
    };
    const outer = wall(1), inner = wall(CROWN.wall);
    for (let i = 0; i < N; i++) {
      const n = (i + 1) % N;
      for (let j = 0; j < M; j++) {
        face(geo, [outer[i][j], outer[n][j], outer[n][j + 1], outer[i][j + 1]], gold);
        face(geo, [inner[i][j], inner[i][j + 1], inner[n][j + 1], inner[n][j]], inside);
      }
      const t0 = angle(i), t1 = angle(n), top0 = edge(t0), top1 = edge(t1);
      face(geo, [at(t0, top0, 1), at(t1, top1, 1), at(t1, top1, CROWN.wall), at(t0, top0, CROWN.wall)], gold);
    }
    const band = (y0, y1, out, under, color, ledge) => {
      const ring = [];
      for (let i = 0; i < N; i += 2) ring.push([at(angle(i), y0, under), at(angle(i), y0, out), at(angle(i), y1, out), at(angle(i), y1, 1)]);
      for (let i = 0; i < ring.length; i++) {
        const [a0, b0, c0, d0] = ring[i], [a1, b1, c1, d1] = ring[(i + 1) % ring.length];
        face(geo, [b0, b1, c1, c0], color);
        if (ledge) face(geo, [c0, c1, d1, d0], color);
        if (under < 1) face(geo, [b0, a0, a1, b1], color);
      }
    };
    band(CROWN.foot - 0.004, CROWN.foot + 0.022, 1.04, CROWN.wall, rim, true);
    band(CROWN.band - 0.01, CROWN.band + 0.01, 1.035, 1, rim, false);
    const r = 0.029, balls = [];
    for (let i = 0; i < CROWN.points; i++) {
      const [x, y, z] = onCrown(pointAngle(i), CROWN.tip, (1 + CROWN.wall) / 2);
      balls.push(moved(bead(r, "#e8b830", 5), x, y + 0.7 * r, z));
    }
    const crown = merge(geo, ...balls);
    crown.smooth = true;
    return crown;
  });
  const crownGemsGeometry = cached(() => {
    const pieces = [], y = (CROWN.foot + 0.022 + CROWN.band - 0.01) / 2;
    for (let i = 0; i < CROWN.points; i++) {
      const [x, , z] = onCrown(pointAngle(i), y), k = spread(y);
      const nx = x ** 3 / (CROWN.a * k) ** 4, nz = z ** 3 / (CROWN.b * k) ** 4;
      const lean = Math.atan(Math.hypot(x, z) / k * CROWN.flare / (CROWN.tip - CROWN.foot));
      pieces.push(moved(turnedY(turnedX(hexStone(0.023, "#c4122a", 0.001), lean), Math.atan2(nx, nz)), x, y, z));
    }
    return merge(...pieces);
  });
  const CROWN_FIT = { scale: 0.76, foot: 7.45 };
  const SKIN = "#f2b630", HAIR = "#3a2614";
  const FACE = { muzzle: "#a8731d", lip: "#8f6116", mouth: "#2a0806", tongue: "#d4505c", teeth: "#fff8ec", eye: "#fff6c8", lash: "#8a5a12" };
  const SKULL = [[0, 1.2], [2.2, 1.35], [2.8, 2.0], [2.95, 2.9], [2.98, 6.4], [2.9, 7.2], [2.6, 7.85], [2.0, 8.3], [1.15, 8.55], [0, 8.62]];
  const NECK = [[0, -2.2], [2.0, -2.2], [2.15, -0.8], [2.3, 0.6], [2.5, 1.6], [0, 1.9]];
  const EYE = { r: 1.68, x: 1.42, y: 5.3, z: 1.6 };
  const HAIR_M = [[-0.7, 3.5], [-1.1, 5.4], [-1.55, 4.1], [-2.0, 5.4], [-2.35, 3.5]];
  const headCache = new Map();
  const headGeometry = (u, shut) => {
    const key = `${u}/${shut}`;
    let geo = headCache.get(key);
    if (!geo) {
      const pieces = [spin({ profile: SKULL, segments: 24, color: SKIN, sx: 1, sz: 0.9 }), moved(spin({ profile: NECK, segments: 18, color: SKIN, sz: 0.9 }), 0, 0, -0.35)];
      pieces.push(ell(2.75, 1.55, 2.0, FACE.muzzle, [0, 2.45, 1.75], 0, 10, 20));
      if (shut) {
        pieces.push(ell(2.45, 1.0, 1.75, FACE.muzzle, [0, 0.55, 1.6], 0.22, 8, 20));
        pieces.push(ell(2.0, 1.2, 0.7, FACE.mouth, [0, 1.45, 3.1], 0.12, 8, 18));
        pieces.push(ell(1.75, 0.26, 0.45, FACE.teeth, [0, 2.2, 3.35], -0.1, 4, 16));
        pieces.push(ell(1.25, 0.4, 0.55, FACE.tongue, [0, 0.85, 3.1], 0.2, 5, 14));
        pieces.push(ell(2.2, 0.22, 0.5, FACE.lip, [0, 0.45, 3.0], 0.25, 4, 16));
      } else {
        pieces.push(ell(2.45, 1.0, 1.75, FACE.muzzle, [0, 1.2, 1.65], 0, 8, 20));
        pieces.push(tube({ rings: 14, segments: 5, path: (t) => {
          const x = -1.75 + 3.5 * t, e = (x / 1.75) ** 2;
          return { x, y: 1.55 + 0.28 * e, z: 3.32 - 0.75 * e };
        }, radius: () => 0.085, colorFn: () => FACE.mouth }));
      }
      pieces.push(ell(0.58, 0.58, 1.1, SKIN, [0, 3.75, 3.15], 0.32, 6, 14));
      for (const s of [-1, 1]) {
        pieces.push(ell(0.32, 0.75, 0.55, SKIN, [s * 2.95, 3.6, -0.3], 0, 6, 10));
        if (shut) {
          pieces.push(ell(EYE.r * 1.03, EYE.r * 1.03, EYE.r * 1.03, SKIN, [s * EYE.x, EYE.y, EYE.z], 0, 8, 16));
          pieces.push(ell(EYE.r * 0.9, 0.08, 0.12, FACE.lash, [s * EYE.x, EYE.y - 0.1, EYE.z + EYE.r * 0.97], 0.25, 3, 12));
        } else {
          const glow = spin({ profile: [[0, -EYE.r], [0.5, -EYE.r * 0.87], [0.87, -EYE.r * 0.5], [1, 0], [0.87, EYE.r * 0.5], [0.5, EYE.r * 0.87], [0, EYE.r]], segments: 16, color: FACE.eye, emissive: 1, sx: EYE.r, sz: EYE.r });
          pieces.push(moved(glow, s * EYE.x, EYE.y, EYE.z));
        }
        for (let i = 0; i < HAIR_M.length - 1; i++) {
          const [z0, y0] = HAIR_M[i], [z1, y1] = HAIR_M[i + 1];
          pieces.push(tube({ rings: 4, segments: 5, path: (t) => {
            const z = z0 + (z1 - z0) * t;
            return { x: s * (2.98 * Math.sqrt(Math.max(0, 1 - (z / 2.68) ** 2)) + 0.06), y: y0 + (y1 - y0) * t, z };
          }, radius: () => 0.11, colorFn: () => HAIR }));
        }
      }
      geo = BL.heroBody.scaled(merge(...pieces), u);
      geo.smooth = true;
      headCache.set(key, geo);
    }
    return geo;
  };
  const DENIM = { blue: "#3f78d1", dark: "#2b5aa6", fray: "#9cbcf0", band: "#24467f" };
  const SHORTS = { belt: 2.35, band: 0.45, hem: -2.75, fray: 0.3 };
  const skinTone = (c, skin) => {
    const k = c.map((v, i) => v / Math.max(1, skin[i]));
    return Math.max(...k) - Math.min(...k) < 0.08 ? (k[0] + k[1] + k[2]) / 3 : 0;
  };
  const centre = (g, f) => {
    const c = [0, 0, 0];
    for (const i of f.i) for (let a = 0; a < 3; a++) c[a] += g.verts[3 * i + a] / f.i.length;
    return c;
  };
  const paint = (g, skin, u, pick) => {
    for (const f of g.faces) {
      const tone = skinTone(f.color, skin), [x, y, z] = centre(g, f).map((v) => v / u);
      const want = pick(x, y, z);
      f.color = want ? hexToRgb(want).map((v) => Math.min(255, Math.round(v * (tone || 1)))) : tone ? f.color : skin;
    }
  };
  const near = (g, u, test) => {
    let best = -Infinity;
    for (let i = 0; i < g.verts.length; i += 3) {
      const x = g.verts[i] / u, y = g.verts[i + 1] / u, z = g.verts[i + 2] / u;
      const v = test(x, y, z);
      if (v > best) best = v;
    }
    return best;
  };
  const NECK_Z = -0.35;
  const jewels = (torso, u) => {
    const beads = [], stones = [], r = 0.42, step = 2.2 * r, gold = "#ffe066";
    const front = (x, y) => near(torso, u, (vx, vy, vz) => Math.abs(vx - x) < 1.1 && Math.abs(vy - y) < 0.9 ? vz : -Infinity);
    const loop = (low, high, X, Z, gems, pendant, tint = () => gold) => {
      const a0 = 0.75, ring = (a) => [X * Math.cos(a), high, NECK_Z + Z * Math.sin(a)];
      const [sx, , sz] = ring(a0), path = [];
      for (let i = 0; i <= 20; i++) {
        const s = i / 20, x = sx * s, y = low + (high - low) * s ** 0.85, z = s < 1 ? front(x, y) + 0.75 * r : sz;
        path.push([x, y, Math.max(z, sz * s)]);
      }
      for (let i = 1; i < 30; i++) path.push(ring(a0 - (Math.PI + 2 * a0) * i / 30));
      for (let i = 20; i >= 0; i--) path.push([-path[i][0], path[i][1], path[i][2]]);
      const lengths = [0];
      for (let i = 1; i < path.length; i++) lengths.push(lengths[i - 1] + Math.hypot(...path[i].map((v, j) => v - path[i - 1][j])));
      const total = Math.round(lengths[lengths.length - 1] / step), each = lengths[lengths.length - 1] / total;
      for (let k = 0, i = 1; k < total; k++) {
        const d = k * each;
        while (lengths[i] < d) i++;
        const f = (d - lengths[i - 1]) / (lengths[i] - lengths[i - 1]), [x, y, z] = path[i - 1].map((v, j) => v + (path[i][j] - v) * f);
        const gem = gems[Math.min(k, total - k)];
        if (k === 0 && pendant) stones.push(moved(hexStone(0.8, pendant), x, y - 0.55, z + 0.1));
        else if (gem) stones.push(moved(hexStone(gem[1], gem[0]), x, y, z - 0.5 * r));
        else beads.push(moved(bead(r, tint(Math.min(k, total - k))), x, y, z));
      }
    };
    loop(5.6, 9.45, 2.55, 2.4, { 2: ["#2f62d6", 0.48], 4: ["#2e9a5a", 0.38] }, null);
    loop(4.7, 9.65, 2.95, 2.75, { 3: ["#e0559a", 0.45] }, "#6a3fc0");
    loop(3.7, 9.85, 3.35, 3.1, { 3: ["#8b3fe0", 0.5], 6: ["#b06cff", 0.45], 9: ["#8b3fe0", 0.5], 12: ["#b06cff", 0.42] }, "#9b4dff", (n) => n % 2 ? "#7b3fc4" : gold);
    const smooth = (geo) => { geo.smooth = true; return geo; };
    return [smooth(BL.heroBody.scaled(merge(...beads), u)), BL.heroBody.scaled(merge(...stones), u)];
  };
  const weld = (g) => {
    const at = new Map(), verts = [], remap = [];
    for (let i = 0; i < g.verts.length; i += 3) {
      const key = `${g.verts[i].toFixed(4)},${g.verts[i + 1].toFixed(4)},${g.verts[i + 2].toFixed(4)}`;
      let n = at.get(key);
      if (n === undefined) { n = verts.length / 3; at.set(key, n); verts.push(g.verts[i], g.verts[i + 1], g.verts[i + 2]); }
      remap.push(n);
    }
    g.verts = verts;
    for (const f of g.faces) f.i = f.i.map((i) => remap[i]);
    g.smooth = true;
    return g;
  };
  const tear = (n, salt) => ((Math.imul(n + 11, 73856093) ^ Math.imul(salt + 7, 19349663)) >>> 0) % 997;
  const rip = (g, skin, u) => {
    const H = SHORTS.hem, foot = g.foot;
    g.faces.forEach((f, n) => {
      if (n >= foot) return;
      const [, y] = centre(g, f).map((v) => v / u), t = tear(n, 3), cut = H - (t % 4) * 0.28, tone = skinTone(f.color, skin) || 1;
      const want = y > cut + 0.55 && t % 9 === 0 ? null : y > cut ? (t % 3 ? DENIM.blue : DENIM.dark) : y > cut - 0.22 ? DENIM.fray : null;
      f.color = want ? hexToRgb(want).map((v) => Math.min(255, Math.round(v * tone))) : skin.map((v) => Math.round(v * tone));
    });
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < g.verts.length; i += 3) if (Math.abs(g.verts[i + 1] / u - H) < 0.45) {
      x0 = Math.min(x0, g.verts[i]); x1 = Math.max(x1, g.verts[i]); z0 = Math.min(z0, g.verts[i + 2]); z1 = Math.max(z1, g.verts[i + 2]);
    }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rx = (x1 - x0) / 2, rz = (z1 - z0) / 2, N = 11, before = g.faces.length;
    const at = (a, y, out) => [cx + Math.cos(a) * rx * out, y * u, cz + Math.sin(a) * rz * out];
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2, da = Math.PI * 2 / N, t = tear(i, 17), len = 0.5 + (t % 5) * 0.19, lean = ((t >> 3) % 3 - 1) * 0.45 * da;
      BL.heroBody.both(g, [at(a - 0.55 * da, H + 0.12, 1.04), at(a + lean, H - len, 1.1), at(a + 0.55 * da, H + 0.12, 1.04)], t % 2 ? DENIM.blue : DENIM.dark, DENIM.fray);
    }
    const shards = g.faces.splice(before);
    g.faces.splice(foot, 0, ...shards);
    g.foot += shards.length;
    g.toes += shards.length;
  };
  const BELLY = { mid: 3.6, half: 2.9, push: 0.62 };
  const buildBody = (k) => {
    const body = BL.bodyFrameV2.build(k), u = k.u, skin = hexToRgb(k.traits.skin);
    const t = body.torso, v = t.verts;
    const deep = near(t, u, (x, y, z) => z);
    for (let i = 0; i < v.length; i += 3) {
      const y = v[i + 1] / u, z = v[i + 2] / u, d = (y - BELLY.mid) / BELLY.half;
      if (z > 0 && Math.abs(d) < 1) {
        const bump = Math.cos(d * Math.PI / 2) ** 2;
        v[i + 2] += BELLY.push * bump * deep * (z / deep) ** 1.5 * u;
        v[i] *= 1 + 0.08 * bump;
      }
    }
    const gold = String(hexToRgb("#ef9f24")), drop = (f) => { f.i = [f.i[0], f.i[2], f.i[0]]; };
    t.faces.forEach((f, i) => {
      if (i < t.fringe ? !skinTone(f.color, skin) : i < t.belt) drop(f);
      else if (i >= t.belt && i < t.flap && String(f.color) !== gold) f.color = hexToRgb(DENIM.band);
      else if (i >= t.flap) f.color = hexToRgb(i % 2 ? DENIM.dark : DENIM.blue);
    });
    paint({ verts: v, faces: t.faces.slice(0, t.fringe) }, skin, u, (x, y) => y < SHORTS.belt - SHORTS.band ? DENIM.blue : y < SHORTS.belt ? DENIM.band : null);
    for (const g of [body.leg, body.legL]) rip(g, skin, u);
    for (const g of new Set([body.arm, body.armL, body.forearm, body.forearmL].filter(Boolean))) weld(paint(g, skin, u, () => null) || g);
    const [beads, stones] = jewels(t, u);
    addChild(k.parts.torso, createNode({ geometry: beads }), createNode({ geometry: stones }));
    addChild(k.parts.armL, createNode({ geometry: tattoo(body.armL || body.arm, u) }));
    body.portrait = body.headOpen = headGeometry(u, false);
    body.headClosed = headGeometry(u, true);
    return body;
  };
  BL.characters.add({
    handle: "HomerHodl",
    joined: 1791072000,
    lastCommit: 1791072000,
    look: { frame: 2, build: "normal", height: 1.14, bald: true, hairless: true, noBrow: true, face: "none", skin: SKIN, hair: HAIR, fur: DENIM.blue },
    voice: {
      poke: "D'oh!",
      idle: ["Mmm... bananas.", "Woohoo! Number go up!", "Mmm... sats.", "Why you little... fee spike!", "D'oh! Sold the bottom.", "Duff and HODL, the Ooga way."]
    },
    dress: {
      model: buildBody,
      gear(k) {
        k.parts.gunBody.geometry = makeupGunGeometry(k.h);
        for (const round of k.parts.gunBananas) removeChild(k.parts.gun, round);
        k.parts.gunBananas.length = 0;
      },
      club: (k) => ({ default: stickGeometry(k.h, "#232327"), rest: { x: 0, z: 0 } }),
      hatNodes(k) {
        const s = k.h * CROWN_FIT.scale, y = CROWN_FIT.foot * k.u - CROWN.foot * s;
        addChild(k.parts.head, createNode({ position: { x: 0, y, z: 0 }, scale: { x: s, y: s, z: s }, geometry: crownGeometry() }));
        addChild(k.parts.head, createNode({ position: { x: 0, y, z: 0 }, scale: { x: s, y: s, z: s }, geometry: crownGemsGeometry() }));
      }
    }
  });
})();
