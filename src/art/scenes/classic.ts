/** The first seven scenes. */
import { clamp, fade, hash, noise, peaks, ramp, rnd, smooth } from '../stage'
import { TAU, branch, clouds, clump, drift, moon, pick, roomy, stars, type Scene } from './shared'

export const snow: Scene = { name: 'Snowy pines', make: (g, dark) => {
    const far = pick(dark, ['#31405e', '#46597d'], ['#cfdaee', '#b4c4e0'])
    const cap = pick(dark, ['#7f94bb', '#dfe9fb'], ['#dde6f6', '#edf2fb'])
    const back = pick(dark, ['#1f3f3b', '#33625a'], ['#8fb5ab', '#a9c9c0'])
    const pine = pick(dark, ['#1d5a45', '#2f8461', '#63b98d'], ['#2c6e55', '#3f8f6e', '#77b99a'])
    const white = pick(dark, ['#8fa6cf', '#e4ecfc'], ['#a9bce0', '#d5e0f4'])
    const bark = ramp([dark ? '#7a5d4b' : '#7d5d49'], 1)
    const bulbs = pick(dark, ['#ffd35c', '#ff8f6b', '#8fd6ff'], ['#e39a12', '#d8533a', '#3b8fd0'], 3)
    const lights: { x: number; y: number; c: number; p: number }[] = []
    const snowline = (x: number): number => g.ground * (0.13 + 0.09 * noise(x / 210, 5))
    const tree = (x: number, base: number, h: number, colours: number[], front: boolean): void => {
        const tiers = Math.max(3, Math.round(h / 24))
        g.each(x - h * 0.3, base - h, x + h * 0.3, base, (px, py, c, r) => {
            const t = (py - base + h) / (h * 0.93)
            if (t > 1) { if (Math.abs(px - x) < h * 0.028 + 1) g.cell(c, r, bark[0], '|'); return }
            const step = t * tiers % 1
            const half = h * 0.27 * (t * 0.72 + step * 0.28) * (0.4 + 0.6 * smooth(0, 0.25, t)) + 0.8
            const off = (px - x) / half
            if (Math.abs(off) > 1) return
            if (front && step > 0.66 + Math.abs(off) * 0.16 && hash(c, r) > 0.3) g.cell(c, r, g.shade(white, 0.7 - off * 0.3, c, r), '*')
            else g.cell(c, r, g.shade(colours, 0.62 - off * 0.45 - step * 0.2, c, r), px < x ? '/' : '\\')
            if (front && hash(c * 7, r * 5) > 0.99) lights.push({ x: px, y: py, c: bulbs[Math.floor(hash(r, c) * 3)], p: hash(c, r) * TAU })
        })
    }
    g.still(() => {
        g.hills((x) => g.roof(x) * (0.38 + 0.52 * noise(x / 170, 1)), (d, x, c, r, tall) =>
            d < tall * (0.16 + 0.14 * noise(x / 16, 9)) ? g.shade(cap, 0.9 - d / tall * 2.6, c, r) : g.shade(far, d / tall, c, r), '^')
        for (let x = 6, i = 0; x < g.W; x += (13 + hash(i, 2) * 17) * roomy(g), i++) tree(x, g.H - snowline(x) * 0.8, g.roof(x) * (0.26 + 0.16 * hash(i, 3)), back, false)
        for (let x = 22, i = 0; x < g.W; x += (52 + hash(i, 6) * 95) * roomy(g), i++) tree(x, g.H - snowline(x) * 0.62, g.roof(x) * (0.46 + 0.4 * hash(i, 7)), pine, true)
        g.hills((x) => snowline(x), (d, _x, c, r, tall) => g.shade(white, 1 - d / tall * 0.8, c, r), '~')
    })
    const fall = drift(g, { per: 2100, colours: white.slice(3), glyph: '*', fall: [14, 34], sway: 9, shapes: [[[0, 0]], [[0, 0], [1, 0], [0, 1], [1, 1]]] })
    return (dt, t, m) => {
        lights.forEach((l) => {
            const colour = fade(l.c, 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 2.2 + l.p)))
            for (let k = 0; k < 4; k++) g.dot(l.x + (k & 1) * g.size.cellW, l.y + (k >> 1) * g.size.cellH, colour, 'o')
        })
        fall(dt, t, m)
    }
} }

