import { clamp, fade, hash, noise, peaks, ramp, rnd, smooth } from '../stage'
import { TAU, buildings, clouds, clump, disc, drift, line, lightWindows, mist, moon, pick, pines, rect, reflect, rising, roomy, sprite, stars, type Scene } from './shared'

const foliage = (dark: boolean): number[][] => [
    pick(dark, ['#a83f2b', '#e0643f', '#ff9a66'], ['#a8321c', '#cf5633', '#ea8a62']),
    pick(dark, ['#b5641f', '#ee9338', '#ffc36b'], ['#b85c08', '#dd8427', '#f0ae5f']),
    pick(dark, ['#a98322', '#e6bd45', '#ffe48c'], ['#a67a06', '#cfa02a', '#e6c565'])
]

export const valley: Scene = { name: 'Foggy valley', make: (g, dark) => {
    const sun = pick(dark, ['#ff9d6b', '#ffcb8a', '#ffecc0'], ['#f59468', '#fabd80', '#fddcae'])
    const pale = pick(dark, ['#8b8fa6', '#dcd8dc'], ['#d9d6e2', '#ece6e6'], 6)
    const ridges = [pick(dark, ['#4a4d70', '#666a8f'], ['#d6d4e6', '#c6c4dc']), pick(dark, ['#4f4460', '#75617a'], ['#cdbccb', '#b9a5b8']), pick(dark, ['#553c44', '#855a55'], ['#cfa596', '#ddbbaa']), pick(dark, ['#4c3a30', '#82603f'], ['#b98f68', '#d0ad86'])]
    const trees = foliage(dark), feather = ramp([dark ? '#d5cfdd' : '#55506b'], 1)[0]
    const lines = [0.3, 0.2, 0.12, 0.04].map((low, i) => (x: number): number => (i < 2 ? g.roof(x) : g.ground) * (low + (0.6 - i * 0.12) * noise(x / (230 - i * 26), 601 + i * 7)))
    const sx = g.W * 0.7, sr = Math.min(g.ground * 0.16, 36)
    g.still(() => {
        disc(g, sx, g.H - Math.min(lines[0](sx), g.roof(sx) - sr) - sr * 0.35, sr, (_u, v, c, r) => g.shade(sun, 0.7 - v * 0.3, c, r), '#')
        lines.forEach((top, i) => {
            g.hills(top, (d, _x, c, r, tall) => {
                const sunk = d / Math.max(tall, 1)
                return g.shade(ridges[i], 1 - sunk * 0.9, c, r)
            }, '^')
            if (i > 0) for (let x = hash(i, 617) * 20, k = 0; x < g.W; x += (11 + hash(k, 619 + i) * (40 - i * 7)) * roomy(g), k++) {
                const s = 3.4 + i * 2.3 + hash(k, 621) * i * 2.4, y = g.H - top(x)
                if (i === 3) line(g, x, y + 2, x, y - s, ridges[3][0], 2.6, '|')
                clump(g, x, y - s * 0.7, s, trees[Math.floor(hash(k, 623 + i) * 3)].map((c) => fade(c, 0.6 + i * 0.13)), '&', 0.94)
            }
        })
    })
    const banks = [0.6, 0.36, 0.17].map((at, i) => mist(g, pale, g.H - g.ground * (at + 0.24), g.H - g.ground * (at - 0.17), 1.1 - i * 0.12))
    const high = mist(g, pale, -g.sky * 0.45, g.sky * 1.2, 0.75)
    const flock = { x: g.W * 0.3, y: g.sky * 0.55, startle: 0 }
    return (dt, t, m) => {
        high(t); banks.forEach((b) => b(t))
        flock.startle = Math.max(0, flock.startle - dt * 0.5)
        if (m.taps.length) flock.startle = 1
        flock.x += (17 + flock.startle * 34) * dt
        if (flock.x > g.W + 130) { flock.x = -30; flock.y = g.sky * rnd(0.32, 0.72) }
        for (let i = 0; i < 11; i++) {
            const arm = Math.ceil(i / 2), side = i & 1 ? 1 : -1, wide = 1 + flock.startle * 0.7
            const x = flock.x - arm * 15 * wide + Math.sin(t * 0.8 + i) * 1.6, y = flock.y + side * arm * 7 * wide + Math.sin(t * 0.6 + i * 2) * 1.8
            const flap = Math.sin(t * (6 + flock.startle * 4) - arm * 0.5)
            for (let k = 1; k <= 3; k++) { g.dot(x - k * 0.9 - 1, y - flap * k * 1.8, feather, '\\'); g.dot(x + 1.6 - k * 0.6, y - flap * k * 1.8, feather, '/') }
            for (let k = -2; k <= 3; k++) g.dot(x + k * 1.9, y, feather, '-')
        }
    }
} }

