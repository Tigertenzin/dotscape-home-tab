import { clamp, fade, hash, noise, peaks, ramp, rnd, smooth } from '../stage'
import { TAU, buildings, clouds, disc, drift, line, lightWindows, mist, moon, pick, pineTree, pines, rect, rising, stars, type Scene } from './shared'

const snowRamp = (dark: boolean): number[] => pick(dark, ['#8fa6cf', '#e4ecfc'], ['#a9bce0', '#d5e0f4'])

export const frozenLake: Scene = { name: 'Frozen lake', make: (g, dark) => {
    const far = pick(dark, ['#33476a', '#5b7299'], ['#cddaf0', '#b3c4e2'])
    const shore = pick(dark, ['#24434a', '#3d6466'], ['#a7c3c9', '#8fb0b6'])
    const ice = pick(dark, ['#2f5479', '#5b8fb8', '#a9d3ea'], ['#8fb9d9', '#b5d5ea', '#dcedf7'], 14)
    const white = snowRamp(dark)
    const sun = pick(dark, ['#ff9a7a', '#ffc58f', '#ffe9b8'], ['#f58f72', '#f9b87c', '#fcd9a0'])
    const birch = pick(dark, ['#8d93a8', '#eef0f8'], ['#7f87a0', '#b4bbce'])
    const mark = ramp([dark ? '#3c4052' : '#5b6076'], 1)[0]
    const level = g.H - g.ground * 0.44, sx = g.W * 0.38, sr = Math.min(g.ground * 0.2, 46)
    const twig = (x: number, y: number, angle: number, length: number, depth: number): void => {
        const ex = x + Math.cos(angle) * length, ey = y + Math.sin(angle) * length
        line(g, x, y, ex, ey, birch[depth > 1 ? 4 : 1])
        if (depth > 0) for (const k of [-1, 1]) twig(x + (ex - x) * 0.65, y + (ey - y) * 0.65, angle + k * (0.4 + hash(Math.floor(x), Math.floor(y)) * 0.35), length * 0.55, depth - 1)
    }
    const tree = (x: number, base: number, h: number, seed: number): void => {
        for (let k = 0; k < 9; k++) {
            const side = k & 1 ? 1 : -1, y = base - h * (0.36 + k * 0.066)
            twig(x, y, -Math.PI / 2 + side * (0.65 + hash(k, seed) * 0.4), h * (0.3 - k * 0.02), 2)
        }
        const w = Math.max(3.4, h * 0.035)
        rect(g, x - w, base - h, x + w, base, (u, v, c, r) => {
            if (Math.abs(u - 0.5) > 0.5 * (0.35 + v * 0.65)) return null
            return hash(Math.floor(v * h / 5), seed) > 0.76 && u > 0.2 + hash(r, seed) * 0.4 ? mark : g.shade(birch, 0.95 - u * 0.7, c, r)
        }, '|')
    }
    g.still(() => {
        disc(g, sx, level - sr * 0.55, sr, (_u, v, c, r) => g.shade(sun, 0.6 - v * 0.4, c, r), '#')
        g.hills((x) => g.H - level + (g.roof(x) - (g.H - level)) * (0.18 + 0.62 * peaks(x / 130, 211)), (d, x, c, r, tall) => d < 9 + 8 * noise(x / 12, 3) ? g.shade(white, 0.8 - d / 30, c, r) : g.shade(far, d / tall, c, r), '^')
        pines(g, 217, [9, 12], [0.1, 0.07], () => g.H - level, { colours: shore, bark: shore[0] })
        g.each(0, level, g.W, g.H, (px, py, c, r) => {
            const depth = (py - level) / (g.H - level)
            const streak = noise(px / (60 + depth * 120), 220 + Math.floor(depth * 9)) + (hash(c >> 3, r) - 0.5) * 0.24
            const path = Math.abs(px - sx) < sr * (0.7 + depth * 0.8) * (0.6 + 0.5 * hash(1, r))
            g.cell(c, r, path && hash(c, r) > 0.35 + depth * 0.35 ? g.shade(sun, 0.7 - depth * 0.4, c, r) : streak > 0.62 ? g.shade(white, 0.8, c, r) : g.shade(ice, 0.85 - depth * 0.55 + (streak - 0.5) * 0.5, c, r), '-')
        })
        const edge = (x: number): number => g.ground * 0.03 + g.ground * 0.2 * (smooth(g.W * 0.3, 0, x) + smooth(g.W * 0.72, g.W, x))
        g.hills(edge, (d, _x, c, r, tall) => g.shade(white, 1 - d / tall * 0.6, c, r), '~')
        const spots = g.W < 560 ? [0.06, 0.2, 0.93] : [0.03, 0.1, 0.17, 0.8, 0.88, 0.96]
        spots.forEach((at, i) => tree(at * g.W, g.H - edge(at * g.W) * 0.7, g.roof(at * g.W) * (0.72 + hash(i, 5) * 0.24), i + 230))
    })
    const fog = mist(g, white.slice(5), level - g.ground * 0.32, level + g.ground * 0.2, 0.9)
    const flakes = drift(g, { per: 9000, colours: white.slice(3), glyph: '*', fall: [8, 18], sway: 8, shapes: [[[0, 0]]] })
    const drifting = clouds(g, Math.max(2, Math.round(g.W / 300)), pick(dark, ['#5f5a7c', '#a88a9c', '#eec3b4'], ['#dcdcec', '#efdfe4', '#fbeae2']), 0.95)
    const cracks: { x: number; y: number; age: number; seed: number }[] = []
    return (dt, t, m) => {
        m.taps.forEach((tap) => { if (tap.y > level) cracks.push({ x: tap.x, y: tap.y, age: 0, seed: Math.floor(rnd(0, 999)) }) })
        cracks.forEach((k) => {
            k.age += dt
            for (let a = 0; a < 7; a++) {
                let x = k.x, y = k.y, angle = a / 7 * TAU + hash(a, k.seed)
                for (let s = 0; s < 5; s++) {
                    if (s / 5 > k.age * 5) break
                    const nx = x + Math.cos(angle) * 13, ny = Math.max(level, y + Math.sin(angle) * 6)
                    line(g, x, y, nx, ny, fade(white[9], 2.4 - k.age))
                    x = nx; y = ny; angle += (hash(s, a + k.seed) - 0.5) * 1.5
                }
            }
        })
        while (cracks.length && cracks[0].age > 2.4) cracks.shift()
        drifting(dt); fog(t); flakes(dt, t, m)
    }
} }