export const petals: Scene = { name: 'Cherry blossoms', make: (g, dark) => {
    const wood = pick(dark, ['#5c4038', '#94695a'], ['#5f3f38', '#8f6456'])
    const pink = pick(dark, ['#c9628d', '#f39abd', '#ffdbe8'], ['#d5608f', '#ee93b7', '#f9c8da'])
    const hillA = pick(dark, ['#2c4a45', '#3d655a'], ['#c3ddcf', '#aacdbb'])
    const hillB = pick(dark, ['#2f6146', '#58996b'], ['#5f9d74', '#8dc09a'])
    g.still(() => {
        g.hills((x) => g.roof(x) * (0.34 + 0.4 * noise(x / 330, 21)), (d, _x, c, r, tall) => g.shade(hillA, d / tall, c, r), '^')
        // A row of small cherry trees on the near hill
        const near = (x: number): number => g.ground * (0.16 + 0.17 * noise(x / 260, 27))
        for (let x = 30, i = 0; x < g.W; x += (95 + hash(i, 31) * 115) * roomy(g), i++) {
            const base = g.H - near(x) + 4, h = g.roof(x) * (0.42 + 0.26 * hash(i, 32))
            g.each(x - 2.6, base - h * 0.6, x + 2.6, base, (_px, _py, c, r) => g.cell(c, r, g.shade(wood, 0.4, c, r), '|'))
            const crown: [number, number, number][] = [[-0.3, 0.6, 0.2], [0.3, 0.62, 0.2], [0, 0.6, 0.23], [-0.16, 0.78, 0.2], [0.17, 0.8, 0.19]]
            crown.forEach(([cx, cy, size], k) => clump(g, x + (cx + (hash(k, i) - 0.5) * 0.1) * h, base - h * cy, h * (size + 0.05 * hash(k + 9, i)), pink, '@', 0.95))
        }
        g.hills(near, (d, _x, c, r, tall) => hash(c * 5, r * 3) > 0.985 ? pink[6] : g.shade(hillB, 0.95 - d / tall * 0.8, c, r), '"')
        const bloom = (x: number, y: number, size: number): void => clump(g, x, y, size, pink, '@', 0.9)
        branch(g, 1, wood, 71, bloom)
        branch(g, -1, wood, 46, bloom)
    })
    return drift(g, { per: 5200, colours: pink, glyph: ',', fall: [13, 28], sway: 24, shapes: [[[0, 0], [1, 0]], [[0, 0], [1, 1]], [[0, 0], [0, 1]], [[1, 0], [0, 1]]] })
} }