export const wheat: Scene = { name: 'Windy wheat', make: (g, dark) => {
    const puff = pick(dark, ['#6b6470', '#a89c98', '#e8dccb'], ['#d9d3cf', '#e8e0d6', '#f5efe6'])
    const hillA = pick(dark, ['#55453a', '#77604a'], ['#ecdcc6', '#dfc9ab'])
    const hillB = pick(dark, ['#7a5a2c', '#ad8440'], ['#dcb878', '#eace98'])
    const straw = pick(dark, ['#8a6220', '#d19f3b', '#ffe08a'], ['#b98424', '#d9a745', '#f0cd81'])
    const wood = pick(dark, ['#5a4336', '#94735a', '#cbb198'], ['#7d5d49', '#a98a72', '#d6c1ad'])
    const cap = pick(dark, ['#8a3f35', '#bf6655'], ['#a94f42', '#cb7a69'])
    const cloth = pick(dark, ['#cfc4b4', '#fff7e8'], ['#b9a78f', '#ddd0bd'], 5)
    const loose = foliage(dark)
    const near = (x: number): number => g.ground * (0.3 + 0.14 * noise(x / 280, 641))
    const mx = g.W < 560 ? g.W * 0.72 : g.W * 0.8, h = Math.min(g.roof(mx) * 0.52, 118), base = g.H - near(mx) + 7
    const hx = mx, hy = base - h * 0.86, blade = h * 0.56
    const drifting = clouds(g, Math.max(2, Math.round(g.W / 230)), puff, 1.1)
    g.still(() => {
        g.hills((x) => near(x) + (g.roof(x) - near(x)) * (0.08 + 0.52 * noise(x / 260, 643)), (d, _x, c, r, tall) => g.shade(hillA, d / tall * 1.3, c, r), '^')
        for (let x = 16, i = 0; x < g.W; x += (44 + hash(i, 645) * 120) * roomy(g), i++) if (Math.abs(x - mx) > h * 0.5) clump(g, x, g.H - near(x) - 5, 7 + hash(i, 646) * 9, loose[i % 3], '&', 0.94)
        rect(g, mx - h * 0.21, base - h * 0.84, mx + h * 0.21, base, (u, v, c, r) => Math.abs(u - 0.5) > 0.5 * (0.6 + v * 0.4) ? null : g.shade(wood, 1 - u * 0.65, c, r), '#')
        rect(g, mx - h * 0.045, base - h * 0.17, mx + h * 0.045, base, () => wood[0]); rect(g, mx - 2.7, base - h * 0.5, mx + 2.7, base - h * 0.43, () => wood[0])
        g.each(mx - h * 0.17, base - h, mx + h * 0.17, base - h * 0.82, (px, py, c, r) => { if (Math.pow((px - mx) / (h * 0.17), 2) + Math.pow((py - base + h * 0.82) / (h * 0.18), 2) < 1) g.cell(c, r, g.shade(cap, 0.8 - (px - mx) / h, c, r), '^') })
        g.hills(near, (d, x, c, r, tall) => g.shade(hillB, 0.95 - d / tall * 0.75 + 0.12 * Math.sin(x / 15 + d / 5), c, r), ',')
    })
    const stalks = Array.from({ length: Math.round(g.W / 2.7) }, (_, i) => ({ x: i * 2.7 + rnd(-1, 1), h: g.ground * (0.15 + 0.17 * noise(i / 40, 647)) * rnd(0.78, 1.15), c: rnd(0, 0.25) }))
    const fly = drift(g, { per: 15000, colours: loose[1].slice(4), glyph: '&', fall: [9, 18], sway: 60, shapes: [[[0, 0], [1, 0], [1, 1]], [[0, 0], [1, 1], [0, 1]], [[1, 0], [0, 1], [1, 1]]] })
    let turn = 0, speed = 0.7, gust = 0
    return (dt, t, m) => {
        gust = Math.max(0, gust - dt * 0.35)
        if (m.taps.length) gust = 1
        const near2 = m.on && Math.hypot(m.x - hx, m.y - hy) < blade * 1.6
        speed += ((near2 ? 3.4 : 0.75) + gust * 3 - speed) * dt * 1.2
        turn += speed * dt
        drifting(dt * (1 + gust * 5))
        for (let k = 0; k < 4; k++) {
            const a = turn + k * Math.PI / 2, ux = Math.cos(a), uy = Math.sin(a)
            line(g, hx, hy, hx + ux * blade, hy + uy * blade, wood[1], 2.7, '|')
            for (let s = 0.24; s < 1; s += 0.026) for (let w = 1; w <= 4; w++) {
                const x = hx + ux * blade * s - uy * w * blade * 0.055, y = hy + uy * blade * s + ux * w * blade * 0.055
                g.dot(x, y, Math.floor(s * 26) % 4 === 0 || w === 4 ? wood[3] : cloth[1 + (w + Math.floor(s * 30)) % 3], '#')
            }
        }
        disc(g, hx, hy, 3.6, () => wood[7])
        // Gusts travel across the field as waves
        stalks.forEach((s) => {
            const wave = Math.sin(s.x * 0.014 - t * (1.7 + gust)) * 0.5 + 0.5
            const push = m.on && m.y > g.H - g.ground * 0.6 ? clamp(1 - Math.abs(s.x - m.x) / 60) * Math.sign(s.x - m.x) * 16 : 0
            const bend = 4 + wave * wave * (13 + gust * 13) + Math.sin(t * 3 + s.x * 0.3) * 1.2 + push
            for (let y = 0; y < s.h; y += g.size.cellH) {
                const u = y / s.h, x = s.x + bend * u * u, ear = u > 0.74
                const c = straw[Math.floor(clamp((ear ? 0.62 : 0.12 + u * 0.4) + s.c + wave * (ear ? 0.22 : 0)) * 9)]
                g.dot(x, g.H - y - 1, c, ear ? '%' : bend > 9 ? '/' : '|')
                if (ear && Math.floor(y / g.size.cellH) % 2) g.dot(x + g.size.cellW, g.H - y - 1, c, '%')
            }
        })
        fly(dt, t, m)
    }
} }

