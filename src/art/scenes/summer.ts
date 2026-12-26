import { clamp, fade, hash, noise, ramp, rnd, smooth } from '../stage'
import { TAU, buildings, clouds, disc, line, mist, pick, rect, roomy, roundTree, sprite, stars, water, type Scene } from './shared'

export const lighthouse: Scene = { name: 'Foggy lighthouse', make: (g, dark) => {
    const sea = pick(dark, ['#1b3f56', '#2f6a80', '#6aa5b0', '#b5dadb'], ['#5c93a8', '#87b6c4', '#b4d3da', '#dcebed'], 14)
    const foam = pick(dark, ['#d5eeee', '#ffffff'], ['#eaf4f5', '#f7fbfb'], 4)
    const pale = pick(dark, ['#7f97a3', '#cfdfe4'], ['#c3d5dc', '#dde8ec'], 6)
    const rock = pick(dark, ['#2c3b48', '#4d6170', '#7a8f9b'], ['#6b7f8d', '#8fa1ad', '#b4c2ca'])
    const turf = pick(dark, ['#2f6350', '#549273'], ['#6ca188', '#94c0a8'])
    const white = pick(dark, ['#a9b6c6', '#f3f7fb'], ['#b9c4d3', '#e6ebf2'])
    const red = pick(dark, ['#a4343c', '#e8636a'], ['#c04a50', '#e27d80'])
    const lamp = ramp(dark ? ['#ffe08a', '#fff6cf'] : ['#efb53a', '#f8d06a'], 4)
    const gull = ramp([dark ? '#dfe9f0' : '#66788a'], 1)[0]
    const level = g.H - g.ground * 0.42
    const x0 = g.W < 560 ? g.W * 0.74 : g.W * 0.82
    const cliff = (x: number): number => (g.H - level) * 0.62 + g.ground * 0.17 * smooth(x0 - g.ground * 0.62, x0 - 8, x) * (0.86 + 0.18 * noise(x / 22, 461))
    const foot = g.H - cliff(x0) + 5, h = Math.min(g.roof(x0) - cliff(x0) * 0.86, 210) * 0.95, w = Math.max(7, h * 0.105)
    const lx = x0, ly = foot - h * 0.9
    const surface = water(g, level, sea, foam)
    const banks = [mist(g, pale, level - g.ground * 0.62, level + g.ground * 0.16, 1.15), mist(g, pale, level - g.ground * 0.08, g.H, 0.6), mist(g, pale, -g.sky * 0.45, g.sky * 1.2, 0.85)]
    const tower = (): void => {
        rect(g, lx - w, foot - h * 0.8, lx + w, foot, (u, v, c, r) => Math.abs(u - 0.5) > 0.5 * (0.66 + v * 0.34) ? null : g.shade(Math.floor(v * 5) % 2 ? white : red, 0.95 - u * 0.75, c, r))
        rect(g, lx - w * 0.95, foot - h * 0.82, lx + w * 0.95, foot - h * 0.79, () => rock[1])
        rect(g, lx - w * 0.5, foot - h * 0.95, lx + w * 0.5, foot - h * 0.82, (u) => Math.abs(u - 0.5) > 0.4 ? rock[2] : lamp[2])
        g.each(lx - w * 0.7, foot - h * 1.03, lx + w * 0.7, foot - h * 0.94, (px, py, c, r) => { if (Math.abs(px - lx) < w * 0.7 * (py - foot + h * 1.03) / (h * 0.09)) g.cell(c, r, red[4], '^') })
        rect(g, lx - 2.6, foot - h * 0.14, lx + 2.6, foot, () => rock[0])
    }
    const land = (): void => {
        const { cellW } = g.size
        for (let c = Math.max(0, Math.floor((x0 - g.ground * 0.7) / cellW)); c < g.cols; c++) {
            const x = (c + 0.5) * cellW, top = g.H - cliff(x)
            if (x < x0 - g.ground * 0.6) continue
            g.each(x, top, x, g.H, (_px, py, col, r) => {
                const d = py - top
                g.cell(col, r, d < 7 + 4 * hash(col, 3) ? g.shade(turf, 0.8 - d / 14, col, r) : g.shade(rock, 0.72 - d / 130 + (noise(x / 9 + py / 14, 463) - 0.5) * 0.9, col, r), d < 8 ? '"' : '#')
            })
        }
    }
    const gulls = Array.from({ length: 4 }, (_, i) => ({ x: g.W * (0.1 + i * 0.1), y: g.sky * (0.4 + hash(i, 465) * 0.45), p: i * 1.7 }))
    let angle = 0
    return (dt, t, m) => {
        // The beam sweeps by itself, and follows the pointer while it is over the art
        if (m.on) { const want = Math.atan2(m.y - ly, m.x - lx); angle += Math.atan2(Math.sin(want - angle), Math.cos(want - angle)) * dt * 4 }
        else angle += dt * 0.55
        surface(t, { x: 0, y: 0, on: false })
        banks[2](t); banks[0](t)
        const reach = Math.min(g.W, 620)
        // Sweeps in depth: seen from the side the beam swings out, shortens and comes back
        const ux = Math.cos(angle), uy = Math.sin(angle)
        g.each(Math.max(0, lx - reach), 0, lx + reach, level, (px, py, c, r) => {
            const dx = px - lx, dy = py - ly, along = Math.abs(dx * ux + dy * uy)
            if (along < w || along > reach) return
            const v = (1 - Math.abs(dy * ux - dx * uy) / (along * 0.19 + 3)) * (1 - along / reach)
            if (v > 0.03) g.veil(c, r, lamp[1], Math.min(1, v * 1.1), '.')
        })
        land(); tower()
        disc(g, lx, ly, 4.6 + Math.sin(t * 3) * 0.6, () => lamp[3], 'O')
        gulls.forEach((b) => {
            b.x = (b.x + 8 * dt) % (g.W + 30)
            for (let k = -4; k <= 4; k++) g.dot(b.x + k * 2.2, b.y + Math.sin(t * 0.5 + b.p) * 6 - Math.sin(Math.abs(k) / 4 * 2.36) * (4 + Math.sin(t * 4 + b.p) * 3), gull, 'v')
        })
        banks[1](t)
        m.taps.forEach(() => { angle += Math.PI / 2 })
    }
} }