export const fireflies: Scene = { name: 'Summer fireflies', make: (g, dark) => {
    const hillA = pick(dark, ['#1e3a44', '#2b5257'], ['#c6dcdc', '#abcac8'])
    const hillB = pick(dark, ['#1b4038', '#285a4a'], ['#bcdccb', '#a3ceb7'])
    const grass = pick(dark, ['#1f5e41', '#3f9060', '#7cc07a'], ['#2f7a52', '#4c9a6a', '#86bd84'])
    const glow = dark ? ramp(['#fff27a', '#ffc94d'], 4) : ramp(['#d99a00', '#e8b721'], 4)
    const twinkle = stars(g, dark, 0.45)
    const blades = Array.from({ length: Math.round(g.W / 3.4) }, (_, i) => ({ x: i * 3.4 + rnd(-2, 2), h: g.ground * (0.08 + 0.4 * noise(i / 24, 51)) * rnd(0.45, 1.2), p: rnd(0, 1), c: rnd(0.1, 0.9) }))
    g.still(() => {
        moon(g, dark, Math.min(g.W * 0.12, 150), g.sky * 0.5, Math.min(26, g.sky * 0.3), true)
        g.hills((x) => g.roof(x) * (0.3 + 0.62 * noise(x / 210, 41)), (d, _x, c, r, tall) => g.shade(hillA, d / tall, c, r), '^')
        g.hills((x) => g.ground * (0.14 + 0.32 * noise(x / 170, 47)), (d, _x, c, r, tall) => g.shade(hillB, 1 - d / tall, c, r), '~')
    })
    interface Fly { x: number; y: number; vx: number; vy: number; p: number; c: number }
    const fly = (x: number, y: number, v = 0): Fly => ({ x, y, vx: rnd(-v, v), vy: rnd(-v, v), p: rnd(0, TAU), c: glow[Math.floor(rnd(0, 4))] })
    const roam = Math.min(g.H, g.ground * 1.15)
    const flies = Array.from({ length: Math.round(clamp(g.W / 26, 14, 60)) }, () => fly(rnd(0, g.W), g.H - rnd(g.ground * 0.12, roam)))
    return (dt, t, m) => {
        twinkle(t, m)
        blades.forEach((b) => {
            const reach = m.on && m.y > g.H - g.ground * 0.7 ? clamp(1 - Math.abs(b.x - m.x) / 55) * Math.sign(b.x - m.x) * 16 : 0
            const bend = Math.sin(t * 1.3 + b.x * 0.018) * 5 + Math.sin(t * 2.1 + b.p * 9) * 1.6 + reach
            for (let y = 0; y < b.h; y += g.size.cellH) {
                const u = y / b.h
                g.dot(b.x + bend * u * u, g.H - y - 1, grass[Math.floor(clamp(u * 0.7 + b.c * 0.4) * 9)], bend > 3 ? '/' : bend < -3 ? '\\' : '|')
            }
        })
        m.taps.forEach((tap) => { for (let i = 0; i < 10; i++) flies.push(fly(tap.x, tap.y, 90)) })
        if (flies.length > 160) flies.splice(0, flies.length - 160)
        flies.forEach((f) => {
            f.vx += rnd(-90, 90) * dt; f.vy += rnd(-70, 70) * dt
            if (m.on && Math.hypot(m.x - f.x, m.y - f.y) < 190) { f.vx += (m.x - f.x) * dt * 0.9; f.vy += (m.y - f.y) * dt * 0.9 }
            else f.vy += (clamp(f.y, g.H - roam, g.H - g.ground * 0.1) - f.y) * dt * 1.2
            const drag = Math.pow(0.3, dt)
            f.vx *= drag; f.vy *= drag
            f.x = (f.x + f.vx * dt + g.W) % g.W; f.y += f.vy * dt
            const on = smooth(0.1, 0.8, 0.5 + 0.5 * Math.sin(t * 1.5 + f.p))
            g.each(f.x - 9, f.y - 9, f.x + 9, f.y + 9, (px, py, c, r) => {
                const d = Math.hypot(px - f.x, py - f.y)
                if (d < 3.9) g.cell(c, r, fade(f.c, 0.25 + on * 0.75), '@')
                else if (d < 9 && hash(c, r) < on * (1 - d / 9)) g.cell(c, r, fade(f.c, on * 0.6), '.')
            })
        })
    }
} }