const BAT = [['k..kk..k', 'kkkkkkkk', '.k.kk.k.'], ['........', '.kkkkkk.', 'kk.kk.kk', 'k......k']]
export const pumpkins: Scene = { name: 'Harvest moon', make: (g, dark) => {
    const orb = pick(dark, ['#c9602f', '#f79a4a', '#ffd58f'], ['#df7336', '#f2a058', '#fac98f'])
    const hillA = pick(dark, ['#3a2f4c', '#54446a'], ['#dccde0', '#cbb8d2'])
    const soil = pick(dark, ['#3f2c26', '#6d4a38', '#94694a'], ['#a57a5c', '#bf9675', '#d8b798'])
    const skin = pick(dark, ['#9c3f12', '#e8741f', '#ffb052'], ['#b34a10', '#df7420', '#f3a650'])
    const vine = pick(dark, ['#2f5a34', '#5b9450'], ['#4a7f45', '#7cab6b'])
    const glow = ramp(dark ? ['#ffcf4d', '#fff2a8'] : ['#ffd75e', '#ffeaa0'], 4)
    const wood = pick(dark, ['#4f3a2c', '#8a6a50'], ['#6f5440', '#a08468'])
    const cloth = pick(dark, ['#4a5f8a', '#7a90bd'], ['#6a7fab', '#96a8cb'])
    const straw = pick(dark, ['#b58a3a', '#efcf7a'], ['#b98f3a', '#dcb868'])
    const bat = { k: ramp([dark ? '#a493c9' : '#43355f'], 1)[0] }
    const near = (x: number): number => g.ground * (0.24 + 0.08 * noise(x / 220, 661))
    const ox = g.W * 0.34, R = Math.min(g.ground * 0.29, 66), oy = g.H - g.ground * 0.8 + R
    const twinkle = stars(g, dark, 0.35)
    const tree = (x: number, y: number, angle: number, length: number, k: number): void => {
        const ex = x + Math.cos(angle) * length, ey = y + Math.sin(angle) * length
        line(g, x, y, ex, ey, wood[Math.min(9, 2 + k)], Math.max(0, k * 1.7), '#')
        if (k > 0) for (const s of [-1, 1]) tree(ex, ey, angle + s * (0.32 + hash(k, Math.floor(ex)) * 0.4), length * (0.62 + hash(Math.floor(ey), k) * 0.14), k - 1)
    }
    interface Pumpkin { x: number; y: number; r: number; face: boolean; p: number; seed: number }
    const count = Math.round(clamp(g.W / 44, 7, 34))
    const patch: Pumpkin[] = Array.from({ length: count }, (_, i) => {
        const d = hash(i, 667), x = (i + 0.5 + (hash(i, 669) - 0.5) * 0.8) / count * g.W, r = (7 + d * 12) * clamp(g.ground / 210, 0.8, 1.3)
        return { x, y: g.H - near(x) * (0.92 - d * 0.72) - r * 0.4, r, face: i % 3 === 1, p: hash(i, 671) * 9, seed: i }
    }).sort((a, b) => a.y - b.y)
    const inside = (p: Pumpkin, u: number, v: number): boolean => {
        const eye = (s: number): boolean => { const a = Math.abs(u - s * 0.36), b = v + 0.12; return b > -0.26 && b < 0.08 && a < 0.2 * (b + 0.26) / 0.34 }
        const jaw = v - 0.3 - (0.12 - u * u * 0.4)
        return eye(1) || eye(-1) || Math.abs(u) < 0.6 && jaw > -0.13 && jaw < 0.11 && !(Math.abs(((u + p.seed) * 4) % 1) < 0.24 && jaw < 0)
    }
    g.still(() => {
        disc(g, ox, oy, R, (u, v, c, r) => g.shade(orb, 0.62 - v * 0.42 - ([[-0.3, -0.2, 0.26], [0.3, 0.1, 0.22], [0, 0.42, 0.18], [0.24, -0.48, 0.14]].some(([a, b, s]) => Math.hypot(u - a, v - b) < s) ? 0.2 : 0), c, r), 'o')
        g.hills((x) => near(x) + (g.roof(x) - near(x)) * (0.06 + 0.34 * noise(x / 240, 663)), (d, _x, c, r, tall) => g.shade(hillA, d / tall * 1.4, c, r), '^')
        const tx = g.W * 0.9, th = g.roof(tx) * 0.26
        tree(tx, g.H - near(tx) + 5, -Math.PI / 2 - 0.08, th, 5)
        const cx = g.W < 560 ? g.W * 0.62 : g.W * 0.66, cy = g.H - near(cx) + 4, h = Math.min(88, g.roof(cx) * 0.46) // Scarecrow
        line(g, cx, cy, cx, cy - h * 0.8, wood[4], 3, '|'); line(g, cx - h * 0.36, cy - h * 0.56, cx + h * 0.36, cy - h * 0.6, wood[4], 3, '-')
        rect(g, cx - h * 0.32, cy - h * 0.64, cx + h * 0.32, cy - h * 0.5, (u, _v, c, r) => u * 8 % 1 < 0.2 ? cloth[1] : g.shade(cloth, 0.8 - u * 0.4, c, r))
        rect(g, cx - h * 0.13, cy - h * 0.62, cx + h * 0.13, cy - h * 0.2, (u, v, c, r) => u * 4 % 1 < 0.2 || v * 5 % 1 < 0.14 ? cloth[1] : g.shade(cloth, 0.8 - u * 0.5, c, r))
        for (const s of [-1, 1]) for (let k = -2; k <= 2; k++) line(g, cx + s * h * 0.32, cy - h * 0.57, cx + s * h * 0.41, cy - h * (0.57 + k * 0.028), straw[6], 0, '-')
        disc(g, cx, cy - h * 0.76, h * 0.12, (u, v, c, r) => Math.abs(Math.abs(u) - 0.36) < 0.18 && Math.abs(v + 0.1) < 0.2 ? wood[0] : g.shade(straw, 0.8 - u * 0.3, c, r))
        rect(g, cx - h * 0.2, cy - h * 0.86, cx + h * 0.2, cy - h * 0.83, () => wood[2]); rect(g, cx - h * 0.1, cy - h, cx + h * 0.1, cy - h * 0.85, (u, _v, c, r) => g.shade(wood, 0.6 - u * 0.4, c, r))
        g.hills(near, (d, x, c, r, tall) => { const row = Math.sin(d / tall * 15 + Math.sin(x / 60)); return row > 0.62 && hash(c, r) > 0.3 ? g.shade(vine, 0.8 - d / tall * 0.4, c, r) : g.shade(soil, 0.72 - d / tall * 0.4 + row * 0.14, c, r) }, '~')
    })
    const bats: { x: number; y: number; vx: number; vy: number; p: number }[] = []
    const release = (x: number, y: number, n: number): void => { for (let i = 0; i < n; i++) bats.push({ x: x + rnd(-10, 10), y: y + rnd(-8, 8), vx: rnd(-70, 70), vy: rnd(-46, -12), p: rnd(0, TAU) }) }
    let wait = 3
    const drop = drift(g, { per: 17000, colours: foliage(dark)[0].slice(4), glyph: '&', fall: [12, 24], sway: 26, shapes: [[[0, 0], [1, 0], [1, 1]], [[0, 0], [1, 1], [0, 1]], [[1, 0], [0, 1], [1, 1]]] })
    return (dt, t, m) => {
        twinkle(t, m)
        wait -= dt
        if (wait < 0) { release(ox + rnd(-30, 30), oy, 4); wait = rnd(8, 15) }
        m.taps.forEach((tap) => release(tap.x, tap.y, 7))
        for (let i = bats.length - 1; i >= 0; i--) {
            const b = bats[i]
            b.x += (b.vx + Math.sin(t * 3 + b.p) * 30) * dt; b.y += (b.vy + Math.cos(t * 4 + b.p) * 24) * dt
            if (b.y < -20 || b.x < -30 || b.x > g.W + 30) { bats.splice(i, 1); continue }
            sprite(g, b.x, b.y, BAT[Math.sin(t * 15 + b.p) > 0 ? 0 : 1], bat)
        }
        patch.forEach((p) => {
            const near2 = m.on && Math.hypot(p.x - m.x, p.y - m.y) < 80
            const lit = p.face || near2 ? 0.72 + 0.28 * noise(t * 5 + p.p, 3) : 0
            g.each(p.x - p.r * 1.12, p.y - p.r * 1.25, p.x + p.r * 1.12, p.y + p.r * 0.86, (px, py, c, r) => {
                const u = (px - p.x) / (p.r * 1.12), v = (py - p.y) / (p.r * 0.84)
                if (v < -0.9 && Math.abs(u + 0.06 * v) < 0.12) { g.cell(c, r, vine[6], '|'); return }
                const bump = 1 - 0.07 * Math.abs(Math.sin(u * 5.4))
                if (u * u + v * v > bump) return
                if (lit && p.r > 8 && inside(p, u, v)) { g.cell(c, r, fade(glow[3], lit), 'O'); return }
                const rib = Math.abs(Math.sin(Math.asin(clamp(u, -1, 1)) * 3.4))
                g.cell(c, r, g.shade(skin, (dark && lit ? 0.06 : 0.4) + rib * (dark && lit ? 0.26 : 0.4) - v * 0.2 - u * 0.16, c, r), '0')
            })
        })
        drop(dt, t, m)
    }
} }