export const snowstorm: Scene = { name: 'Snowstorm', make: (g, dark) => {
    const far = pick(dark, ['#2b3850', '#43536f'], ['#dbe3f0', '#c3cee1'])
    const back = pick(dark, ['#24443f', '#3b655c'], ['#a9c3bd', '#8fb0a8'])
    const pine = pick(dark, ['#1b4c3c', '#2d7558', '#569c7f'], ['#2f6a55', '#478a70', '#7fb39c'])
    const white = snowRamp(dark), bark = ramp([dark ? '#6b5143' : '#7d5d49'], 1)[0]
    const lamp = ramp(dark ? ['#ffd88a'] : ['#f0a92e'], 1)[0]
    const blown = dark ? white : ramp(['#6f8bc2', '#a5b9e0'], 10)
    const bank = (x: number): number => g.ground * (0.14 + 0.24 * noise(x / 190, 241) + 0.05 * Math.sin(x / 40))
    const postX = g.W * 0.56, postY = g.H - bank(postX) + 4, postH = Math.min(66, g.ground * 0.36)
    g.still(() => {
        g.hills((x) => g.roof(x) * (0.42 + 0.4 * noise(x / 240, 243)), (d, _x, c, r, tall) => g.shade(far, d / tall, c, r), '^')
        pines(g, 251, [16, 22], [0.28, 0.2], (x) => bank(x) * 0.8, { colours: back, bark, lean: g.ground * 0.06 })
        pines(g, 257, [70, 110], [0.5, 0.34], (x) => bank(x) * 0.86, { colours: pine, bark, snow: white, lean: g.ground * 0.13 }, (x) => Math.abs(x - postX) < 46)
        line(g, postX, postY, postX, postY - postH, dark ? white[2] : bark, 3.2, '|')
        g.hills(bank, (d, x, c, r, tall) => g.shade(white, 1 - d / tall * 0.7 - 0.22 * Math.abs(Math.sin(x / 26 + d / 7)), c, r), '~')
    })
    const flakes = Array.from({ length: Math.round(g.W * g.H / 430) }, () => ({ x: rnd(0, g.W), y: rnd(0, g.H), z: rnd(0.35, 1), k: Math.random(), p: rnd(0, TAU) }))
    let wind = 1, burst = 0
    return (dt, t, m) => {
        burst = Math.max(0, burst - dt * 0.7)
        if (m.taps.length) burst = 1
        // The pointer steers the wind; left alone it gusts by itself
        const want = m.on ? clamp((m.x / g.W - 0.5) * 3, -1.3, 1.3) : 1
        wind += (want - wind) * dt * 1.6
        const gust = wind * (150 + 90 * Math.sin(t * 0.7) + 60 * Math.sin(t * 1.9 + 1)) * (1 + burst * 2)
        const glow = 22 + Math.sin(t * 9) * 1.5
        g.each(postX - glow, postY - postH - glow, postX + glow, postY - postH + glow, (px, py, c, r) => {
            const d = Math.hypot(px - postX, py - postY + postH)
            if (d < 5) g.cell(c, r, lamp, 'O')
            else if (d < glow && hash(c, r) < 0.55 * (1 - d / glow)) g.cell(c, r, lamp, '.')
        })
        flakes.forEach((f) => {
            f.x += gust * f.z * dt; f.y += (34 + Math.sin(t * 2 + f.p) * 22) * f.z * dt
            if (f.y > g.H) { f.y = -4; f.x = rnd(0, g.W) }
            f.x = (f.x + g.W) % g.W
            const middle = smooth(g.sky, g.sky + 90, f.y) * (1 - smooth(g.H - g.ground - 90, g.H - g.ground, f.y))
            if (f.k < middle * 0.55) return
            const n = 1 + Math.round(clamp(Math.abs(gust) / 90, 0, 4) * f.z)
            for (let i = 0; i < n; i++) g.dot(f.x - Math.sign(gust) * i * g.size.cellW, f.y - i * 0.5, fade(blown[4 + Math.floor(f.z * 5)], (1 - i / n * 0.6) * (0.45 + f.z * 0.55)), i ? '-' : '*')
        })
    }
} }