export const leaves: Scene = { name: 'Autumn leaves', make: (g, dark) => {
    const wood = pick(dark, ['#5a4336', '#8a6650'], ['#5f4537', '#8b6852'])
    const hillA = pick(dark, ['#4b3a3f', '#6a4d48'], ['#ecd9cf', '#e0c2b2'])
    const hillB = pick(dark, ['#6a3f2c', '#9c6236'], ['#d9a578', '#e6bf93'])
    const foliage = [
        pick(dark, ['#a83f2b', '#e0643f', '#ff9a66'], ['#a8321c', '#cf5633', '#ea8a62']),
        pick(dark, ['#b5641f', '#ee9338', '#ffc36b'], ['#b85c08', '#dd8427', '#f0ae5f']),
        pick(dark, ['#a98322', '#e6bd45', '#ffe48c'], ['#a67a06', '#cfa02a', '#e6c565'])
    ]
    g.still(() => {
        g.hills((x) => g.roof(x) * (0.38 + 0.42 * noise(x / 310, 61)), (d, _x, c, r, tall) => g.shade(hillA, d / tall, c, r), '^')
        const near = (x: number): number => g.ground * (0.14 + 0.18 * noise(x / 240, 67))
        for (let x = 18, i = 0; x < g.W; x += (46 + hash(i, 71) * 74) * roomy(g), i++) {
            const base = g.H - near(x) + 5, h = g.roof(x) * (0.32 + 0.3 * hash(i, 72)), colours = foliage[Math.floor(hash(i, 73) * 3)]
            g.each(x - 2.4, base - h * 0.5, x + 2.4, base, (_px, _py, c, r) => g.cell(c, r, g.shade(wood, 0.4, c, r), '|'))
            // One tall crown built from overlapping clumps, bottom to top
            for (let k = 0; k < 7; k++) clump(g, x + (hash(k, i + 80) - 0.5) * h * 0.4, base - h * (0.36 + k * 0.083), h * (0.23 - k * 0.018), colours, '&', 0.95)
        }
        g.hills(near, (d, _x, c, r, tall) => hash(c * 5, r * 3) > 0.94 ? foliage[Math.floor(hash(r, c) * 3)][5] : g.shade(hillB, 1 - d / tall * 0.9, c, r), '~')
        let n = 0
        const leaf = (x: number, y: number, size: number): void => clump(g, x, y, size * 0.85, foliage[Math.floor(hash(++n, 77) * 3)], '&', 0.88)
        branch(g, 1, wood, 88, leaf)
        branch(g, -1, wood, 93, leaf)
    })
    const loose = foliage.reduce<number[]>((all, c) => all.concat(c.slice(3)), [])
    return drift(g, { per: 6400, colours: loose, glyph: '&', fall: [16, 34], sway: 30, shapes: [
        [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [1, 1], [1, 0], [2, 2]], [[1, 0], [1, 1], [0, 1], [1, 2]], [[2, 0], [1, 1], [1, 0], [0, 2]]] })
} }

