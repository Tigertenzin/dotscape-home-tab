import { clamp, fade, hash, noise, ramp, rnd, smooth } from '../stage'
import { TAU, branch, clouds, clump, disc, line, mist, moon, pick, roomy, roundTree, sprite, stars, water, type Scene } from './shared'

const BUTTERFLY = [['a..a', 'aaaa', '.bb.', 'a..a'], ['.aa.', '.bb.', '.bb.', '....']]

export const tulips: Scene = { name: 'Tulip field', make: (g, dark) => {
    const far = pick(dark, ['#2c4a45', '#47695c'], ['#cfe3d6', '#b4d0bf'])
    const leaf = pick(dark, ['#22603f', '#3f9a62', '#7ac98a'], ['#2f7d50', '#56a771', '#94cba0'])
    const petals = [['#c2334d', '#ff7a84'], ['#d98a1f', '#ffd166'], ['#c14a8a', '#ff9fc9'], ['#7a4bc2', '#bd98ff'], ['#d9562c', '#ff9c6b']]
        .map(([a, b]) => ramp(dark ? [a, b] : [a, b], 6))
    const sun = pick(dark, ['#ffb07a', '#ffdf9a', '#fff3c9'], ['#f7a35f', '#fbcf7d', '#fde6a8'])
    const pale = pick(dark, ['#8fa9ae', '#d5e6e4'], ['#dcebe6', '#c4dcd6'], 5)
    const wood = pick(dark, ['#5c4038', '#94695a'], ['#5f3f38', '#8f6456'])
    const field = g.ground * 0.5, level = g.H - field, sr = Math.min(g.ground * 0.19, 44), sx = g.W * 0.64
    g.still(() => {
        disc(g, sx, level - sr * 0.9, sr, (_u, v, c, r) => g.shade(sun, 0.7 - v * 0.3, c, r), '#')
        g.hills((x) => field + g.ground * 0.2 * noise(x / 240, 401), (d, _x, c, r, tall) => g.shade(far, 0.4 + d / tall, c, r), '^')
        for (let x = 20, i = 0; x < g.W; x += (60 + hash(i, 403) * 120) * roomy(g), i++) if (Math.abs(x - sx) > sr * 1.5) roundTree(g, x, level + 3, g.roof(x) * 0.2 + 8, wood, far.map((c) => c), i, '&')
        // Rows of colour that widen towards the viewer
        g.each(0, level, g.W, g.H, (px, py, c, r) => {
            const d = (py - level) / field
            const row = Math.floor(Math.pow(d, 0.62) * 9), within = Math.pow(d, 0.62) * 9 % 1
            const colours = petals[row % petals.length]
            const bloom = d < 0.6 && within < 0.56 && hash(c, r) < 0.94 - d * 0.3
            g.cell(c, r, bloom ? g.shade(colours, 0.8 - within, c, r) : g.shade(leaf, 0.7 - within * 0.5 - d * 0.15, c, r), bloom ? 'v' : '|')
        })
    })
    const flowers = Array.from({ length: Math.round(g.W / 9.5) }, (_, i) => {
        const near = i % 2
        return { x: i * 9.5 + rnd(-3, 3), h: field * (near ? 0.2 : 0.4) * rnd(0.86, 1.2), c: petals[Math.floor(hash(i, 409) * 5)], p: rnd(0, TAU), size: near ? 1.35 : 1 }
    }).sort((a, b) => b.h - a.h)
    const fog = mist(g, pale, level - g.ground * 0.26, level + field * 0.24, 0.75)
    const drifting = clouds(g, Math.max(2, Math.round(g.W / 300)), pick(dark, ['#6a6f86', '#b7a6a6', '#f6dcc0'], ['#d9e0ea', '#efe6e2', '#fdf1e0']), 1)
    const flies = Array.from({ length: 5 }, (_, i) => ({ x: rnd(0, g.W), y: level - rnd(0, 20), p: rnd(0, TAU), c: petals[i][5] }))
    const loose: { x: number; y: number; vx: number; vy: number; age: number; c: number }[] = []
    return (dt, t, m) => {
        drifting(dt)
        fog(t)
        flowers.forEach((f) => {
            const push = m.on && m.y > g.H - field * 1.2 ? clamp(1 - Math.abs(f.x - m.x) / 60) * Math.sign(f.x - m.x) * 10 : 0
            const bend = Math.sin(t * 1.1 + f.x * 0.02) * 2.4 + Math.sin(t * 1.9 + f.p) * 0.9 + push
            for (let y = 0; y < f.h; y += g.size.cellH) g.dot(f.x + bend * Math.pow(y / f.h, 2), g.H - y, leaf[Math.floor(clamp(y / f.h * 0.7 + 0.15) * 9)], '|')
            const x = f.x + bend, y = g.H - f.h, s = 5.6 * f.size
            g.each(x - s, y - s * 1.7, x + s, y + s * 0.8, (px, py, c, r) => {
                const u = (px - x) / s, v = (py - y) / s
                const wide = v > 0 ? Math.sqrt(clamp(1 - v * v / 0.64)) * 0.95 : 0.95 - 0.16 * -v
                const rim = -1.7 + Math.abs((u * 1.5 + 9.5) % 1 - 0.5) * 1.1
                if (Math.abs(u) < wide && v > rim) g.cell(c, r, g.shade(f.c, 0.72 - u * 0.4 - v * 0.22, c, r), 'U')
            })
        })
        m.taps.forEach((tap) => { for (let i = 0; i < 26; i++) loose.push({ x: tap.x, y: tap.y, vx: rnd(-90, 90), vy: rnd(-120, 10), age: 0, c: petals[Math.floor(rnd(0, 5))][4] }) })
        for (let i = loose.length - 1; i >= 0; i--) {
            const b = loose[i]
            b.age += dt; b.vx *= 0.97; b.vy = b.vy * 0.96 + 60 * dt; b.x += b.vx * dt; b.y += b.vy * dt
            if (b.age > 2.2) loose.splice(i, 1)
            else { g.dot(b.x, b.y, fade(b.c, 2.2 - b.age), ','); g.dot(b.x + g.size.cellW, b.y, fade(b.c, 2.2 - b.age), ',') }
        }
        flies.forEach((f) => {
            f.x = (f.x + (9 + Math.sin(t * 0.7 + f.p) * 16) * dt + g.W) % g.W
            f.y = level - g.ground * 0.02 + Math.sin(t * 1.3 + f.p) * 13 + Math.sin(t * 0.4 + f.p * 2) * 16
            sprite(g, f.x, f.y, BUTTERFLY[Math.sin(t * 13 + f.p) > 0 ? 0 : 1], { a: f.c, b: leaf[0] }, false, 1.5)
        })
    }
} }