const BEE = ['..ww..', '.wwww.', 'kykyky', '.ykyk.']
export const sunflowers: Scene = { name: 'Sunflower field', make: (g, dark) => {
    const puff = pick(dark, ['#5f7390', '#9fb2cc', '#e3ecf7'], ['#c6d6ea', '#dbe6f3', '#eef4fa'])
    const hill = pick(dark, ['#2c5a4c', '#467d64'], ['#bfdccb', '#9fcab2'])
    const leaf = pick(dark, ['#215a36', '#3f8f4f', '#7cc36b'], ['#2f7a45', '#55a25f', '#93cb86'])
    const gold = pick(dark, ['#e08a17', '#ffc02e', '#ffe873'], ['#dd8a12', '#f5b526', '#fbd75c'])
    const seed = pick(dark, ['#4a2c18', '#8a5a2e'], ['#5c3a20', '#8f6236'])
    const sun = pick(dark, ['#ffb83d', '#ffe588'], ['#f7b030', '#fcd769'])
    const bee = { w: pick(dark, ['#cfe0f0', '#ffffff'], ['#a9bdd3', '#cddcea'])[6], k: ramp([dark ? '#6b4a22' : '#3a2a1a'], 1)[0], y: gold[7] }
    const sx = Math.min(g.W * 0.14, 150), sy = g.sky * 0.48, sr = Math.min(24, g.sky * 0.24)
    const drifting = clouds(g, Math.max(2, Math.round(g.W / 260)), puff, 1.15)
    const level = g.ground * 0.36
    g.still(() => {
        g.hills((x) => level + (g.roof(x) - level) * (0.1 + 0.5 * noise(x / 280, 471)), (d, _x, c, r, tall) => g.shade(hill, d / tall * 1.3, c, r), '^')
        for (let x = 30, i = 0; x < g.W; x += (90 + hash(i, 473) * 160) * roomy(g), i++) roundTree(g, x, g.H - level - g.ground * 0.04, g.roof(x) * 0.17 + 9, seed, hill.map(() => leaf[2 + (i % 3)]), i, '&')
        g.hills(() => level, (d, _x, c, r, tall) => {
            const near = d / tall, patch = hash(Math.floor(c / (1 + near * 2)), Math.floor(r / (1 + near * 1.6)))
            return patch > 0.5 + near * 1.3 ? g.shade(gold, 0.85 - near * 0.4, c, r) : g.shade(leaf, 0.72 - near * 0.5, c, r)
        }, '*')
    })
    const flowers = Array.from({ length: Math.round(g.W / 25) + 1 }, (_, i) => {
        const x = i * 25 + rnd(-6, 6), back = i % 3 === 1
        return { x, h: g.roof(x) * (back ? 0.5 + hash(i, 477) * 0.3 : 0.27 + hash(i, 477) * 0.2), r: Math.min(back ? 9 : 13, g.ground * 0.075) * (0.86 + hash(i, 479) * 0.3), p: rnd(0, TAU), look: 0, back }
    }).sort((a, b) => b.h - a.h)
    const bees = Array.from({ length: 4 }, (_, i) => ({ at: Math.floor(hash(i, 481) * flowers.length), x: rnd(0, g.W), y: g.H - g.ground * 0.5, wait: rnd(1, 4), flip: false }))
    return (dt, t, m) => {
        for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + t * 0.09, wave = 1.5 + 0.22 * Math.sin(t * 1.4 + k * 2); line(g, sx + Math.cos(a) * sr * 1.25, sy + Math.sin(a) * sr * 1.25, sx + Math.cos(a) * sr * wave, sy + Math.sin(a) * sr * wave, sun[3], 0, '*') }
        disc(g, sx, sy, sr, (_u, v, c, r) => g.shade(sun, 0.75 - v * 0.35, c, r), '#')
        drifting(dt)
        flowers.forEach((f) => {
            const bend = Math.sin(t * 0.8 + f.x * 0.012) * 4 + Math.sin(t * 1.7 + f.p) * 1.2
            // Heads turn to the sun, or to the pointer when it is around
            const want = clamp(((m.on ? m.x : sx) - f.x) / 160, -1, 1)
            f.look += (want - f.look) * dt * 2.4
            for (let y = 0; y < f.h; y += g.size.cellH) {
                const u = y / f.h, x = f.x + bend * u * u
                g.dot(x, g.H - y, leaf[Math.floor(clamp(0.25 + u * 0.4) * 9)], '|'); g.dot(x + g.size.cellW, g.H - y, leaf[1], '|')
            }
            for (const [u, side] of [[0.34, 1], [0.5, -1], [0.66, 1]]) g.each(f.x - 15, g.H - f.h * u - 8, f.x + 15, g.H - f.h * u + 4, (px, py, c, r) => {
                const a = (px - f.x - bend * u * u) * side / 13, b = (py - g.H + f.h * u) / 6 + a * 0.6
                if (a > 0 && a < 1 && Math.abs(b) < Math.sin(a * Math.PI) * 0.6) g.cell(c, r, g.shade(leaf, 0.75 - b * 0.5, c, r), 'd')
            })
            const x = f.x + bend, y = g.H - f.h, big = f.r * 1.75
            g.each(x - big, y - big, x + big, y + big, (px, py, c, r) => {
                const dx = px - x, dy = py - y, d = Math.hypot(dx, dy) / f.r
                const petal = 1.12 + 0.55 * Math.pow(Math.abs(Math.cos(Math.atan2(dy, dx) * 6.5 + f.p)), 0.8)
                const cx = (dx - f.look * f.r * 0.24) / f.r, cy = (dy - f.r * 0.05) / f.r
                if (Math.hypot(cx, cy) < 0.72) g.cell(c, r, g.shade(seed, 0.4 + Math.hypot(cx, cy) * 0.8 - cx * 0.2, c, r), '%')
                else if (d < petal) g.cell(c, r, g.shade(gold, 0.95 - (d - 0.7) * 0.5 - dy / f.r * 0.12 - (f.back ? 0.22 : 0), c, r), '*')
            })
        })
        m.taps.forEach((tap) => { bees.push({ at: 0, x: tap.x, y: tap.y, wait: 0, flip: false }); if (bees.length > 14) bees.shift() })
        bees.forEach((b) => {
            const f = flowers[b.at], tx = f.x + Math.sin(t * 0.8 + f.x * 0.012) * 4, ty = g.H - f.h - 3
            const d = Math.hypot(tx - b.x, ty - b.y)
            if (d < 4) { b.wait -= dt; if (b.wait < 0) { b.at = Math.floor(rnd(0, flowers.length)); b.wait = rnd(1.5, 5) } }
            else { const s = Math.min(d, 58 * dt); b.x += (tx - b.x) / d * s; b.y += (ty - b.y) / d * s; b.flip = tx < b.x }
            sprite(g, b.x + Math.sin(t * 7 + b.at) * 3, b.y + Math.cos(t * 5.3 + b.at) * 4, BEE, bee, b.flip, 1.4)
        })
    }
} }