export const campfire: Scene = { name: 'Campfire', make: (g, dark) => {
    const far = pick(dark, ['#2a3150', '#3d466c'], ['#cdd3e6', '#b5bdd8'])
    const back = pick(dark, ['#1c3a38', '#2e5a50'], ['#86a99f', '#a3c0b5'])
    const pine = pick(dark, ['#183f35', '#28624c'], ['#3f7a62', '#66a084'])
    const soil = pick(dark, ['#2c3530', '#4d5a44'], ['#a9b394', '#c4cbae'])
    const wood = pick(dark, ['#4a3022', '#80563a', '#b07e55'], ['#6b4630', '#946849', '#b98f6b'])
    const tent = [pick(dark, ['#b5562a', '#f08f4a', '#ffc588'], ['#c9642f', '#e98f52', '#f7bd8d']), pick(dark, ['#74331f', '#a54c2c'], ['#94452a', '#bb6440'])]
    const fire = pick(dark, ['#d93a1a', '#ff8a24', '#ffd24a', '#fff6c2'], ['#d43d17', '#f58218', '#fbbc33', '#fde58a'], 14)
    const bark = ramp([dark ? '#4a3a30' : '#6f5848'], 1)[0], twinkle = stars(g, dark, 1.4)
    const floor = (x: number): number => g.ground * (0.17 + 0.05 * noise(x / 200, 681))
    const fx = g.W * 0.5, fy = g.H - floor(fx) * 0.62, size = Math.min(g.ground * 0.36, 92)
    const tx = Math.min(fx + size * 2.5, g.W - size * 0.6), ty = g.H - floor(tx) * 0.74, tw = size * 1.02, th = size * 0.94
    g.still(() => {
        g.hills((x) => g.roof(x) * (0.28 + 0.5 * peaks(x / 130, 683)), (d, _x, c, r, tall) => g.shade(far, 0.9 - d / tall * 0.7, c, r), '^')
        pines(g, 685, [12, 16], [0.24, 0.18], floor, { colours: back, bark })
        pines(g, 691, [40, 62], [0.5, 0.42], floor, { colours: pine, bark }, (x) => x > fx - size * 1.5 && x < tx + tw * 1.1)
        g.hills(floor, (d, _x, c, r, tall) => g.shade(soil, 0.85 - d / tall * 0.7, c, r), '.')
        g.each(fx - size * 2.4, g.H - floor(fx) * 1.05, fx + size * 2.4, g.H, (px, py, c, r) => {
            const light = clamp(1 - Math.hypot(px - fx, (py - fy) * 2.4) / (size * 2.3))
            if (light > 0 && g.read(c, r)) g.veil(c, r, fire[4 + Math.floor(light * 5)], light * light * 0.85, '.')
        })
        g.each(tx - tw, ty - th, tx + tw, ty, (px, py, c, r) => { // Tent, its lit side facing the fire
            const v = (py - ty + th) / th, u = (px - tx) / tw
            if (u < -0.62 * v || u > 0.26 + v * 0.62) return
            const door = u + 0.1
            if (Math.abs(door + 0.07) < v * 0.2 - 0.03 && v > 0.25) g.cell(c, r, tent[1][1], '#')
            else g.cell(c, r, u < 0.25 * v ? g.shade(tent[0], 0.85 - v * 0.25 - u * 0.3, c, r) : g.shade(tent[1], 0.7 - v * 0.4, c, r), '/')
        })
        rect(g, fx - size * 1.6, fy - size * 0.17, fx - size * 0.86, fy + size * 0.04, (u, v, c, r) => u > 0.9 ? wood[8] : g.shade(wood, 0.8 - v * 0.6, c, r), '=')
    })
    const sparks = rising(g, fx, fy - size * 0.45, { colours: fire.slice(6), rate: 9, speed: [30, 72], life: [1.4, 3.4], spread: 14, grow: 0, wind: 3, glyph: '*' })
    const smoke = rising(g, fx, fy - size * 0.95, { colours: pick(dark, ['#4d5470', '#737b9a'], ['#c5cad9', '#d9dde8'], 4), rate: 2.4, speed: [16, 26], life: [2.4, 4], spread: 5, grow: 9, wind: 3, glyph: 'o' })
    let heat = 0
    const logs: { x: number; y: number; age: number; from: number; high: number }[] = []
    return (dt, t, m) => {
        twinkle(t, m)
        m.taps.forEach((tap) => logs.push({ x: tap.x, y: tap.y, age: 0, from: tap.x, high: tap.y }))
        let landed = 0
        for (let i = logs.length - 1; i >= 0; i--) {
            const l = logs[i]
            l.age += dt * 1.5
            if (l.age >= 1) { logs.splice(i, 1); heat = Math.min(1.5, heat + 0.8); landed += 34; continue }
            l.x = l.from + (fx - l.from) * l.age; l.y = l.high + (fy - 10 - l.high) * l.age - Math.sin(l.age * Math.PI) * 40
            const a = l.age * 9; line(g, l.x - Math.cos(a) * 10, l.y - Math.sin(a) * 10, l.x + Math.cos(a) * 10, l.y + Math.sin(a) * 10, wood[6], 5, '=')
        }
        heat = Math.max(0, heat - dt * 0.22)
        smoke(dt, t)
        const lean = m.on ? clamp((fx - m.x) / 120, -1, 1) * clamp(1 - Math.hypot(fx - m.x, fy - m.y) / 170) : 0
        const tall = size * (1.12 + heat * 0.34), wide = size * 0.44
        g.each(fx - size, fy - tall * 1.25, fx + size, fy, (px, py, c, r) => {
            const v = (fy - py) / tall
            const u = (px - fx - (Math.sin(t * 3 + v * 4) * 0.1 + lean * 0.7) * v * size) / wide
            const flame = 1 - v - Math.pow(Math.abs(u), 1.7) * (0.5 + v * 0.9) - (noise(px / 9 + Math.sin(t * 2) * 0.4, 703) * 0.5 + noise(py / 12 + t * 7.5, 705) * 0.62 - 0.5) * (0.3 + v * 0.9)
            if (flame > 0.04) g.cell(c, r, fire[Math.floor(clamp(flame * 1.25) * 13)], flame > 0.5 ? '#' : '^')
        })
        for (const [a, b] of [[-1, 0.5], [1, -0.5]]) line(g, fx + a * size * 0.42, fy + 3, fx + b * size * 0.5, fy - size * 0.13, wood[4], 6, '=')
        line(g, fx - size * 0.34, fy + 5, fx + size * 0.34, fy + 5, wood[2], 5, '=')
        for (let k = -4; k <= 4; k++) disc(g, fx + k * size * 0.145, fy + 9 - Math.abs(k) * 0.6, 3.9, (u, _v, c, r) => g.shade(far, 0.8 - u * 0.5, c, r), 'o')
        sparks(dt, t, landed)
    }
} }

