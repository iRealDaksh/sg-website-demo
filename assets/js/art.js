/* =========================================================================
   Product art.
   1. If a product has a real photo for the view (product.photos[key]), show it.
   2. Otherwise draw a clean SVG render of the clear box: empty, or filled
      with a chosen sweet/snack. The SVG also sits under every photo as a
      fallback, so a missing image file never leaves a broken box.
   ========================================================================= */
const Art = (() => {
  let uid = 0;

  function rng(seed) {
    let s = 0;
    for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) | 0;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, a) => a[Math.floor(r() * a.length)];

  /* ---------- Lid colours (most boxes are clear) ---------- */
  const LIDS = {
    clear: { base: "rgba(255,255,255,.22)", dark: "#8ea3aa", name: "Clear" },
    natural: { base: "rgba(250,250,246,.78)", dark: "#b9bdb5", name: "Natural white" },
  };

  /* ---------- Shapes (viewBox 0 0 400 400, base at y=330) ---------- */
  // Box in a front-above view: front face + top face seen through a clear lid.
  const box = (w, h, d, k, x = {}) => {
    const X = 200 - w / 2, yb = 330, yt = yb - h, yk = yt - d, t = x.taper || 0;
    return {
      kind: "box", X, w, h, d, k, t, yb, yt, yk, ...x,
      sil: `M${X + t},${yb}L${X},${yt}L${X + k},${yk}H${X + w - k}L${X + w},${yt}L${X + w - t},${yb}Z`,
      top: `M${X},${yt}L${X + k},${yk}H${X + w - k}L${X + w},${yt}Z`,
      front: `M${X + t},${yb}L${X},${yt}H${X + w}L${X + w - t},${yb}Z`,
    };
  };
  const cyl = (w, h, ry) => {
    const X = 200 - w / 2, yb = 330, yt = yb - h;
    return {
      kind: "cyl", X, w, h, ry, yb, yt, yk: yt - ry,
      sil: `M${X},${yt}A${w / 2},${ry} 0 0 1 ${X + w},${yt}V${yb}A${w / 2},${ry} 0 0 1 ${X},${yb}Z`,
    };
  };
  const SHAPES = {
    cube:          () => box(196, 178, 56, 30),
    "square-low":  () => box(236, 136, 76, 36),
    "box-tall":    () => box(272, 150, 72, 38),
    "box-long":    () => box(304, 118, 54, 30),
    "box-flat":    () => box(304, 62, 84, 32),
    slim:          () => box(320, 42, 46, 20),
    tray:          () => box(292, 52, 156, 42),
    diamond:       () => box(292, 64, 140, 42, { diamond: true }),
    combo:         () => box(320, 136, 62, 30, { dividers: 3 }),
    "v-box":       () => box(214, 168, 64, 32, { taper: 22, dome: true }),
    "insert-round":  () => box(292, 40, 150, 40, { gold: "round" }),
    "insert-square": () => box(292, 40, 150, 40, { gold: "square" }),
    "can-jar":     () => cyl(196, 196, 26),
    "pp-jar":      () => cyl(218, 176, 30),
  };

  /* ---------- Contents ---------- */
  const almond = (r, s = 1) => `<g transform="rotate(${r() * 360}) scale(${s})"><ellipse rx="12" ry="7" fill="${pick(r, ["#9c6534", "#a66d3a", "#8e5a2d"])}" stroke="#5e3718" stroke-width="1"/><path d="M-7,-2Q0,-5 7,-2" stroke="#c48a56" stroke-width="1.3" fill="none"/></g>`;
  const cashew = (r, s = 1) => `<path transform="rotate(${r() * 360}) scale(${s})" d="M-12,-2C-12,-10 6,-12 11,-4C13,0 10,6 6,5C3,4 4,-1 0,-2C-4,-3 -6,3 -9,4C-12,5 -12,1 -12,-2Z" fill="${pick(r, ["#efd8ad", "#f3dfb8", "#e8cc98"])}" stroke="#c09862" stroke-width="1"/>`;
  const FILLS = {
    cookies: { name: "Cookies", base: "#b07c43", sx: 40, sy: 26,
      item: (r) => { let d = ""; for (let i = 0; i < 4; i++) d += `<circle cx="${(r() - 0.5) * 22}" cy="${(r() - 0.5) * 22}" r="${1.8 + r() * 1.6}" fill="${pick(r, ["#4a2a16", "#6f8f3a", "#f2e6cc"])}"/>`; return `<g><circle r="20" fill="${pick(r, ["#d9a866", "#d29c58", "#ddb172"])}" stroke="#a9733a" stroke-width="1.3"/>${d}</g>`; } },
    katli: { name: "Kaju Katli", base: "#b9a77a", sx: 31, sy: 23, tight: true,
      item: (r) => `<g><rect x="-14" y="-10" width="28" height="20" rx="1.5" fill="${pick(r, ["#dfe2e5", "#d6d9dc", "#e6e8ea"])}" stroke="#a9aeb3" stroke-width=".8"/><path d="M-9,-4l6,1M2,3l7,-2M-6,5l4,-1" stroke="#b9bec3" stroke-width=".8"/></g>` },
    laddoo: { name: "Motichoor Laddoo", base: "#7a5214", sx: 33, sy: 31, tight: true,
      item: (r) => `<g><circle r="14.5" fill="${pick(r, ["#f3a32c", "#f0a028", "#f5ab36"])}"/><circle r="14.5" fill="none" stroke="#d98a17" stroke-width="1"/><circle cx="-5" cy="-5" r="4" fill="#fff" opacity=".28"/><path d="M-2,2l5,-2M3,-6l3,3" stroke="#f7e7b5" stroke-width="1.6" stroke-linecap="round"/><path d="M4,5l3,-3" stroke="#7aa83f" stroke-width="1.6" stroke-linecap="round"/></g>` },
    drylad: { name: "Dry Fruit Laddoo", base: "#3e2a1b", sx: 33, sy: 31, tight: true,
      item: (r) => `<g><circle r="14.5" fill="${pick(r, ["#b9a17f", "#b09676", "#c0a988"])}"/><circle cx="-4" cy="3" r="1.4" fill="#7a5a3a"/><circle cx="6" cy="5" r="1.2" fill="#7a5a3a"/><ellipse rx="6" ry="3.4" transform="rotate(${-30 + r() * 60})" fill="#a8673a" stroke="#6e3f1e" stroke-width=".7"/></g>` },
    bhakarwadi: { name: "Bhakarwadi", base: "#9c5a24", sx: 25, sy: 21,
      item: () => `<g><circle r="12" fill="#d48d48" stroke="#9b5a22" stroke-width="1"/><path d="M0,0m-1,0a1,1 0 1,1 2,0a3,3 0 1,1 -5,0a5,5 0 1,1 9,0a7,7 0 1,1 -13,0" stroke="#6b3a1a" stroke-width="1.6" fill="none"/></g>` },
    namkeen: { name: "Namkeen", base: "#c98a2b", sx: 14, sy: 8,
      item: (r) => `<path transform="rotate(${r() * 180})" d="M-8,0q4,-4 8,0t8,0" stroke="${pick(r, ["#e9b85a", "#f0c46a", "#dba446"])}" stroke-width="2.6" fill="none" stroke-linecap="round"/>` },
    mix: { name: "Trail Mix", base: "#cbb68c", sx: 15, sy: 11,
      item: (r) => { const t = r(); if (t < 0.22) return almond(r, 0.8); if (t < 0.4) return cashew(r, 0.75);
        if (t < 0.6) return `<ellipse transform="rotate(${r() * 180})" rx="6" ry="2.8" fill="#6f8f3a"/>`;
        if (t < 0.78) return `<circle r="4.6" fill="${pick(r, ["#b3263a", "#5a2d20", "#3b2a6b"])}"/>`;
        return `<ellipse transform="rotate(${r() * 180})" rx="5" ry="2.2" fill="#efe4c8" stroke="#cdbd96" stroke-width=".6"/>`; } },
    almonds: { name: "Almonds", base: "#7a4a26", sx: 22, sy: 12, item: (r) => almond(r) },
    cashews: { name: "Cashews", base: "#d6b585", sx: 21, sy: 13, item: (r) => cashew(r) },
    pista: { name: "Pistachios", base: "#b9ad8a", sx: 18, sy: 12,
      item: (r) => `<g transform="rotate(${r() * 360})"><ellipse rx="9.5" ry="7" fill="#e9dcbc" stroke="#b9a77c" stroke-width="1"/><ellipse rx="5" ry="3.6" cx="1" fill="${pick(r, ["#8dbb4c", "#7aa83f", "#9cc45c"])}"/></g>` },
    raisins: { name: "Raisins", base: "#4a2418", sx: 12, sy: 9,
      item: (r) => `<ellipse transform="rotate(${r() * 360})" rx="6.5" ry="4.5" fill="${pick(r, ["#6b3a2a", "#7d4632", "#5a2d20", "#8a5a2a"])}"/>` },
    candy: { name: "Candies", base: "#efe4ea", sx: 17, sy: 15,
      item: (r) => `<g><circle r="8.5" fill="${pick(r, ["#e63946", "#f4a261", "#2a9d8f", "#e9c46a", "#3a86ff", "#ff6fa5", "#8ac926"])}"/><circle r="2.8" cx="-3" cy="-3" fill="#fff" opacity=".65"/></g>` },
    chocolate: { name: "Chocolates", base: "#2e1a10", sx: 25, sy: 18,
      item: (r) => { const foil = r() < 0.3; return `<g transform="rotate(${(r() - 0.5) * 20})"><rect x="-11" y="-8" width="22" height="16" rx="3" fill="${foil ? "#d4a83a" : "#5b3421"}"/><rect x="-7" y="-4.5" width="14" height="9" rx="2" fill="none" stroke="${foil ? "#f2d27a" : "#7a4a30"}" stroke-width="1.2"/></g>`; } },
    panjiri: { name: "Panjiri", base: "#cdb48c", sx: 9, sy: 8,
      item: (r) => (r() < 0.1 ? (r() < 0.5 ? almond(r, 0.7) : cashew(r, 0.65)) : `<circle r="${1 + r() * 1.3}" fill="${pick(r, ["#e7d4b0", "#b89a6c", "#f1e3c4"])}"/>`) },
    chikki: { name: "Peanut Chikki", base: "#8f5419", sx: 12, sy: 9,
      item: (r) => `<ellipse transform="rotate(${r() * 180})" rx="6" ry="4.2" fill="${pick(r, ["#e6be82", "#ecc994", "#ddb070"])}" stroke="#b88544" stroke-width=".6"/>` },
    cake: { name: "Dry Fruit Cake", base: "#a8652b", sx: 15, sy: 12,
      item: (r) => `<ellipse transform="rotate(${r() * 180})" rx="5.5" ry="2.6" fill="#f0d9a8" stroke="#c9a46a" stroke-width=".5"/>` },
  };

  function contents(key, s, r) {
    const f = FILLS[key];
    let items = "";
    if (f.item) {
      const j = f.tight ? 0.08 : 0.5;
      const x1 = s.X - 10, x2 = s.X + s.w + 14, y1 = s.yk - 10, y2 = s.yb + 14;
      let row = 0;
      for (let y = y1; y < y2; y += f.sy, row++)
        for (let x = x1 + (row % 2 && !f.tight ? f.sx / 2 : 0); x < x2; x += f.sx)
          items += `<g transform="translate(${(x + (r() - 0.5) * f.sx * j).toFixed(1)},${(y + (r() - 0.5) * f.sy * j).toFixed(1)})">${f.item(r)}</g>`;
    }
    return `<rect width="400" height="400" fill="${f.base}"/>${items}`;
  }

  function svg(shape, o = {}) {
    const s = (SHAPES[shape] || SHAPES["square-low"])();
    const n = ++uid, cid = `c${n}`, gid = `g${n}`;
    const r = rng(`${shape}-${o.fill}-${o.seed || ""}`);
    const lid = LIDS[o.lid] || LIDS.clear;
    const edge = "#8ea3aa";
    let out = `<ellipse cx="200" cy="${s.yb + 8}" rx="${s.w / 2 + 16}" ry="12" fill="#000" opacity=".10"/>`;
    out += `<path d="${s.sil}" fill="#e3eef1" fill-opacity=".38"/>`;

    if (s.gold) { // gold cavity insert tray
      const { X, w, k, yt, yk } = s;
      let cav = "";
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const v = (i + 0.5) / 4, y = yk + v * (yt - yk), xl = X + k * (1 - v), xr = X + w - k * (1 - v), x = xl + ((j + 0.5) / 4) * (xr - xl);
        const rx = (xr - xl) / 9.5, ry = (yt - yk) / 10.5;
        cav += s.gold === "round"
          ? `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#b8912c" stroke="#f3dc8f" stroke-width="1.5"/><ellipse cx="${x}" cy="${y + 2}" rx="${rx * 0.55}" ry="${ry * 0.5}" fill="#d9b85a"/>`
          : `<rect x="${x - rx}" y="${y - ry}" width="${rx * 2}" height="${ry * 2}" rx="3" fill="#b8912c" stroke="#f3dc8f" stroke-width="1.5"/><rect x="${x - rx * 0.45}" y="${y - ry * 0.4}" width="${rx * 0.9}" height="${ry * 0.8}" fill="none" stroke="#f3dc8f" stroke-width="1"/>`;
      }
      out += `<path d="${s.sil}" fill="#d4b14e"/><path d="${s.top}" fill="#e2c46a"/>${cav}`;
    }
    if (o.fill) out += `<g clip-path="url(#${cid})">${contents(o.fill, s, r)}</g>`;

    if (s.kind === "box") {
      const { X, w, k, t, yb, yt, yk } = s;
      if (!o.fill) // hidden back edges give the empty box its depth
        out += `<path d="M${X + k},${yk}V${yb - s.d}M${X + w - k},${yk}V${yb - s.d}M${X + k},${yb - s.d}H${X + w - k}M${X + t},${yb}L${X + k},${yb - s.d}M${X + w - t},${yb}L${X + w - k},${yb - s.d}" stroke="#9fb3b9" stroke-width="1.3" fill="none" opacity=".75"/>`;
      if (s.dividers) for (let i = 1; i < s.dividers; i++) {
        const fx = X + (w * i) / s.dividers, bx = X + k + ((w - 2 * k) * i) / s.dividers;
        out += `<path d="M${fx},${yb}V${yt}L${bx},${yk}" stroke="#fff" stroke-opacity=".7" stroke-width="2.5" fill="none"/><path d="M${fx},${yb}V${yt}L${bx},${yk}" stroke="${edge}" stroke-width="1" fill="none"/>`;
      }
      out += `<path d="${s.top}" fill="#fff" fill-opacity="${o.fill ? 0.16 : 0.3}"/>`;
      if (s.diamond) {
        let d = "";
        for (let i = -8; i <= 8; i++) d += `M${200 + i * 30 - 160},${yt + 10}l160,${-(s.d + 20)}M${200 + i * 30 + 160},${yt + 10}l-160,${-(s.d + 20)}`;
        out += `<g clip-path="url(#t${n})"><path d="${d}" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/><path d="${d}" stroke="${edge}" stroke-opacity=".35" stroke-width=".8" transform="translate(1.5,0)"/></g>`;
      }
      if (s.dome) out += `<path d="M${X + k + 22},${yt - 8}L${X + k + 34},${yk - 16}H${X + w - k - 34}L${X + w - k - 22},${yt - 8}Z" fill="#fff" fill-opacity=".35" stroke="${edge}" stroke-width="1.4"/>`;
      out += `<path d="${s.front}" fill="url(#${gid})"/>`;
      const L = Math.min(24, s.h * 0.32);
      out += `<path d="M${X - 3},${yt}H${X + w + 3}V${yt + L}H${X - 3}Z" fill="${lid.base}" stroke="${edge}" stroke-width="1.4"/>`;
      out += `<path d="${s.sil}" fill="none" stroke="${edge}" stroke-width="2"/><path d="M${X - 3},${yt}L${X + k},${yk}H${X + w - k}L${X + w + 3},${yt}" fill="none" stroke="${edge}" stroke-width="2"/>`;
      out += `<path d="M${X + 14},${yt + L + 10}V${yb - 12}" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity="${s.h > 80 ? 0.5 : 0}"/>`;
      out += `<path d="M${X + k + 16},${yk + 8}L${X + k + 60},${yk + 8}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/>`;
      out += `<defs><clipPath id="${cid}"><path d="${s.sil}"/></clipPath><clipPath id="t${n}"><path d="${s.top}"/></clipPath></defs>`;
    } else {
      const { X, w, ry, yb, yt } = s;
      if (!o.fill) out += `<path d="M${X + 6},${yb}A${w / 2 - 6},${ry - 4} 0 0 1 ${X + w - 6},${yb}" stroke="#9fb3b9" stroke-width="1.3" fill="none"/>`;
      out += `<path d="${s.sil}" fill="url(#${gid})"/>`;
      out += `<path d="${s.sil}" fill="none" stroke="${edge}" stroke-width="2"/>`;
      const ly = yt - 6;
      out += `<path d="M${X - 5},${ly}V${ly + 22}A${w / 2 + 5},${ry + 2} 0 0 0 ${X + w + 5},${ly + 22}V${ly}Z" fill="${lid.base}" stroke="${lid.dark}" stroke-width="1.5"/>`;
      out += `<ellipse cx="200" cy="${ly}" rx="${w / 2 + 5}" ry="${ry + 2}" fill="${lid.base}" stroke="${lid.dark}" stroke-width="1.5"/><ellipse cx="200" cy="${ly}" rx="${w / 2 - 22}" ry="${ry - 9}" fill="none" stroke="${lid.dark}" stroke-opacity=".5"/>`;
      out += `<path d="M${X + 16},${yt + 34}V${yb - 10}" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".5"/>`;
      out += `<defs><clipPath id="${cid}"><path d="${s.sil}"/></clipPath></defs>`;
    }
    return `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${o.label || "Clear box"}">
  <defs><linearGradient id="${gid}" x1="0" x2="1">
    <stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".12" stop-color="#fff" stop-opacity=".1"/>
    <stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset=".9" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#fff" stop-opacity=".4"/>
  </linearGradient></defs>${out}</svg>`;
  }

  /** Product image: real photo if one is set (with SVG underneath as fallback). */
  function product(p, o = {}) {
    const key = o.fill || "empty";
    const label = p.name + (o.fill ? ` with ${FILLS[o.fill].name}` : " (empty)");
    const art = svg(p.shape, { fill: o.fill, lid: o.lid || p.lids[0], seed: p.id, label });
    const photo = p.photos && p.photos[key];
    if (!photo) return art;
    return `<div class="ph">${art}<img src="${photo}" alt="${label}" loading="lazy" onerror="this.remove()"></div>`;
  }

  return { svg, product, FILLS, LIDS, SHAPES };
})();