const FISH = [
    ['....aaa...', 'b.aaaaaaa.', 'bbaabaaoaa', 'bbaabaaaaa', 'b.aaaaaaa.', '....aaa...'],
    ['...bb...', 'a.aaaaa.', 'aaabaaoa', 'a.aaaaa.', '...bb...'],
    ['a.aaaa.', 'aaaaaoa', 'a.aaaa.']
]
export const reef: Scene = { name: 'Coral reef', make: (g, dark) => {
    const sand = pick(dark, ['#8a7350', '#d3b680', '#f3dfae'], ['#d9bd86', '#ead4a4', '#f5e6c6'])
    const rock = pick(dark, ['#24465f', '#3f6d86'], ['#8fb3c6', '#aecbd8'])
    const far = pick(dark, ['#143a5a', '#1f557c'], ['#c4e0ee', '#a9d0e4'])
    const kelp = pick(dark, ['#1c6b58', '#37a07a', '#8bd99a'], ['#2f8a70', '#56b08d', '#9ad8b2'])
    const light = pick(dark, ['#3f9fc9', '#8fe0f5', '#e2fbff'], ['#7cc3e0', '#a9dcee', '#d3eff8'])
    const corals = [['#d8456b', '#ff8fa3'], ['#e0712f', '#ffb26b'], ['#8f4fd1', '#c99bff'], ['#e0a21f', '#ffdf7a'], ['#d14f9f', '#ff9fd4']].map((c) => ramp(c, 8))
    const eye = ramp([dark ? '#0d1b2a' : '#1d2b3a'], 1)[0]
    const coats = [['#ff9f43', '#fff1dc'], ['#4fb8ff', '#ffe066'], ['#ffd93d', '#e2662f'], ['#ff6f91', '#ffd1dc'], ['#9b7bff', '#d9ceff']].map(([a, b]) => ({ a: ramp([a], 1)[0], b: ramp([b], 1)[0], o: eye }))
    const bed = (x: number): number => g.ground * (0.13 + 0.12 * noise(x / 170, 491))
    g.still(() => {
        g.hills((x) => g.roof(x) * (0.18 + 0.56 * noise(x / 150, 493)), (d, _x, c, r, tall) => g.shade(far, 1 - d / tall, c, r), '^')
        for (let x = 10, i = 0; x < g.W; x += (62 + hash(i, 495) * 90) * roomy(g), i++) {
            const R = g.ground * (0.11 + hash(i, 496) * 0.12), base = g.H - bed(x) + 6
            g.each(x - R * 1.5, base - R * 1.2, x + R * 1.5, base, (px, py, c, r) => { if (Math.hypot((px - x) / 1.45, py - base) < R * (0.8 + 0.3 * noise(px / 11, i))) g.cell(c, r, g.shade(rock, 0.9 - (py - base + R) / R * 0.7, c, r), '#') })
            const col = corals[i % 5], kind = i % 3, top = base - R * 0.8
            if (kind === 0) { // Branching coral
                const arm = (ax: number, ay: number, angle: number, len: number, k: number): void => {
                    const bx = ax + Math.cos(angle) * len, by = ay + Math.sin(angle) * len
                    line(g, ax, ay, bx, by, col[Math.min(7, 7 - k)], Math.max(2.7, k * 2.3), 'Y')
                    if (k > 0) { arm(bx, by, angle - 0.36 - hash(k, i) * 0.25, len * 0.74, k - 1); arm(bx, by, angle + 0.4 + hash(i, k) * 0.2, len * 0.72, k - 1) }
                }
                for (let k = -1; k <= 1; k++) arm(x + k * R * 0.55, top + Math.abs(k) * R * 0.2, -Math.PI / 2 + k * 0.4, R * 0.62, 3)
            } else if (kind === 1) for (let k = 0; k < 3; k++) disc(g, x + (k - 1) * R * 0.75, top + 2, R * (0.42 + 0.18 * hash(k, i)), (u, v, c, r) => v > 0.35 ? null : Math.sin(u * 13 + Math.sin(v * 9) * 2) > 0.45 ? col[1] : g.shade(col, 0.75 - v * 0.4 - u * 0.2, c, r), '@')
            else for (let k = -2; k <= 2; k++) { // Tube sponge
                const tx = x + k * R * 0.4, th = R * (0.55 + 0.8 * hash(k + 9, i)), w = R * 0.13
                rect(g, tx - w, top - th, tx + w, top + R * 0.3, (u, v, c, r) => v < 0.09 ? col[0] : g.shade(col, 0.95 - u * 0.7, c, r), 'U')
            }
        }
        g.hills(bed, (d, x, c, r, tall) => g.shade(sand, 0.9 - d / tall * 0.55 - 0.2 * Math.abs(Math.sin(x / 17 + d / 5)), c, r), '.')
    })
    const plants = Array.from({ length: Math.round(clamp(g.W / 46, 7, 30)) }, (_, i) => { const x = (i + hash(i, 501)) / Math.round(clamp(g.W / 46, 7, 30)) * g.W; return { x, h: g.roof(x) * (0.34 + 0.5 * hash(i, 503)), p: rnd(0, TAU) } })
    const swim = (kind: number, x: number, y: number, v: number, coat: number, p: number) => ({ kind, x, y, home: y, v, coat, p, push: 0, rise: 0 })
    const fish: ReturnType<typeof swim>[] = []
    const band = (): number => Math.random() < 0.3 ? rnd(g.sky * 0.45, g.sky * 0.95) : g.H - g.ground * rnd(0.34, 0.96)
    for (let i = 0; i < Math.round(clamp(g.W / 90, 5, 16)); i++) fish.push(swim(i % 2, rnd(0, g.W), band(), rnd(14, 32) * (Math.random() < 0.5 ? -1 : 1), i % 4, rnd(0, TAU)))
    for (let s = 0; s < 2; s++) { const x = rnd(0, g.W), y = band(), v = s ? 26 : -22; for (let i = 0; i < 9; i++) fish.push(swim(2, x + rnd(-42, 42), y + rnd(-17, 17), v, s ? 4 : 1, rnd(0, TAU))) }
    const bubbles: { x: number; y: number; r: number; p: number }[] = []
    let next = 0
    return (dt, t, m) => {
        // Light dancing under the surface, with slanting shafts
        g.each(0, 0, g.W, g.sky * 1.05, (px, py, c, r) => {
            const d = py / (g.sky * 1.05)
            const net = Math.abs(Math.sin(px * 0.032 + t * 0.6 + Math.sin(py * 0.1 + t * 0.7) * 1.4) + Math.sin(px * 0.047 - t * 0.45 + py * 0.09))
            const shaft = Math.pow(noise((px + py * 0.55) / 46 + t * 0.06, 505), 2.4)
            if (net < 0.24 * (1 - d * 1.9)) g.cell(c, r, fade(light[8 - Math.floor(d * 8)], 0.25 + g.air(c, r) * 0.75), '~')
            else if (shaft * (1 - d) > 0.01) g.veil(c, r, light[4], clamp(shaft * (1 - d) * 1.3), '.')
        })
        plants.forEach((k) => {
            const push = m.on ? clamp(1 - Math.abs(k.x - m.x) / 55) * Math.sign(k.x - m.x) * 14 : 0
            for (let y = 0; y < k.h; y += g.size.cellH) {
                const u = y / k.h, x = k.x + Math.sin(t * 0.9 + k.p + u * 5) * 7 * u + push * u * u, w = 1 + 3.4 * Math.abs(Math.sin(u * 13 + k.p)) * (1 - u * 0.6)
                g.each(x - w, g.H - y, x + w, g.H - y, (_px, _py, c, r) => g.cell(c, r, g.shade(kelp, u * 0.75 + 0.1, c, r), '{'))
            }
        })
        fish.forEach((f) => {
            if (m.on) { const dx = f.x - m.x, dy = f.y - m.y, d = Math.hypot(dx, dy); if (d < 95) { f.push += (dx / Math.max(d, 1) * 150 - f.push) * dt * 4; f.rise += (dy / Math.max(d, 1) * 90 - f.rise) * dt * 4 } }
            f.push *= Math.pow(0.25, dt); f.rise *= Math.pow(0.25, dt)
            const v = f.v + f.push
            f.x += v * dt; f.y += (f.rise + (f.home - f.y) * 0.5) * dt
            if (f.x < -40) f.x = g.W + 40
            if (f.x > g.W + 40) f.x = -40
            sprite(g, f.x, f.y + Math.sin(t * 1.4 + f.p) * 3, FISH[f.kind], coats[f.coat], v < 0)
        })
        m.taps.forEach((tap) => { for (let i = 0; i < 16; i++) bubbles.push({ x: tap.x + rnd(-14, 14), y: tap.y + rnd(-10, 10), r: rnd(1.4, 4.6), p: rnd(0, TAU) }) })
        next -= dt
        if (next < 0) { const x = rnd(0, g.W); for (let i = 0; i < 4; i++) bubbles.push({ x: x + rnd(-4, 4), y: g.H - bed(x) - i * 9, r: rnd(1.4, 3.6), p: rnd(0, TAU) }); next = rnd(0.7, 2) }
        for (let i = bubbles.length - 1; i >= 0; i--) {
            const b = bubbles[i]
            b.y -= (24 + b.r * 6) * dt; b.x += Math.sin(t * 3 + b.p) * 9 * dt
            if (b.y < 0) { bubbles.splice(i, 1); continue }
            if (b.r < 2.5) g.dot(b.x, b.y, light[8], 'o')
            else g.each(b.x - b.r - 1, b.y - b.r - 1, b.x + b.r + 1, b.y + b.r + 1, (px, py, c, r) => { if (Math.abs(Math.hypot(px - b.x, py - b.y) - b.r) < 1.4) g.cell(c, r, light[8], 'o') })
        }
    }
} }