export const waves: Scene = { name: 'Ocean at sunset', make: (g, dark) => {
    const sea = pick(dark, ['#123b63', '#1f5f94', '#3f92c9', '#8accea'], ['#2f78ad', '#5aa0cc', '#8fc4e2', '#c5e3f1'], 14)
    const foam = pick(dark, ['#cfeeff', '#ffffff'], ['#e3f3fb', '#f3fafe'], 4)
    const sun = pick(dark, ['#ff7f6b', '#ffb05c', '#ffe08a'], ['#ee6f5b', '#f59c4b', '#fbc963'])
    const puff = pick(dark, ['#6d4a6e', '#b06f7f', '#f0a58c'], ['#e8b6bd', '#f3cbc3', '#fae0d2'])
    const gulls = Array.from({ length: 5 }, (_, i) => ({ x: g.W * (0.12 + hash(i, 1) * 0.3), y: g.sky * (0.25 + hash(i, 2) * 0.5), p: hash(i, 3) * TAU }))
    const bird = ramp([dark ? '#c9b8d6' : '#6d6a8f'], 1)[0]
    const level = g.H - g.ground * 0.52
    const sx = g.W * 0.5, sr = Math.min(g.ground * 0.34, g.W * 0.16)
    const drifting = clouds(g, Math.max(2, Math.round(g.W / 290)), puff, 0.95)
    g.still(() => g.each(sx - sr, level - sr, sx + sr, level, (px, py, c, r) => {
        const d = Math.hypot(px - sx, py - level)
        // Bands cut through the lower half of the sun
        const up = (level - py) / sr
        if (d < sr && !(up > 0.08 && up < 0.52 && (up * 8) % 1 < 0.42 - up * 0.5)) g.cell(c, r, g.shade(sun, up, c, r), '#')
    }))
    const ripples: { x: number; y: number; age: number }[] = []
    return (dt, t, m) => {
        drifting(dt)
        gulls.forEach((b) => {
            b.x = (b.x + 9 * dt) % (g.W + 40)
            const flap = Math.sin(t * 4 + b.p) * 3
            for (let k = -4; k <= 4; k++) g.dot(b.x + k * 2.2, b.y + Math.sin(t * 0.5 + b.p) * 6 - Math.sin(Math.abs(k) / 4 * Math.PI * 0.75) * (4 + flap), bird, 'v')
        })
        m.taps.forEach((tap) => ripples.push({ x: tap.x, y: Math.max(tap.y, level + 6), age: 0 }))
        g.each(0, level, g.W, g.H, (px, py, c, r) => {
            const depth = (py - level) / (g.H - level)
            // Swells are level bands that get taller towards the viewer, each with its own drift
            const swell = Math.sqrt(depth) * (g.H - level) / 7.5 + Math.sin(px * 0.011 + t * 0.35) * 0.3
            const band = Math.floor(swell)
            const crest = 1 - (swell - band)
            const wide = 0.05 - depth * 0.026
            const way = band & 1 ? 1 : -0.7
            let v = (Math.sin(px * wide + band * 2.4 + t * way * 0.9) * 0.55 + Math.sin(px * wide * 0.37 + band * 5.1 - t * way * 0.5) * 0.45) * (0.45 + crest * 0.75) + crest * 0.3 - 0.2
            if (m.on) { const d = Math.hypot(px - m.x, (py - m.y) * 2); if (d < 90) v += Math.sin(d * 0.16 - t * 7) * (1 - d / 90) * 0.9 }
            for (const p of ripples) { const d = Math.abs(Math.hypot(px - p.x, (py - p.y) * 2.4) - p.age * 95); if (d < 7) v += (1 - d / 7) * (1.6 - p.age * 0.8) }
            const path = Math.abs(px - sx + Math.sin(py * 0.5 + t * 1.6) * 5) < sr * (0.25 + depth * 0.62)
            if (path && v > -0.1 && hash(c >> 1, r + Math.floor(t * 2.5)) > 0.42) g.cell(c, r, g.shade(sun, 0.45 + v * 0.5, c, r), '=')
            else if (v > 0.74) g.cell(c, r, g.shade(foam, v - 0.5, c, r), '^')
            else g.cell(c, r, g.shade(sea, 0.42 + v * 0.36 - depth * 0.3, c, r), v > 0 ? '~' : '-')
        })
        ripples.forEach((p) => { p.age += dt })
        while (ripples.length && ripples[0].age > 2) ripples.shift()
    }
} }