export const snowyCity: Scene = { name: 'Snowy city', make: (g, dark) => {
    const haze = [pick(dark, ['#2c3557', '#43507a'], ['#d3dbee', '#bdc8e2'])]
    const walls = [pick(dark, ['#3a3f63', '#5a608d'], ['#8d95bd', '#a9b1d2']), pick(dark, ['#51405f', '#775c86'], ['#a08cb5', '#bda9cd']), pick(dark, ['#324c66', '#4c708f'], ['#7f9fbe', '#9fbad2']), pick(dark, ['#5d4450', '#86626c'], ['#b0909a', '#c9adb4'])]
    const white = snowRamp(dark), lamp = pick(dark, ['#ffb84d', '#ffe3a0'], ['#ee9f28', '#fbd584'], 5)
    const street = g.ground * 0.12, base = g.H - street + 2
    const posts: number[] = []
    let near: ReturnType<typeof buildings> = []
    g.still(() => {
        const distant = buildings(g, 261, base, { width: [22, 26], height: (x, k) => g.roof(x) * (0.55 + k * 0.42), walls: haze, lit: 0.24 })
        distant.forEach((w) => { if (w.on) g.dot(w.x, w.y, lamp[1], 'o') })
        near = buildings(g, 271, base, { width: [38, 34], height: (x, k) => g.roof(x) * (0.3 + k * 0.42), walls, snow: white, lit: 0.45, gap: 16 })
        g.hills((x) => street * (0.9 + 0.2 * noise(x / 60, 275)), (d, _x, c, r, tall) => g.shade(white, 1 - d / tall * 0.75, c, r), '~')
        for (let x = 40, i = 0; x < g.W; x += 105 + hash(i, 277) * 45, i++) {
            posts.push(x)
            line(g, x, g.H - street * 0.4, x, g.H - street * 0.4 - 38, dark ? walls[0][9] : walls[0][0], 2.6, '|')
        }
    })
    const nearLights = lightWindows(g, near, lamp, dark ? walls[0][1] : walls[0][0])
    const fall = drift(g, { per: 2600, colours: white.slice(4), glyph: '*', fall: [14, 30], sway: 10, shapes: [[[0, 0]], [[0, 0], [1, 0], [0, 1], [1, 1]]] })
    return (dt, t, m) => {
        nearLights(dt, m)
        posts.forEach((x) => {
            const y = g.H - street * 0.4 - 40
            g.each(x - 20, y - 20, x + 20, y + 20, (px, py, c, r) => {
                const d = Math.hypot(px - x, py - y)
                if (d < 4.4) g.cell(c, r, lamp[4], 'O')
                else if (d < 20 && hash(c, r) < 0.42 * (1 - d / 20)) g.cell(c, r, lamp[2], '.')
            })
        })
        fall(dt, t, m)
    }
} }