export const desert: Scene = { name: 'Desert dusk', make: (g, dark) => {
    const puff = pick(dark, ['#5a3f66', '#a35d72', '#f29a78'], ['#e9bfc4', '#f6cdbd', '#fce0cd'])
    const sun = pick(dark, ['#ff5f4a', '#ff9f4f', '#ffdc7d'], ['#ee6248', '#f79a4b', '#fcc866'])
    const farRock = [pick(dark, ['#5a3454', '#77466a'], ['#e3bfc6', '#d6a9b6']), pick(dark, ['#6c3f5f', '#8a5273'], ['#edcfd2', '#e0b8c1'])]
    const layers = [pick(dark, ['#7a3038', '#a94a45'], ['#c4705f', '#d98c76']), pick(dark, ['#9a4538', '#cf6e4e'], ['#d98a68', '#eaa986']), pick(dark, ['#6a2a38', '#8f3f45'], ['#b4605a', '#cb7d70'])]
    const sand = pick(dark, ['#7a4a3a', '#c07c50', '#efb072'], ['#dda66f', '#eac191', '#f6dcb9'])
    const green = pick(dark, ['#1f5a48', '#3f8f68', '#7cc78e'], ['#2f7558', '#569a75', '#93c7a0'])
    const brush = pick(dark, ['#7a5a3a', '#b98f5c'], ['#8f6a42', '#b8905f'], 5)
    const bloom = ramp([dark ? '#ff9ec4' : '#e0719f'], 1)[0]
    const dune = (x: number): number => g.ground * (0.2 + 0.13 * noise(x / 240, 521))
    const sx = g.W * 0.47, sr = Math.min(g.ground * 0.25, 58), sy = g.H - g.ground * 0.46
    const mesa = (cx: number, w: number, h: number, colours: number[][], base: number): void => g.each(cx - w * 0.75, base - h, cx + w * 0.75, base, (px, py, c, r) => {
        const v = (py - base + h) / h, half = w * 0.5 * (v < 0.1 ? 0.9 : v < 0.55 ? 0.84 + 0.02 * Math.sin(v * 40) : 0.84 + Math.pow((v - 0.55) / 0.45, 1.3) * 0.62)
        const ragged = (noise(py / 6, Math.floor(cx)) - 0.5) * 5
        if (Math.abs(px - cx) + ragged > half || v < noise(px / 15, 523) * 0.08) return
        const band = colours[Math.floor(v * 7 + noise(px / 60, 527)) % colours.length]
        g.cell(c, r, g.shade(band, 0.75 - (px - cx) / w * 0.75 - v * 0.15, c, r), '#')
    })
    const cactus = (x: number, h: number, s: number): void => {
        const base = g.H - dune(x) + 6, w = Math.max(3.4, h * 0.075)
        const limb = (x0: number, y0: number, y1: number, r: number): void => g.each(x0 - r, y0 - r, x0 + r, y1, (px, py, c, row) => {
            if (py < y0 && Math.hypot(px - x0, py - y0) > r) return
            g.cell(c, row, g.shade(green, 0.85 - (px - x0 + r) / (r * 2) * 0.75 + (Math.floor((px - x0 + r) / 2.7) % 2 ? 0.12 : -0.08), c, row), '|')
        })
        limb(x, base - h, base, w)
        for (const [side, at, up] of [[-1, 0.46 + hash(s, 1) * 0.1, 0.3], [1, 0.58 + hash(s, 2) * 0.1, 0.24]]) {
            const ax = x + side * w * 2.7, y = base - h * at
            rect(g, Math.min(x, ax), y - w * 0.7, Math.max(x, ax), y + w * 0.7, (_u, v, c, r) => g.shade(green, 0.7 - v * 0.5, c, r))
            limb(ax, y - h * up, y + w * 0.7, w * 0.72)
        }
        if (s % 2) disc(g, x, base - h - w, 2.8, () => bloom, '*')
    }
    g.still(() => {
        disc(g, sx, sy, sr, (_u, v, c, r) => v > 0.05 && (v * 7) % 1 < 0.3 ? null : g.shade(sun, 0.55 - v * 0.55, c, r), '#')
        const floor = g.H - g.ground * 0.2
        for (let x = -30, i = 0; x < g.W + 60; x += 100 + hash(i, 531) * 130, i++) if (Math.abs(x - sx) > sr * 1.7) mesa(x, 70 + hash(i, 533) * 70, g.roof(x) * (0.28 + hash(i, 535) * 0.2) - g.ground * 0.12 + 20, farRock, floor)
        const spots = g.W < 560 ? [0.1, 0.95] : [0.07, 0.25, 0.74, 0.95]
        spots.forEach((at, i) => { const x = at * g.W; mesa(x, Math.min(150, g.W * 0.24) * (0.6 + hash(i, 537) * 0.6), g.roof(x) * (0.68 + hash(i, 539) * 0.2) - g.ground * 0.2, layers, floor) })
        g.hills(dune, (d, x, c, r, tall) => g.shade(sand, 0.95 - d / tall * 0.6 - 0.3 * Math.pow(Math.abs(Math.sin(x / 46 + d / 11)), 6), c, r), '~')
        for (let x = 34, i = 0; x < g.W; x += (76 + hash(i, 541) * 120) * roomy(g), i++) cactus(x, g.roof(x) * (0.26 + 0.24 * hash(i, 543)), i)
        for (let i = 0; i < g.W / 34; i++) { const x = hash(i, 545) * g.W, y = g.H - dune(x) * (0.25 + hash(i, 546) * 0.7); for (let k = -3; k <= 3; k++) line(g, x, y, x + k * 2.4, y - 7 + Math.abs(k), brush[2], 0, '\\') }
    })
    const drifting = clouds(g, Math.max(2, Math.round(g.W / 330)), puff, 1.1)
    const twinkle = stars(g, dark, 0.25)
    interface Weed { x: number; y: number; v: number; up: number; r: number; spin: number }
    const roll = (x: number, v: number): Weed => ({ x, y: 0, v, up: 0, r: rnd(7, 11), spin: rnd(0, TAU) })
    const weeds = [roll(-60, 52)]
    let wait = 9
    return (dt, t, m) => {
        twinkle(t, m); drifting(dt)
        wait -= dt
        if (wait < 0) { weeds.push(roll(-20, rnd(40, 80))); wait = rnd(9, 18) }
        m.taps.forEach((tap) => { const w = roll(tap.x, rnd(60, 110)); w.y = Math.max(0, g.H - dune(tap.x) - tap.y); weeds.push(w) })
        for (let i = weeds.length - 1; i >= 0; i--) {
            const w = weeds[i]
            w.x += w.v * dt; w.up -= 210 * dt; w.y += w.up * dt; w.spin += w.v / w.r * dt
            if (w.y < 0) { w.y = 0; w.up = rnd(28, 74) }
            if (w.x > g.W + 30 || weeds.length > 9 && i === 0) { weeds.splice(i, 1); continue }
            const cy = g.H - dune(w.x) * 0.78 - w.y - w.r
            g.each(w.x - w.r, cy - w.r, w.x + w.r, cy + w.r, (px, py, c, r) => {
                const d = Math.hypot(px - w.x, py - cy) / w.r, a = Math.atan2(py - cy, px - w.x) - w.spin
                if (d < 1 && (Math.abs(Math.sin(a * 3 + d * 5)) < 0.34 || Math.abs(Math.sin(a * 2 - d * 7)) < 0.24 || d > 0.86 && hash(c, r) > 0.4)) g.cell(c, r, brush[1 + Math.floor(d * 3)], '@')
            })
        }
    }
} }