export const night: Scene = { name: 'Mountain night', make: (g, dark) => {
    const layers = [
        pick(dark, ['#2c2f55', '#4a4c80'], ['#d3cfee', '#bdb7e2']),
        pick(dark, ['#292a55', '#5a559c'], ['#a9a2d8', '#8f87c9']),
        pick(dark, ['#1f2147', '#6d63b8'], ['#6f66b3', '#9088cf'])
    ]
    const peak = pick(dark, ['#8d8ac4', '#e2e0ff'], ['#d9d5f3', '#edebfa'])
    const twinkle = stars(g, dark, 1.5)
    const trail = ramp([dark ? '#fff1bd' : '#b98514'], 1)[0]
    const shooting: { x: number; y: number; age: number }[] = []
    let next = 2.5
    const lines = [
        (x: number): number => g.roof(x) * (0.34 + 0.66 * peaks(x / 105, 101)),
        (x: number): number => g.roof(x) * (0.14 + 0.62 * peaks(x / 82 + 0.4, 107)),
        (x: number): number => g.ground * (0.06 + 0.36 * peaks(x / 64, 113))
    ]
    g.still(() => {
        moon(g, dark, Math.min(g.W * 0.13, 160), g.sky * 0.5, Math.min(30, g.sky * 0.32), false)
        lines.forEach((line, i) => g.hills(line, (d, x, c, r, tall) => {
            // Snow only on the summits, with a ragged lower edge
            if (i < 2 && tall - d > g.roof(x) * (0.6 - i * 0.14 + 0.13 * peaks(x / 9, 9 + i))) return g.shade(peak, 1 - d / tall * 1.6, c, r)
            // Slopes facing the moon are lighter
            const lit = clamp(0.5 + (line(x + 4) - line(x - 4)) * 0.045)
            return g.shade(layers[i], clamp(lit * 0.75 + 0.25 - d / tall * 0.45), c, r)
        }, '^'))
    })
    return (dt, t, m) => {
        next -= dt
        if (next < 0) { shooting.push({ x: rnd(0, g.W * 0.7), y: rnd(0, g.sky * 0.4), age: 0 }); next = rnd(4, 10) }
        m.taps.forEach((tap) => shooting.push({ x: tap.x, y: tap.y, age: 0 }))
        twinkle(t, m)
        shooting.forEach((s) => {
            s.age += dt
            for (let i = 0; i < 34; i++) g.dotBehind(s.x + s.age * 330 - i * 2.6, s.y + s.age * 95 - i * 0.75, fade(trail, (1 - i / 34) * (1.3 - s.age)), i ? '-' : '@')
        })
        while (shooting.length && shooting[0].age > 1.2) shooting.shift()
    }
} }