export const aurora: Scene = { name: 'Northern lights', make: (g, dark) => {
    const far = pick(dark, ['#1f3050', '#3b5480'], ['#c9d6ec', '#aebfdd'])
    const cap = pick(dark, ['#7f9cc4', '#e2f0ff'], ['#d9e4f5', '#edf3fb'])
    const pine = pick(dark, ['#143238', '#265457'], ['#3f6f73', '#5f9292'])
    const white = snowRamp(dark), bark = ramp([dark ? '#33414f' : '#5c6b78'], 1)[0]
    const veil = pick(dark, ['#3df5a0', '#3fd9c4', '#5a8dff', '#b56bff'], ['#1fae78', '#2aa79c', '#5b83d9', '#9a63cf'], 16)
    const twinkle = stars(g, dark, 0.8)
    const bank = (x: number): number => g.ground * (0.1 + 0.12 * noise(x / 230, 283))
    g.still(() => {
        g.hills((x) => g.roof(x) * (0.2 + 0.62 * peaks(x / 120, 281)), (d, x, c, r, tall) => tall - d > g.roof(x) * (0.42 + 0.1 * peaks(x / 9, 9)) ? g.shade(cap, 1 - d / tall, c, r) : g.shade(far, 0.9 - d / tall * 0.7, c, r), '^')
        pines(g, 287, [15, 26], [0.2, 0.26], bank, { colours: pine, bark })
        g.hills(bank, (d, _x, c, r, tall) => g.shade(white, 0.9 - d / tall * 0.8, c, r), '~')
    })
    const top = Math.min(g.sky * 1.02, g.H * 0.6)
    const ribbons = [0, 1, 2].map((k) => ({ y: top * (0.55 + k * 0.2), h: top * (0.62 - k * 0.09), s: 0.5 + k * 0.22, p: k * 2.4 }))
    let flare = 0
    return (dt, t, m) => {
        flare = Math.max(0, flare - dt * 0.4)
        if (m.taps.length) flare = 1
        twinkle(t, m)
        const { cellW, cellH } = g.size
        ribbons.forEach((b) => {
            for (let c = 0; c < g.cols; c++) {
                const x = (c + 0.5) * cellW
                const near = m.on ? Math.exp(-Math.pow((x - m.x) / 110, 2)) : 0
                const foot = b.y + Math.sin(x * 0.0075 + t * 0.22 * b.s + b.p) * top * 0.16 + Math.sin(x * 0.021 - t * 0.31 + b.p) * top * 0.05
                const fold = 0.5 + 0.5 * Math.sin(x * 0.045 + Math.sin(x * 0.012 + t * 0.3) * 3 + t * 0.7 * b.s)
                const power = clamp((0.42 + 0.58 * fold) * (0.45 + 0.75 * noise(x / 210 + t * 0.05 + b.p * 3, 291)) * (1.15 + near * 0.8 + flare * 0.7))
                const h = b.h * (0.45 + 0.55 * fold)
                for (let y = foot; y > foot - h; y -= cellH) {
                    const up = (foot - y) / h
                    // Bright hem below, fading out upwards, with fine upright rays
                    const ray = 0.72 + 0.28 * Math.sin(x * 0.42 + Math.sin(x * 0.06 + t * 0.5) * 4 + b.p)
                    const v = power * ray * (up < 0.1 ? up / 0.1 : Math.pow(1 - (up - 0.1) / 0.9, 1.25))
                    const r = Math.floor(y / cellH)
                    const seen = v * 1.9 * g.air(c, r)
                    if (seen > 0.02) g.dotBehind(x, y, fade(veil[Math.floor(clamp(up + (hash(r, c) - 0.5) * 0.12) * 15)], Math.min(1, seen)), '|')
                }
            }
        })
    }
} }