const FROG = ['..ee....', '.eoeg...', 'ggggggg.', 'gwwwgggg', '.ggggggg', 'gg.gg.gg']
export const pond: Scene = { name: 'Lily pond', make: (g, dark) => {
    const puff = pick(dark, ['#5d4270', '#a7638d', '#f0a3b0'], ['#e6bfdc', '#f3cddd', '#fbe2e4'])
    const hill = pick(dark, ['#2b4250', '#3f5f66'], ['#c4dad9', '#a8c8c6'])
    const bush = pick(dark, ['#245040', '#3d7a5b'], ['#7fb096', '#a3c9b2'])
    const pool = pick(dark, ['#1f3b5c', '#4a5b8f', '#a9709f', '#f0a6b4'], ['#6f9cc0', '#a5add6', '#dcb3d3', '#f6ccd4'], 14)
    const gleam = pick(dark, ['#ffd3cf', '#fff1ea'], ['#fbe3e4', '#fff6f4'], 4)
    const pad = pick(dark, ['#1f6b45', '#3fa268', '#83d08e'], ['#2f8054', '#58aa73', '#9ad0a0'])
    const bloom = pick(dark, ['#f08fb8', '#ffe3ee'], ['#e27aa6', '#fbd0e0'], 5)
    const reed = pick(dark, ['#2f6a4c', '#6aa873'], ['#3f8560', '#7fb88b'])
    const tip = ramp([dark ? '#a8744c' : '#8a5a38'], 1)[0]
    const frog = { g: pad[8], e: pad[9], w: gleam[1], o: ramp(['#20241f'], 1)[0] }
    const level = g.H - g.ground * 0.52, deep = g.H - level
    const drifting = clouds(g, Math.max(2, Math.round(g.W / 320)), puff, 1)
    const surface = water(g, level, pool, gleam)
    const count = Math.max(5, Math.round(g.W / 92))
    const pads = Array.from({ length: count }, (_, i) => {
        const d = 0.2 + hash(i, 421) * 0.68
        return { x: (i + 0.5 + (hash(i, 422) - 0.5) * 0.6) / count * g.W, y: level + deep * d, r: 17 + d * 27, notch: hash(i, 423) * TAU, flower: hash(i, 424) > 0.5 }
    }).sort((a, b) => a.y - b.y)
    const frogs = [1, Math.floor(pads.length * 0.6)].map((at, i) => ({ at, from: at, hop: 1, wait: 4 + i * 3, flip: i === 1 }))
    const reeds = Array.from({ length: Math.round(clamp(g.W / 22, 16, 54)) }, (_, i) => {
        const side = i & 1, u = Math.pow(Math.random(), 1.4) * Math.min(0.16, 110 / g.W)
        const x = side ? g.W * (1 - u) : g.W * u
        return { x, h: g.roof(x) * rnd(0.34, 0.72), p: rnd(0, TAU), tail: i % 3 === 0, c: rnd(2, 9) }
    })
    g.still(() => {
        g.hills((x) => deep + (g.roof(x) - deep) * (0.15 + 0.7 * noise(x / 260, 431)), (d, _x, c, r, tall) => g.shade(hill, d / tall * 1.4, c, r), '^')
        for (let x = 0, i = 0; x < g.W; x += 16 + hash(i, 433) * 16, i++) clump(g, x, level, 9 + hash(i, 434) * 10, bush, '&', 0.94)
    })
    const rings: { x: number; y: number; age: number }[] = []
    const hop = (f: typeof frogs[number]): void => {
        if (f.hop < 1) return
        const free = pads.map((_p, i) => i).filter((i) => i !== f.at && !frogs.some((o) => o.at === i) && Math.abs(pads[i].x - pads[f.at].x) < 260)
        if (!free.length) return
        f.from = f.at; f.at = free[Math.floor(rnd(0, free.length))]; f.hop = 0; f.flip = pads[f.at].x > pads[f.from].x; f.wait = rnd(5, 12)
    }
    return (dt, t, m) => {
        drifting(dt)
        surface(t, m)
        m.taps.forEach((tap) => { if (tap.y > level - 10) rings.push({ x: tap.x, y: Math.max(level + 4, tap.y), age: 0 }); frogs.forEach((f) => { if (Math.abs(pads[f.at].x - tap.x) < 170) hop(f) }) })
        rings.forEach((k) => {
            k.age += dt
            for (const lag of [0, 0.35]) {
                const r = (k.age - lag) * 42
                if (r > 0) for (let a = 0; a < TAU; a += 0.05) { const y = k.y + Math.sin(a) * r * 0.4; if (y > level) g.dot(k.x + Math.cos(a) * r, y, fade(gleam[3], 1.6 - k.age), '~') }
            }
        })
        while (rings.length && rings[0].age > 1.6) rings.shift()
        pads.forEach((p, i) => {
            const y = p.y + Math.sin(t * 0.9 + i) * 1.2
            g.each(p.x - p.r, y - p.r * 0.42, p.x + p.r, y + p.r * 0.42, (px, py, c, r) => {
                const u = (px - p.x) / p.r, v = (py - y) / (p.r * 0.42)
                const gap = Math.abs((Math.atan2(v, u) - p.notch + TAU * 1.5) % TAU - Math.PI)
                if (u * u + v * v < 1 && gap > 0.26) g.cell(c, r, g.shade(pad, 0.55 - v * 0.3 + (u * u + v * v > 0.76 ? 0.3 : 0), c, r), 'o')
            })
            if (p.flower && !frogs.some((f) => f.at === i || f.from === i && f.hop < 1)) for (let k = -2; k <= 2; k++) line(g, p.x, y - 1, p.x + k * p.r * 0.17, y - p.r * (0.46 - Math.abs(k) * 0.09), bloom[4 - Math.abs(k)], 3, 'w')
        })
        frogs.forEach((f) => {
            f.wait -= dt
            if (f.wait < 0) hop(f)
            const a = pads[f.from], b = pads[f.at]
            if (f.hop < 1) { f.hop = Math.min(1, f.hop + dt * 1.7); if (f.hop === 1) rings.push({ x: b.x, y: b.y, age: 0.4 }) }
            const k = f.hop
            sprite(g, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * 44 - 11, FROG, frog, f.flip, 2)
        })
        reeds.forEach((r) => {
            const near = m.on ? clamp(1 - Math.abs(r.x - m.x) / 50) * Math.sign(r.x - m.x) * 9 : 0
            const bend = Math.sin(t * 0.9 + r.p) * 4 + near
            for (let y = 0; y < r.h; y += g.size.cellH) {
                const u = y / r.h, x = r.x + bend * u * u, tail = r.tail && u > 0.76 && u < 0.94
                g.dot(x, g.H - y, tail ? tip : reed[Math.floor(clamp(u * 0.5 + r.c / 18) * 9)], '|')
                if (tail) { g.dot(x + g.size.cellW, g.H - y, tip, '|'); g.dot(x - g.size.cellW, g.H - y, tip, '|') }
            }
        })
    }
} }