export const skyline: Scene = { name: 'City at night', make: (g, dark) => {
    const haze = [pick(dark, ['#232a4a', '#363f68'], ['#ccd3ea', '#b3bddd'])]
    const walls = [pick(dark, ['#2f3560', '#4a5290'], ['#7b87b8', '#9ba5cf']), pick(dark, ['#3b2f60', '#5b4a8c'], ['#8f80ba', '#b0a3d2']), pick(dark, ['#24465f', '#38688a'], ['#6f95b3', '#96b4cb'])]
    const lamp = pick(dark, ['#ffb84d', '#ffe9b0'], ['#ee9f28', '#fbd584'], 5)
    const deep = pick(dark, ['#121a36', '#243058'], ['#8f9ec9', '#b9c4e2'])
    const red = ramp([dark ? '#ff5d5d' : '#d9363a'], 1)[0], white = ramp([dark ? '#ffffff' : '#5a6286'], 1)[0]
    const twinkle = stars(g, dark, 0.7), level = g.H - g.ground * 0.25
    let near: ReturnType<typeof buildings> = []
    g.still(() => {
        moon(g, dark, Math.min(g.W * 0.15, 170), g.sky * 0.5, Math.min(28, g.sky * 0.3), true)
        buildings(g, 721, level, { width: [16, 22], height: (x, k) => (g.roof(x) - g.ground * 0.25) * (0.5 + k * 0.5), walls: haze, lit: 0.3 }).forEach((w) => { if (w.on) g.dot(w.x, w.y, lamp[1], 'o') })
        near = buildings(g, 727, level, { width: [28, 30], height: (x, k) => (g.roof(x) - g.ground * 0.25) * (0.2 + k * k * 0.72), walls, lit: 0.5, gap: 10 })
        rect(g, 0, level - 5, g.W, level, (_u, v, c, r) => hash(c >> 2, 3) > 0.7 && v < 0.6 ? lamp[3] : walls[0][1])
    })
    const lights = lightWindows(g, near, lamp, walls[0][1], [4, 5.4]), mirror = reflect(g, level, deep, 0.85)
    const plane = { x: -40, y: g.sky * 0.36, wait: 0 }
    const tops = near.reduce<{ x: number; y: number }[]>((all, w) => { const last = all[all.length - 1]; if (last && Math.abs(last.x - w.x) < 70) { if (w.y < last.y) { last.y = w.y; last.x = w.x } } else all.push({ x: w.x, y: w.y }); return all }, []).sort((a, b) => a.y - b.y).slice(0, Math.max(2, Math.round(g.W / 260)))
    const boats = [{ x: g.W * 0.3, v: 7 }]
    const ripples: { x: number; age: number }[] = []
    return (dt, t, m) => {
        twinkle(t, m)
        lights(dt, m)
        // Clicking switches the windows around it
        m.taps.forEach((tap) => { near.forEach((w) => { if (Math.hypot(w.x - tap.x, w.y - tap.y) < 70) w.on = !w.on }); if (tap.y > level) ripples.push({ x: tap.x, age: 0 }) })
        const blink = smooth(0.55, 0.9, Math.sin(t * 1.7))
        tops.forEach((o) => disc(g, o.x, o.y - 14, 2.8, () => fade(red, 0.25 + blink * 0.75), '*'))
        plane.x += 26 * dt
        if (plane.x > g.W + 200) { plane.x = -40; plane.y = g.sky * rnd(0.2, 0.6) }
        for (let k = 0; k < 4; k++) g.dot(plane.x - k * 2.6, plane.y, white, '-')
        g.dot(plane.x + 2.6, plane.y, fade(red, 0.3 + blink * 0.7), '*')
        mirror(t)
        boats.forEach((b) => {
            b.x = (b.x + b.v * dt) % (g.W + 60)
            const y = level + (g.H - level) * 0.52
            g.each(b.x - 17, y - 4, b.x + 17, y + 5, (px, py, c, r) => { if (Math.abs(px - b.x) < 17 - (py - y + 4) * 0.8) g.cell(c, r, walls[1][7], '=') })
            rect(g, b.x - 8, y - 10, b.x + 7, y - 4, (u, _v, c, r) => u * 4 % 1 > 0.35 ? lamp[3] : g.shade(walls[1], 0.3, c, r), 'o')
        })
        ripples.forEach((k) => { k.age += dt; for (const s of [-1, 1]) for (let i = 0; i < 10; i++) g.dot(k.x + s * (k.age * 46 + i * 2.6), level + (g.H - level) * 0.5 + Math.sin(i + t * 6) * 4, fade(lamp[4], 1.4 - k.age), '~') })
        while (ripples.length && ripples[0].age > 1.4) ripples.shift()
    }
} }