export const cabin: Scene = { name: 'Winter cabin', make: (g, dark) => {
    const far = pick(dark, ['#293a5c', '#3f547c'], ['#cfdaee', '#b7c6e1'])
    const back = pick(dark, ['#1b3b3b', '#2e5a56'], ['#8fb5ab', '#a9c9c0'])
    const pine = pick(dark, ['#184a3a', '#286f54', '#53a27f'], ['#2c6e55', '#3f8f6e', '#77b99a'])
    const wood = pick(dark, ['#5a3b2c', '#8f6044', '#b98259'], ['#7a5038', '#a06f4d', '#c4946b'])
    const white = snowRamp(dark), bark = ramp([dark ? '#6b5143' : '#7d5d49'], 1)[0]
    const glow = pick(dark, ['#ffb347', '#ffe6a3'], ['#f0a030', '#fbd37a'], 5)
    const twinkle = stars(g, dark, 0.8)
    const bank = (x: number): number => g.ground * (0.17 + 0.12 * noise(x / 230, 311))
    const cx = g.W < 560 ? g.W * 0.6 : g.W * 0.7, h = Math.min(g.ground * 0.3, 78), w = h * 1.55
    const base = g.H - bank(cx) + 5, eave = base - h * 0.55
    const panes: [number, number][] = [[-0.27, 0.3], [0.27, 0.3]]
    g.still(() => {
        moon(g, dark, Math.min(g.W * 0.13, 150), g.sky * 0.5, Math.min(26, g.sky * 0.3), false)
        g.hills((x) => g.roof(x) * (0.32 + 0.5 * noise(x / 190, 313)), (d, _x, c, r, tall) => d < 10 ? g.shade(white, 0.5 - d / 40, c, r) : g.shade(far, d / tall, c, r), '^')
        pines(g, 317, [14, 18], [0.24, 0.16], (x) => bank(x) * 0.9, { colours: back, bark })
        pines(g, 331, [58, 90], [0.46, 0.34], bank, { colours: pine, bark, snow: white }, (x) => Math.abs(x - cx) < w * 0.85)
        rect(g, cx + w * 0.2, eave - h * 0.62, cx + w * 0.32, eave - h * 0.1, (u, v, c, r) => v < 0.12 ? white[8] : g.shade(wood, 0.3 - u * 0.2, c, r))
        rect(g, cx - w / 2, eave, cx + w / 2, base, (u, v, c, r) => v * 6 % 1 < 0.24 ? wood[1] : g.shade(wood, 0.85 - u * 0.45, c, r), '=')
        g.each(cx - w * 0.62, eave - h * 0.5, cx + w * 0.62, eave + 3, (px, py, c, r) => {
            const u = Math.abs(px - cx) / (w * 0.62), v = (eave + 3 - py) / (h * 0.5 + 3)
            if (u < 1 - v * 0.62) g.cell(c, r, v < 0.09 || u > 0.94 - v * 0.62 ? wood[3] : g.shade(white, 0.95 - v * 0.2 - (px > cx ? 0.35 : 0), c, r), '*')
        })
        rect(g, cx - w * 0.07, eave + h * 0.17, cx + w * 0.07, base, (_u, _v, c, r) => g.shade(wood, 0.05, c, r))
        g.hills(bank, (d, x, c, r, tall) => {
            // Warm light spills on the snow in front of the cabin
            const warm = clamp(1 - Math.abs(x - cx) / (w * 0.75)) * clamp(1 - d / 34)
            return hash(r, c) < warm * 0.55 ? glow[2] : g.shade(white, 1 - d / tall * 0.75, c, r)
        }, '~')
    })
    const smoke = rising(g, cx + w * 0.26, eave - h * 0.64, { colours: pick(dark, ['#6c7896', '#a4aeca'], ['#b9c3d8', '#d6dcea'], 4), rate: 6, speed: [10, 20], life: [3, 5.5], spread: 3, grow: 11, wind: 3.5, glyph: 'o' })
    const fall = drift(g, { per: 5200, colours: white.slice(4), glyph: '*', fall: [10, 22], sway: 8, shapes: [[[0, 0]]] })
    return (dt, t, m) => {
        twinkle(t, m)
        const flicker = 0.82 + 0.18 * noise(t * 5, 5)
        panes.forEach(([px, py]) => rect(g, cx + (px - 0.085) * w, eave + (py - 0.16) * h, cx + (px + 0.085) * w, eave + (py + 0.12) * h, (u, v, c, r) => Math.abs(u - 0.5) < 0.09 || Math.abs(v - 0.5) < 0.09 ? wood[1] : fade(g.shade(glow, 0.7 - v * 0.4, c, r), flicker), 'o'))
        smoke(dt, t, m.taps.length * 14)
        fall(dt, t, m)
    }
} }