export const lanterns: Scene = { name: 'Lantern night', make: (g, dark) => {
    const wood = pick(dark, ['#4a3540', '#7a5866'], ['#5f3f48', '#8f6470'])
    const pink = pick(dark, ['#8f4a7a', '#cf7aa8', '#f7bcd6'], ['#b9689a', '#db93ba', '#f0c2d8'])
    const hillA = pick(dark, ['#26304f', '#384670'], ['#cdd2ea', '#b5bce0'])
    const hillB = pick(dark, ['#1f3a48', '#33606a'], ['#8fb0bd', '#aac6cf'])
    const paper = pick(dark, ['#ff7a3d', '#ffb14f', '#ffe08f'], ['#ee6a2c', '#f79c3b', '#fbc968'])
    const twinkle = stars(g, dark, 0.7)
    g.still(() => {
        moon(g, dark, Math.min(g.W * 0.5, g.W - 160), g.sky * 0.42, Math.min(28, g.sky * 0.3), false)
        g.hills((x) => g.roof(x) * (0.3 + 0.42 * noise(x / 300, 441)), (d, _x, c, r, tall) => g.shade(hillA, d / tall, c, r), '^')
        const near = (x: number): number => g.ground * (0.14 + 0.15 * noise(x / 260, 443))
        for (let x = 46, i = 0; x < g.W; x += (100 + hash(i, 445) * 110) * roomy(g), i++) roundTree(g, x, g.H - near(x) + 4, g.roof(x) * (0.4 + 0.24 * hash(i, 446)), wood, pink, i + 9)
        g.hills(near, (d, _x, c, r, tall) => hash(c * 5, r * 3) > 0.985 ? pink[7] : g.shade(hillB, 0.95 - d / tall * 0.8, c, r), '"')
        const bloom = (x: number, y: number, size: number): void => clump(g, x, y, size, pink, '@', 0.9)
        branch(g, 1, wood, 71, bloom); branch(g, -1, wood, 46, bloom)
    })
    interface Lantern { x: number; y: number; v: number; s: number; p: number; k: number }
    const lift = (x: number, y: number, k = Math.random()): Lantern => ({ x, y, v: rnd(7, 15), s: rnd(0.8, 1.5), p: rnd(0, TAU), k })
    const flock = Array.from({ length: Math.round(clamp(g.W / 28, 11, 48)) }, () => lift(rnd(0, g.W), rnd(0, g.H * 0.96)))
    return (dt, t, m) => {
        twinkle(t, m)
        m.taps.forEach((tap) => { flock.push(lift(tap.x, tap.y, 1)); if (flock.length > 60) flock.shift() })
        flock.forEach((l, i) => {
            l.y -= l.v * dt; l.x += Math.sin(t * 0.5 + l.p) * 5 * dt
            if (m.on) { const dx = l.x - m.x, d = Math.hypot(dx, l.y - m.y); if (d < 70) l.x += dx / Math.max(d, 1) * 34 * dt }
            if (l.y < -16) { flock[i] = lift(rnd(0, g.W), g.H + 8); return }
            const middle = smooth(g.sky, g.sky + 80, l.y) * (1 - smooth(g.H - g.ground - 80, g.H - g.ground, l.y))
            if (l.k < middle * 0.5) return
            const w = 6.4 * l.s, h = 8.2 * l.s, light = 0.8 + 0.2 * noise(t * 3 + l.p, 7)
            g.each(l.x - w * 2.2, l.y - h * 2, l.x + w * 2.2, l.y + h * 2, (px, py, c, r) => {
                const u = (px - l.x) / w, v = (py - l.y) / h
                if (Math.abs(v) < 1 && Math.abs(u) < 0.98 - Math.max(0, v) * 0.34) g.cell(c, r, fade(g.shade(paper, 0.35 + v * 0.45 - Math.abs(u) * 0.25 + 0.2, c, r), light), 'O')
                else { const d = Math.hypot(u, v) / 2.1; if (d < 1 && hash(c, r) < 0.2 * (1 - d)) g.cell(c, r, fade(paper[5], 0.7), '.') }
            })
        })
    }
} }
