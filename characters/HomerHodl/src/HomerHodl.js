(() => {
  "use strict";
  const BL = window.BL;
  const { geometry, pushVert, face, box, tube, merge, forward, moved, turnedX, turnedY, cached, makeVox } = BL.models;
  const { createNode, addChild, removeChild } = BL.scene;
  const { hexToRgb } = BL.math;
  const spin = ({ profile, segments, color, emissive = 0 }) => {
    const geo = geometry(), rgb = hexToRgb(color);
    const rings = profile.map(([r, y]) => {
      if (r === 0) return pushVert(geo, 0, y, 0);
      const ring = [];
      for (let s = 0; s < segments; s++) ring.push(pushVert(geo, Math.cos(s / segments * Math.PI * 2) * r, y, Math.sin(s / segments * Math.PI * 2) * r));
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
  const TATTOO = {
    text: "secp256k1", ink: "#1f2a44", top: -0.62, bottom: -4.62, tall: 1.25, lift: 0.03, wide: 5,
    side: [[1.25, 0.95], [0.8, 1.3], [-0.72, 1.4], [-1.68, 1.55], [-3.48, 1.45], [-4.8, 1.3]],
    glyphs: {
      s: "...../...../.####/#..../.###./....#/####./...../.....",
      e: "...../...../.###./#...#/#####/#..../.###./...../.....",
      c: "...../...../.####/#..../#..../#..../.####/...../.....",
      p: "...../...../####./#...#/#...#/####./#..../#..../#....",
      2: ".###./#...#/....#/...#./..#../.#.../#####/...../.....",
      5: "#####/#..../####./....#/....#/#...#/.###./...../.....",
      6: "..##./.#.../#..../####./#...#/#...#/.###./...../.....",
      k: "#..../#..../#..#./#.#../##.../#.#../#..#./...../.....",
      1: "..#../.##../..#../..#../..#../..#../.###./...../....."
    }
  };
  const sideAt = (y) => {
    const s = TATTOO.side;
    for (let i = 1; i < s.length; i++) if (y >= s[i][0]) return s[i - 1][1] + (s[i][1] - s[i - 1][1]) * (s[i - 1][0] - y) / (s[i - 1][0] - s[i][0]);
    return s[s.length - 1][1];
  };
  const tattooCache = new Map();
  const tattooGeometry = (u) => {
    let geo = tattooCache.get(u);
    if (!geo) {
      geo = geometry();
      const { text, top, bottom, tall, lift, glyphs, wide, side } = TATTOO, step = wide + 1, p = (top - bottom) / (text.length * step - 1), q = tall * p;
      const cuts = side.map(([y]) => y).reverse();
      const quad = (y0, y1, z0, z1) => {
        const x0 = sideAt(y0) + lift, x1 = sideAt(y1) + lift;
        BL.heroBody.poly(geo, [[x0 * u, y0 * u, z0 * u], [x1 * u, y1 * u, z0 * u], [x1 * u, y1 * u, z1 * u], [x0 * u, y0 * u, z1 * u]], TATTOO.ink, [1, 0, 0]);
      };
      for (let g = 0; g < text.length; g++) glyphs[text[g]].split("/").forEach((row, r, rows) => {
        for (let c = 0; c < wide; c++) {
          if (row[c] !== "#" || row[c - 1] === "#") continue;
          let e = c;
          while (row[e + 1] === "#") e++;
          let y0 = bottom + (g * step + c) * p;
          const y1 = bottom + (g * step + e + 1) * p, z0 = (rows.length / 2 - r) * q, z1 = z0 - q;
          for (const y of cuts) if (y > y0 && y < y1) {
            quad(y0, y, z0, z1);
            y0 = y;
          }
          quad(y0, y1, z0, z1);
        }
      });
      tattooCache.set(u, geo);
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
  const hairGeometry = cached(() => {
    const pieces = [], M = [[-0.075, 0.15], [-0.095, 0.265], [-0.135, 0.185], [-0.175, 0.265], [-0.195, 0.15]];
    for (const s of [-1, 1]) for (let i = 0; i < M.length - 1; i++) {
      const [z0, y0] = M[i], [z1, y1] = M[i + 1];
      pieces.push(tube({ rings: 1, segments: 3, path: (t) => ({ x: s * 0.226, y: y0 + (y1 - y0) * t, z: z0 + (z1 - z0) * t }), radius: () => 0.008, colorFn: () => "#3a2614" }));
    }
    return merge(...pieces);
  });
  const jewelsCache = new Map();
  const jewelsGeometry = (h, belly) => {
    const key = `${h}/${belly}`;
    let jewels = jewelsCache.get(key);
    if (!jewels) {
      const beads = [], stones = [], r = 0.027 * h, step = 2.25 * r, W = 0.21 * h * belly, gold = "#ffe066";
      const front = (y) => (y - r < 0.1875 * h ? 0.1875 : 0.125) * h * belly + 0.8 * r;
      const strand = (low, high, gems) => {
        let walked = 0, k = 0, x0 = 0, y0 = low;
        for (let i = 1; i <= 40; i++) {
          const x1 = W * i / 40, y1 = low + (high - low) * (i / 40) ** 2, len = Math.hypot(x1 - x0, y1 - y0);
          for (; k * step <= walked + len; k++) {
            const f = (k * step - walked) / len, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f, gem = gems[k];
            for (const s of k ? [-1, 1] : [1]) {
              if (gem) stones.push(moved(hexStone(gem[1] * h, gem[0]), s * x, y, front(y) - 0.4 * r));
              else beads.push(moved(bead(r, gold), s * x, y, front(y)));
            }
          }
          walked += len;
          x0 = x1;
          y0 = y1;
        }
      };
      strand(0.27 * h, 0.48 * h, { 2: ["#2f62d6", 0.03], 4: ["#2e9a5a", 0.024] });
      strand(0.215 * h, 0.45 * h, { 3: ["#e0559a", 0.028] });
      stones.push(moved(hexStone(0.05 * h, "#6a3fc0"), 0, 0.146 * h, front(0.096 * h) - 0.4 * r));
      for (let x = -0.11 * h * belly; x <= 0.11 * h * belly + 1e-6; x += step) beads.push(moved(bead(r, gold), x, 0.475 * h, -front(0.475 * h)));
      const shoulderBeads = [];
      for (let i = 0; i < 4; i++) {
        const a = (i + 0.5) / 4 * 2 * Math.PI;
        shoulderBeads.push(moved(bead(0.025 * h, gold), Math.cos(a) * 0.085 * h, 0.014 * h, Math.sin(a) * 0.085 * h));
      }
      const smooth = (pieces) => {
        const geo = merge(...pieces);
        geo.smooth = true;
        return geo;
      };
      jewels = { beads: smooth(beads), stones: merge(...stones), shoulderBeads: smooth(shoulderBeads), shoulderStone: turnedX(hexStone(0.03 * h, "#e0559a"), -Math.PI / 2) };
      jewelsCache.set(key, jewels);
    }
    return jewels;
  };
  const PANTS = { blue: "#3f78d1", dark: "#2b5aa6", fray: "#9cbcf0", band: "#24467f" };
  const tear = (x, y, z) => ((Math.imul(x + 11, 73856093) ^ Math.imul(y + 7, 19349663) ^ Math.imul(z + 5, 83492791)) >>> 0) % 7;
  const pantsLeg = (k, side) => {
    const v = makeVox(), blue = k.color(PANTS.blue), fray = k.color(PANTS.fray), skin = k.P.skin;
    v.fill(0, 3, 0, 1, 0, 5, k.skinJ);
    v.set(side < 0 ? 3 : 0, 0, 6, skin);
    v.set(side < 0 ? 1 : 2, 0, 6, skin);
    for (let x = 0; x <= 3; x++) for (let z = 0; z <= 3; z++) {
      const hem = tear(x, side, z) < 4 ? 2 : 3;
      for (let y = 2; y <= 4; y++) v.set(x, y, z, y < hem ? skin : y === hem && tear(x, y, z + side) < 4 ? fray : blue);
    }
    v.set(side > 0 ? 1 : 2, 4, 3, skin);
    v.set(side > 0 ? 3 : 0, 3, 1, skin);
    return v;
  };
  BL.characters.add({
    handle: "HomerHodl",
    joined: 1791072000,
    lastCommit: 1791072000,
    look: { portrait: { min: [-1, -3, 0], max: [7, 7, 8] }, bald: true, noBrow: true, noPupils: true, face: "none", hatY: 10, skin: "#f2b630", hair: "#3a2614", fur: "#3f78d1" },
    voice: {
      poke: "D'oh!",
      idle: ["Mmm... bananas.", "Woohoo! Number go up!", "Mmm... sats.", "Why you little... fee spike!", "D'oh! Sold the bottom.", "Duff and HODL, the Ooga way."]
    },
    dress: {
      torso(k, v) {
        const blue = k.color(PANTS.blue), dark = k.color(PANTS.dark), fray = k.color(PANTS.fray);
        v.fill(1, 7, 4, 7, 1, 1, k.skinJ);
        v.fill(1, 7, 4, 7, 4, 4, k.skinJ);
        v.fill(0, 8, 0, 2, 0, 5, (x, y, z) => tear(x, y, z) === 0 ? dark : blue);
        v.fill(1, 7, 3, 3, 1, 4, k.color(PANTS.band));
        for (const [x, y, z] of [[2, 1, 5], [3, 1, 5], [6, 0, 5], [5, 1, 0], [0, 1, 2], [8, 2, 3]]) v.set(x, y, z, k.P.skin);
        k.loin = [blue, fray];
      },
      gear(k) {
        const b = k.traits.belly, jewels = jewelsGeometry(k.h, b), u = k.u;
        const body = createNode({ scale: { x: 1 / b, y: 1, z: 1 / b } });
        addChild(body, createNode({ geometry: jewels.beads }), createNode({ geometry: jewels.stones }));
        addChild(k.parts.torso, body);
        for (const arm of [k.parts.armL, k.parts.armR]) addChild(arm, createNode({ geometry: jewels.shoulderBeads }), createNode({ geometry: jewels.shoulderStone }));
        k.parts.legL.geometry = k.vg(pantsLeg(k, 1), { x: -2 * u, y: -5 * u, z: -2.5 * u });
        k.parts.legR.geometry = k.vg(pantsLeg(k, -1), { x: -2 * u, y: -5 * u, z: -2.5 * u });
        const tattoo = createNode({ geometry: tattooGeometry(u) });
        tattoo.forearm = 0;
        addChild(k.parts.armL, tattoo);
        k.parts.gunBody.geometry = makeupGunGeometry(k.h);
        for (const round of k.parts.gunBananas) removeChild(k.parts.gun, round);
        k.parts.gunBananas.length = 0;
      },
      club: (k) => ({ default: stickGeometry(k.h, "#232327"), rest: { x: 0, z: 0 } }),
      hatNodes(k) {
        const h = k.h;
        addChild(k.parts.head, createNode({ scale: { x: h, y: h, z: h }, geometry: crownGeometry() }));
        addChild(k.parts.head, createNode({ scale: { x: h, y: h, z: h }, geometry: crownGemsGeometry() }));
      },
      headgear(k) {
        addChild(k.parts.head, createNode({ scale: { x: k.h, y: k.h, z: k.h }, geometry: hairGeometry() }));
      },
      crown(k, v) {
        v.fill(0, 6, 6, 6, 0, 5, k.skinJ);
        v.fill(1, 5, 7, 7, 1, 4, k.skinJ);
      },
      eyes(k, v) {
        const eye = k.color("#fff6c8");
        k.headEmissive = { [eye]: 1 };
        for (const x0 of [0, 4]) for (let dx = 0; dx <= 2; dx++) for (let y = 2; y <= 4; y++) {
          v.set(x0 + dx, y, 5, eye);
          k.eyeCells.push([x0 + dx, y]);
        }
        return true;
      },
      mark(k, v) {
        const P = k.P, muzzle = k.color("#dba236"), dark = k.color("#3a0d0a"), tongue = k.color("#d4505c");
        const cut = (x0, x1, y, z) => { for (let x = x0; x <= x1; x++) v.del(x, y, z); };
        cut(1, 5, 1, 6);
        v.fill(1, 5, -3, 0, 5, 7, muzzle);
        v.fill(0, 0, -1, 0, 5, 6, muzzle);
        v.fill(6, 6, -1, 0, 5, 6, muzzle);
        for (const x of [1, 5]) for (const z of [6, 7]) v.del(x, -3, z);
        cut(1, 5, -1, 7);
        cut(2, 4, -2, 7);
        v.fill(2, 4, -1, -1, 6, 6, P.white);
        v.set(1, -1, 6, dark);
        v.set(5, -1, 6, dark);
        v.fill(2, 4, -2, -2, 6, 6, tongue);
        v.fill(3, 3, 2, 2, 6, 7, P.nose);
      }
    }
  });
})();