export const thunder: Scene = { name: 'Thunderstorm', make: (g, dark) => {
    const storm = pick(dark, ['#2c3350', '#454d70', '#6f789d'], ['#7f8aac', '#9aa4c1', '#bdc5d9'])
    const bright = pick(dark, ['#6d78b0', '#a3addd', '#e3e8ff'], ['#a9b4e0', '#c5cdee', '#e6e9fa'])
    const hillA = pick(dark, ['#222b45', '#33405f'], ['#c9d1e2', '#b1bcd3'])
    const hillB = pick(dark, ['#1c3436', '#2f504c'], ['#87a39c', '#a4bab2'])
    const crown = pick(dark, ['#1f4238', '#35674f'], ['#5c8573', '#83a894'])
    const wood = pick(dark, ['#3f3230', '#5e4a44'], ['#6a5650', '#8a736a'])
    const barn = pick(dark, ['#6b2f38', '#994a4e'], ['#a3525a', '#c07478'])
    const lamp = ramp([dark ? '#ffd77a' : '#f0ad35'], 1)[0]
    const bolt = ramp(dark ? ['#c9d4ff', '#ffffff'] : ['#7a6be0', '#5a4bd0'], 4)
    const wet = pick(dark, ['#5478b8', '#a3c0f0'], ['#6d8fc0', '#9db5d8'], 5)
    const near = (x: number): number => g.ground * (0.15 + 0.15 * noise(x / 250, 551))
    const bx = g.W < 560 ? g.W * 0.3 : g.W * 0.24
    const trees: { x: number; h: number; i: number }[] = []
    for (let x = 26, i = 0; x < g.W; x += (70 + hash(i, 553) * 100) * roomy(g), i++) if (Math.abs(x - bx) > 46) trees.push({ x, h: g.roof(x) * (0.3 + 0.26 * hash(i, 555)), i })
    g.still(() => {
        g.hills((x) => g.roof(x) * (0.32 + 0.46 * noise(x / 250, 557)), (d, _x, c, r, tall) => g.shade(hillA, d / tall, c, r), '^')
        const base = g.H - near(bx) + 5, h = Math.min(46, g.ground * 0.24)
        rect(g, bx - h * 0.6, base - h * 0.62, bx + h * 0.6, base, (u, _v, c, r) => u * 9 % 1 < 0.2 ? barn[1] : g.shade(barn, 0.9 - u * 0.5, c, r), '#')
        g.each(bx - h * 0.72, base - h * 1.08, bx + h * 0.72, base - h * 0.6, (px, py, c, r) => { if (Math.abs(px - bx) / (h * 0.72) < (py - base + h * 1.08) / (h * 0.48)) g.cell(c, r, g.shade(wood, 0.8 - (px - bx) / h * 0.4, c, r), '^') })
        rect(g, bx - 3.4, base - h * 0.5, bx + 3.4, base - h * 0.3, () => lamp, 'o')
        trees.forEach((o) => roundTree(g, o.x, g.H - near(o.x) + 4, o.h, wood, crown, o.i, '&'))
        g.hills(near, (d, _x, c, r, tall) => g.shade(hillB, 1 - d / tall * 0.85, c, r), '"')
    })
    const cover = clouds(g, Math.max(5, Math.round(g.W / 88)), storm, 1.35)
    const drops = Array.from({ length: Math.round(g.W * g.H / 2300) }, () => ({ x: rnd(0, g.W + 90), y: rnd(0, g.H), v: rnd(330, 520), k: Math.random(), c: wet[Math.floor(rnd(0, 5))] }))
    interface Strike { path: [number, number, number][]; age: number; x: number }
    const strikes: Strike[] = []
    const strike = (x: number, end: number): void => {
        const path: Strike['path'] = []
        const run = (px: number, py: number, to: number, w: number): void => {
            while (py < to) {
                const nx = px + rnd(-15, 15) + (w ? (x - px) * 0.12 : rnd(-4, 4)), ny = py + rnd(8, 17)
                path.push([px, py, w], [nx, ny, w])
                if (w && Math.random() < 0.17) run(nx, ny, Math.min(to, ny + rnd(24, 70)), 0)
                px = nx; py = ny
            }
        }
        run(x + rnd(-30, 30), g.sky * 0.55, end, 1)
        strikes.push({ path, age: 0, x })
    }
    let next = 1.6
    return (dt, t, m) => {
        // Always seconds apart: a soft glow in the clouds, never a flashing screen
        next -= dt
        if (next < 0) { const x = rnd(g.W * 0.06, g.W * 0.94); strike(x, g.H - near(x)); next = rnd(4, 9) }
        if (m.taps.length && !strikes.some((s) => s.age < 0.8)) { strike(m.taps[0].x, g.H - near(m.taps[0].x)); next = Math.max(next, 4) }
        drops.forEach((d) => {
            d.y += d.v * dt; d.x -= d.v * dt * 0.3
            if (d.y > g.H - near(d.x) * d.k) { d.y = rnd(-40, 0); d.x = rnd(0, g.W + 90) }
            const middle = smooth(g.sky, g.sky + 90, d.y) * (1 - smooth(g.H - g.ground - 90, g.H - g.ground, d.y))
            if (d.y < g.sky * 0.45 || d.k < middle * 0.55) return
            for (let k = 0; k < 6; k++) g.dot(d.x + k * 0.8, d.y - k * g.size.cellH, fade(d.c, 0.9 - k * 0.14), '/')
        })
        strikes.forEach((s) => {
            s.age += dt
            const left = clamp(1 - s.age / 0.9)
            for (let i = 0; i < s.path.length; i += 2) { const [x0, y0, w] = s.path[i], [x1, y1] = s.path[i + 1]; line(g, x0, y0, x1, y1, fade(bolt[w ? 3 : 1], left), w ? 4 : 0, '#') }
        })
        cover(dt)
        strikes.forEach((s) => {
            const left = clamp(1 - s.age / 1.3) * 0.85
            if (left > 0) g.each(s.x - 190, 0, s.x + 190, g.sky * 1.1, (px, _py, c, r) => { if (g.read(c, r) && hash(c, r) < left * (1 - Math.abs(px - s.x) / 190)) g.cell(c, r, g.shade(bright, 0.6, c, r), 'O') })
        })
        while (strikes.length && strikes[0].age > 1.3) strikes.shift()
    }
} }