export const rain: Scene = { name: 'Rainy day', make: (g, dark) => {
    const storm = pick(dark, ['#3b4660', '#5a6885', '#8795b0'], ['#9aa8c4', '#b7c3d9', '#d3dbea'])
    const hill = pick(dark, ['#26334a', '#35465f'], ['#d3ddea', '#bccbdd'])
    const street = pick(dark, ['#2b3850', '#465977'], ['#8fa1bd', '#adbcd2'])
    const walls = [pick(dark, ['#38506e', '#4d6b8f'], ['#7f9cbf', '#98b1cf']), pick(dark, ['#4d4a72', '#68649a'], ['#8f8cbd', '#aaa7d0']), pick(dark, ['#345f69', '#47808a'], ['#76a9b0', '#93bfc5'])]
    const roofs = pick(dark, ['#83505c', '#b06d74'], ['#a5606c', '#c28088'])
    const lamp = pick(dark, ['#ffc95e', '#ffe9a6'], ['#f0a92e', '#fbd37a'], 4)
    const water = pick(dark, ['#5b8fd6', '#a9ccff'], ['#4f83c4', '#7fa9dc'], 5)
    const brolly = ramp([dark ? '#ff8c7a' : '#d9564a', dark ? '#ffc0a8' : '#ef8a76'], 6)
    const floor = g.ground * 0.13
    g.still(() => {
        g.hills((x) => g.roof(x) * (0.4 + 0.4 * noise(x / 290, 121)), (d, _x, c, r, tall) => g.shade(hill, d / tall, c, r), '^')
        for (let x = -10, i = 0; x < g.W; i++) {
            const w = (34 + hash(i, 131) * 34) * Math.min(1.5, roomy(g)), h = g.roof(x + w / 2) * (0.24 + 0.26 * hash(i, 132)), top = g.H - floor - h, pitch = w * 0.42, wall = walls[Math.floor(hash(i, 133) * 3)], left = x
            g.each(left - 3, top - pitch, left + w + 3, g.H - floor, (px, py, c, r) => {
                const u = (px - left) / w
                if (py < top) { if (Math.abs(u - 0.5) * 2 < (py - top + pitch) / pitch * 1.08) g.cell(c, r, g.shade(roofs, 0.7 - u * 0.6, c, r), '^'); return }
                if (u < 0 || u > 1) return
                const cols = Math.max(2, Math.round(w / 17)), cu = u * cols % 1, cv = (py - top) / 19
                const lit = cu > 0.3 && cu < 0.72 && cv % 1 > 0.3 && cv % 1 < 0.75 && cv < Math.floor(h / 19)
                if (lit) g.cell(c, r, hash(i * 9 + Math.floor(u * cols), Math.floor(cv)) > 0.42 ? g.shade(lamp, 0.6, c, r) : wall[0], 'o')
                else g.cell(c, r, g.shade(wall, 0.85 - u * 0.6, c, r), '#')
            })
            x += w + 4 + (hash(i, 134) > 0.7 ? 26 : 0)
        }
        g.hills(() => floor, (d, _x, c, r, tall) => g.shade(street, 1 - d / tall, c, r), '_')
    })
    const cover = clouds(g, Math.max(4, Math.round(g.W / 105)), storm, 1.15)
    const drop = (y: number) => ({ x: rnd(0, g.W + 60), y, v: rnd(230, 380), k: Math.random(), c: water[Math.floor(rnd(0, 5))] })
    const drops = Array.from({ length: Math.round(g.W * g.H / 4200) }, () => drop(rnd(0, g.H)))
    const splash: { x: number; y: number; vx: number; vy: number; age: number }[] = []
    const burst = (x: number, y: number, n: number, v: number): void => { for (let i = 0; i < n; i++) splash.push({ x, y, vx: rnd(-v, v), vy: rnd(-v * 1.3, -v * 0.3), age: 0 }) }
    return (dt, t, m) => {
        m.taps.forEach((tap) => burst(tap.x, tap.y, 50, 120))
        const R = 40
        drops.forEach((d, i) => {
            d.y += d.v * dt; d.x -= d.v * dt * 0.16
            const under = m.on && Math.abs(d.x - m.x) < R && d.y > m.y - Math.sqrt(R * R - (d.x - m.x) ** 2) * 0.62
            if (under && d.y < m.y + 6) burst(d.x, m.y - Math.sqrt(R * R - (d.x - m.x) ** 2) * 0.62 - 2, 1, 30)
            const land = g.H - floor * d.k
            if (d.y > land) burst(d.x, land, 2, 32)
            if (under || d.y > land) { drops[i] = drop(rnd(-60, 0)); return }
            const middle = smooth(g.sky, g.sky + 90, d.y) * (1 - smooth(g.H - g.ground - 90, g.H - g.ground, d.y))
            if (d.y < g.sky * 0.45 || d.k < middle * 0.55) return
            for (let k = 0; k < 5; k++) g.dot(d.x + k * 0.42, d.y - k * g.size.cellH, fade(d.c, 1 - k * 0.17), '/')
        })
        splash.forEach((s) => { s.age += dt; s.vy += 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt; g.dot(s.x, s.y, fade(water[4], 1 - s.age * 1.8), '.') })
        for (let i = splash.length - 1; i >= 0; i--) if (splash[i].age > 0.5) splash.splice(i, 1)
        cover(dt)
        if (m.on) {
            g.each(m.x - R, m.y - R * 0.62, m.x + R, m.y, (px, py, c, r) => {
                const u = (px - m.x) / R, v = (m.y - py) / (R * 0.62)
                if (u * u + v * v < 1 && v > 0.16 * Math.abs(Math.sin(u * 7.8))) g.cell(c, r, brolly[Math.abs(Math.floor((u + 1) * 3.5)) % 2 ? 1 : 4], '^')
            })
            for (let y = 0; y < 34; y += g.size.cellH) g.dot(m.x + (y > 27 ? 3 : 0), m.y + y, storm[2], '|')
        }
    }
} }