export const fireworks: Scene = { name: 'Fireworks', make: (g, dark) => {
    const haze = [pick(dark, ['#252b4d', '#38406b'], ['#c9cfe8', '#b1b9db']), pick(dark, ['#2c2a52', '#433f75'], ['#d2cdea', '#bdb6de'])]
    const lamp = pick(dark, ['#ffb84d', '#ffe3a0'], ['#ee9f28', '#fbd584'], 5)
    const sea = pick(dark, ['#141f42', '#25396a', '#4460a0'], ['#8fa3d1', '#abbbe0', '#cad5ee'], 14)
    const foam = pick(dark, ['#5a78b8', '#8fa9de'], ['#d5def2', '#e6ebf8'], 4)
    const colours = (dark ? [['#ff5f7a', '#ffc2cb'], ['#ffc23d', '#fff0b8'], ['#5ad1ff', '#d3f4ff'], ['#7dff9b', '#dcffe3'], ['#c78bff', '#ecd9ff'], ['#ff914d', '#ffdcc2']]
        : [['#d92f55', '#f07a90'], ['#dc9200', '#f3bd3f'], ['#1a87c9', '#5cb6e6'], ['#1f9d57', '#63c88c'], ['#8443d1', '#b485ea'], ['#e0601c', '#f59a62']]).map((c) => ramp(c, 6))
    const twinkle = stars(g, dark, 0.35)
    const level = g.H - g.ground * 0.34
    g.still(() => {
        buildings(g, 571, level, { width: [18, 24], height: (x, k) => (g.roof(x) - g.ground * 0.34) * (0.1 + k * 0.5), walls: haze, lit: 0 })
            .forEach((w) => { if (w.p > 0.55) g.dot(w.x, w.y, lamp[Math.floor(w.p * 5)], 'o') })
        rect(g, 0, level - 5, g.W, level, (_u, _v, c, r) => haze[0][1 + (hash(c, r) > 0.5 ? 1 : 0)])
    })
    const surface = water(g, level, sea, foam)
    interface Spark { x: number; y: number; vx: number; vy: number; age: number; life: number; c: number[]; tail: number; pop?: boolean }
    const rockets: { x: number; y: number; to: number; vx: number; c: number }[] = []
    const sparks: Spark[] = []
    const launch = (x: number, to: number): void => { rockets.push({ x, y: level - 6, to, vx: rnd(-10, 10), c: Math.floor(rnd(0, 6)) }) }
    const burst = (x: number, y: number, c: number): void => {
        const kind = Math.floor(rnd(0, 5)), size = rnd(0.95, 1.4) * Math.min(1.1, g.sky / 100), n = kind === 2 ? 46 : 92
        for (let i = 0; i < n; i++) {
            const a = i / n * TAU + rnd(-0.04, 0.04)
            let v = 100 * Math.sqrt(rnd(0.05, 1)), colour = colours[c], life = rnd(1.1, 1.9), tail = 3
            if (kind === 1) v = i % 2 ? 98 : 54, colour = colours[i % 2 ? c : (c + 1) % 6] // Two rings
            if (kind === 2) v = rnd(48, 84), life = rnd(2, 3), tail = 9, colour = colours[1] // Golden willow
            if (kind === 3) v = 38 * (1.7 - Math.sin(a) + Math.sin(a) * Math.sqrt(Math.abs(Math.cos(a))) / (Math.sin(a) + 1.4)) // Heart
            sparks.push({ x, y, vx: Math.cos(a) * v * size, vy: (kind === 3 ? -1 : 1) * Math.sin(a) * v * size, age: 0, life, c: colour, tail, pop: kind === 4 && i % 6 === 0 })
        }
    }
    let next = 0.4
    return (dt, t, m) => {
        twinkle(t, m)
        surface(t, { x: 0, y: 0, on: false })
        next -= dt
        if (next < 0 && rockets.length < 5) { launch(rnd(g.W * 0.06, g.W * 0.94), g.sky * rnd(0.3, 0.8)); next = Math.random() < 0.25 ? 0.25 : rnd(0.8, 2) }
        m.taps.forEach((tap) => launch(tap.x, Math.min(tap.y, level - 60)))
        for (let i = rockets.length - 1; i >= 0; i--) {
            const r = rockets[i]
            r.y -= (110 + (r.y - r.to) * 1.25) * dt; r.x += r.vx * dt
            for (let k = 0; k < 9; k++) g.dot(r.x - r.vx * k * 0.012 + (k ? rnd(-0.8, 0.8) : 0), r.y + k * g.size.cellH, fade(colours[1][4], 1 - k / 9), '|')
            if (r.y <= r.to + 4) { burst(r.x, r.y, r.c); rockets.splice(i, 1) }
        }
        for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i]
            s.age += dt
            const drag = Math.pow(0.32, dt)
            s.vx *= drag; s.vy = s.vy * drag + 26 * dt; s.x += s.vx * dt; s.y += s.vy * dt
            if (s.age > s.life) {
                if (s.pop && sparks.length < 900) for (let k = 0; k < 9; k++) sparks.push({ x: s.x, y: s.y, vx: Math.cos(k / 9 * TAU) * 34, vy: Math.sin(k / 9 * TAU) * 34, age: 0.6, life: 1.2, c: colours[1], tail: 1 })
                sparks.splice(i, 1); continue
            }
            const left = clamp((s.life - s.age) / s.life * 1.6)
            for (let k = 0; k < s.tail; k++) g.dot(s.x - s.vx * k * 0.03, s.y - s.vy * k * 0.03, fade(s.c[Math.max(0, 5 - Math.floor(s.age * 2.4) - (k >> 1))], left * (1 - k / s.tail)), k ? '.' : '*')
            if (s.life > 1.3) g.dot(s.x + g.size.cellW, s.y, fade(s.c[4], left), '*')
            // Colours shimmer on the water under each burst
            if (i % 2 === 0 && s.y < level) { const y = level + 3 + (level - s.y) / level * (g.H - level) * 1.1 + Math.sin(t * 3 + s.x * 0.2) * 2; if (y < g.H) { g.dot(s.x + Math.sin(y + t * 2) * 4, y, fade(s.c[3], left * 0.85), '-'); g.dot(s.x + Math.sin(y + t * 2) * 4 + g.size.cellW, y, fade(s.c[2], left * 0.7), '-') } }
        }
    }
} }

