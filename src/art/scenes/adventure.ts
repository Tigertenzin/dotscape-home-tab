/** Original scenes with the feel of favourite adventure and role-playing games. */
import { clamp, fade, hash, noise, peaks, ramp, rnd, smooth, type Pointer, type Stage } from '../stage'
import { TAU, buildings, clouds, disc, drift, line, lightWindows, mist, pick, rect, reflect, roundTree, sprite, stars, water, type Scene } from './shared'

const one = (dark: boolean, d: string, l: string): number => ramp([dark ? d : l], 1)[0]

interface Bird { x: number; y: number; vx: number; vy: number; p: number; scare: number }
/** A small gliding bird, wings beating faster when startled. */
function bird(g: Stage, b: Bird, t: number, colour: number, size = 1): void {
    const flap = Math.sin(t * (5 + b.scare * 9) + b.p)
    for (let k = -3; k <= 3; k++) g.dot(b.x + k * 2.3 * size, b.y - Math.sin(Math.abs(k) / 3 * 2.3) * (3 + flap * 3) * size, colour, 'v')
}

export const train: Scene = { name: 'Last train home', make: (g, dark) => {
    const haze = [pick(dark, ['#20304a', '#31486a'], ['#ced9e8', '#b7c7dc'])]
    const walls = [pick(dark, ['#26395c', '#3d5a88'], ['#7f95b8', '#9fb2ce']), pick(dark, ['#34305e', '#544e8e'], ['#8d88ba', '#aea9d1']), pick(dark, ['#1f4a58', '#357283'], ['#74a0ad', '#99bcc6'])]
    const lamp = pick(dark, ['#ffc25c', '#fff0c0'], ['#eda32f', '#fad88c'], 5)
    const steel = pick(dark, ['#1a2338', '#35425f', '#5d6d8e'], ['#7b89a6', '#97a4bd', '#bbc5d7'])
    const body = pick(dark, ['#8fa0b8', '#dfe8f2', '#ffffff'], ['#a7b4c8', '#d3dce7', '#edf2f7']), band = one(dark, '#35c3b2', '#1fa191')
    const road = pick(dark, ['#0f1828', '#22314d'], ['#8c9bb8', '#aab6cd'])
    const wet = pick(dark, ['#5f7ba6', '#a9c3e6'], ['#7f95b8', '#a7b8d2'], 5)
    const signal = one(dark, '#ff6961', '#d8433d')
    const level = g.H - g.ground * 0.17, s = clamp(g.ground / 200, 0.72, 1.4)
    const deckY = g.H - g.ground * 0.46, carH = 25 * s, carW = 86 * s, cars = 5
    const puff = clouds(g, Math.max(3, Math.round(g.W / 170)), pick(dark, ['#28344e', '#435472'], ['#c3cddd', '#dbe2ec']), 1.5)
    let near: ReturnType<typeof buildings> = []
    g.still(() => {
        buildings(g, 861, level, { width: [18, 26], height: (x, k) => (g.roof(x) - g.ground * 0.17) * (0.5 + k * 0.48), walls: haze, lit: 0.3 }).forEach((w) => { if (w.on) g.dot(w.x, w.y, fade(lamp[1], 0.8), 'o') })
        near = buildings(g, 867, level, { width: [30, 34], height: (x, k) => (g.roof(x) - g.ground * 0.17) * (0.24 + k * k * 0.6), walls, lit: 0.42, gap: 16 })
    })
    const lights = lightWindows(g, near, lamp, walls[0][1], [4, 5.4]), mirror = reflect(g, level, road, 0.88)
    const rain = drift(g, { per: 3600, colours: wet, glyph: '|', fall: [300, 430], sway: 4, shapes: [[[0, 0], [0, -1], [0, -2], [0, -3]], [[0, 0], [0, -1], [0, -2]]] })
    const quiet: Pointer = { x: 0, y: 0, on: false, taps: [] }
    const run = { x: -cars * carW - 60, way: 1, wait: 0.4, on: true }
    const splash: { x: number; y: number; age: number }[] = []
    const send = (): void => { if (run.on) return; run.way *= -1; run.x = run.way > 0 ? -cars * carW - 40 : g.W + 40; run.on = true }
    return (dt, t, m) => {
        puff(dt); lights(dt, m)
        if (m.taps.length) send()
        if (run.on) {
            run.x += run.way * 240 * s * dt
            if (run.x > g.W + 60 || run.x < -cars * carW - 60) { run.on = false; run.wait = rnd(5, 9) }
        } else if ((run.wait -= dt) < 0) send()
        const top = deckY - carH
        if (run.on) for (let i = 0; i < cars; i++) {
            const x = run.x + i * carW, front = run.way > 0 ? i === cars - 1 : i === 0
            rect(g, x + 1.5, top, x + carW - 1.5, deckY - 3, (u, v, c, r) => {
                const nose = run.way > 0 ? 1 - u : u
                if (front && nose < 0.13 * (1 - v)) return null
                if (v < 0.1) return steel[6]
                if (v > 0.2 && v < 0.62) {
                    const door = Math.abs(u - 0.3) < 0.055 || Math.abs(u - 0.7) < 0.055
                    if (front && nose < 0.11) return wet[4]
                    return door ? (Math.abs((u % 0.4) - 0.3) < 0.008 ? steel[3] : lamp[4]) : (u * 13) % 1 > 0.2 ? lamp[3 + (hash(i, Math.floor(u * 13)) > 0.7 ? 0 : 1)] : body[4]
                }
                return v > 0.7 && v < 0.82 ? band : g.shade(body, 0.75 - v * 0.55, c, r)
            }, '#')
            if (front) { // Headlights sweep the rain ahead
                const hx = run.way > 0 ? x + carW : x, hy = deckY - carH * 0.3
                g.each(Math.min(hx, hx + run.way * 150), hy - 34, Math.max(hx, hx + run.way * 150), hy + 24, (px, py, c, r) => { const a = Math.abs(px - hx) / 150, v = (1 - a) * (1 - Math.abs(py - hy) / (4 + a * 30)); if (v > 0) g.veil(c, r, lamp[4], v * 0.55, '.') })
            }
        }
        // The viaduct in front, so the wheels run behind its edge
        rect(g, 0, deckY - 3, g.W, deckY + 8 * s, (_u, v, c, r) => v < 0.22 ? steel[8] : g.shade(steel, 0.62 - v * 0.42 + ((c * g.size.cellW) % 26 < 3 ? 0.2 : 0), c, r), '=')
        for (let x = (g.W % 118) / 2, i = 0; x < g.W + 20; x += 118 * s, i++) {
            g.each(x - 20 * s, deckY + 8 * s, x + 20 * s, level, (px, py, c, r) => { const v = (py - deckY - 8 * s) / (level - deckY), half = (6 + 13 * Math.pow(clamp(1 - v * 3), 2)) * s; if (Math.abs(px - x) < half) g.cell(c, r, g.shade(steel, 0.66 - (px - x) / half * 0.3 - v * 0.2, c, r), '#') })
            line(g, x + 40 * s, deckY - 3, x + 40 * s, deckY - 33 * s, steel[5], 0, '|'); line(g, x + 40 * s, deckY - 33 * s, x + 31 * s, deckY - 33 * s, steel[5], 0, '-')
            if (i % 3 === 1) disc(g, x + 40 * s, deckY - 15 * s, 2.7, () => run.on ? signal : band, 'O')
        }
        line(g, 0, deckY - 32 * s, g.W, deckY - 32 * s, steel[4], 0, '-')
        mirror(t)
        rain(dt, t, quiet)
        if (Math.random() < dt * g.W / 60) splash.push({ x: rnd(0, g.W), y: rnd(level + 4, g.H - 2), age: 0 })
        splash.forEach((k) => { k.age += dt; const w = 2 + k.age * 16; for (const q of [-1, 1]) { g.dot(k.x + q * w, k.y, fade(wet[4], 1 - k.age * 2), '-'); g.dot(k.x + q * w * 0.5, k.y - 1.6, fade(wet[4], 0.8 - k.age * 2), '-') } })
        while (splash.length && splash[0].age > 0.5) splash.shift()
    }
} }

const PLANE = ['.......aa', '....aaaab', '.aaaaaab.', 'aaaaaabb.', '..bbabb..', '....bb...', '....b....']
export const rooftop: Scene = { name: 'School rooftop', make: (g, dark) => {
    const puff = pick(dark, ['#8a4a63', '#dd7f6f', '#ffcf98'], ['#efb9a8', '#f7d0b5', '#fce7cf'])
    const sun = pick(dark, ['#ff7a4d', '#ffb25e', '#ffe9a8'], ['#f4814f', '#f9b26c', '#fddc9f'])
    const far = [pick(dark, ['#5a3a5c', '#8a5468'], ['#e9c6c0', '#deb1b2'])], mid = [pick(dark, ['#3b2d50', '#573f63'], ['#c9a2b0', '#b98fa3'])]
    const floor = pick(dark, ['#4b4660', '#7f7088', '#c79f96'], ['#b3adba', '#c9c2ca', '#e2dad9'])
    const mesh = one(dark, '#a89fb0', '#8d8496'), post = pick(dark, ['#6c6478', '#cbbfc6'], ['#8a8193', '#b9aeb9'])
    const wall = pick(dark, ['#7d6a72', '#c9a899', '#f2d2b2'], ['#cbb3ac', '#e3cfc2', '#f5e8da'])
    const tank = pick(dark, ['#4f7480', '#8fb9bd', '#d4ece4'], ['#7ea3ab', '#a7c5c9', '#d3e4e2'])
    const lamp = one(dark, '#ffdc8a', '#f3b451'), bench = pick(dark, ['#7a4630', '#e29a5c'], ['#9b6c4e', '#c59a75'])
    const paper = { a: one(dark, '#fffaf0', '#8fa2c8'), b: one(dark, '#c9b9c4', '#6379a8') }
    const s = clamp(g.ground / 200, 0.72, 1.45), level = g.H - g.ground * 0.23, high = level - Math.min(72 * s, g.ground * 0.36)
    const sx = g.W * 0.33, sr = Math.min(g.ground * 0.25, 60), hx = g.W < 560 ? g.W * 0.83 : g.W * 0.84, hw = 44 * s, hh = Math.min(74 * s, g.roof(hx) - g.ground * 0.23 - 30 * s)
    const drifting = clouds(g, Math.max(2, Math.round(g.W / 230)), puff, 1.35)
    const lit: { x: number; y: number }[] = []
    g.still(() => {
        disc(g, sx, level - g.ground * 0.36, sr, (_u, v, c, r) => g.shade(sun, 0.85 - v * 0.55, c, r), '#')
        buildings(g, 891, level, { width: [16, 26], height: (x, k) => (g.roof(x) - g.ground * 0.23) * (0.22 + k * 0.42), walls: far, lit: 0 })
        buildings(g, 895, level, { width: [24, 36], height: (x, k) => (g.roof(x) - g.ground * 0.23) * (0.12 + k * 0.3), walls: mid, lit: 0.2 }).forEach((w) => { if (w.on) lit.push(w) })
        lit.forEach((w) => rect(g, w.x - 1.8, w.y - 2.5, w.x + 1.8, w.y + 2.5, () => lamp, 'o'))
        g.hills(() => g.ground * 0.23, (d, x, c, r, tall) => { const v = d / tall, k = 0.35 + v * 1.1, tile = Math.abs(((x - g.W / 2) / k / 40) % 1) < 0.05 / k || Math.abs(v - 0.3) < 0.02 || Math.abs(v - 0.66) < 0.025; return g.shade(floor, 0.86 - v * 0.36 - (tile ? 0.26 : 0) + clamp(1 - Math.abs(x - sx) / (g.W * 0.3)) * 0.2, c, r) }, '.')
        // Chain-link fence along the edge of the roof
        g.each(0, high, g.W, level + 2, (px, py, c, r) => { const n = Math.max(3, Math.round(15 / g.size.cellW)); if ((c + r) % n && (c - r + 9999 * n) % n) return; if (g.read(c, r)) g.veil(c, r, mesh, 0.62, 'x'); else g.cell(c, r, fade(mesh, 0.6), 'x') })
        for (let x = 22; x < g.W; x += 78 * s) rect(g, x - 1.6, high - 5, x + 1.6, level + 4, (u, _v, c, r) => g.shade(post, 0.9 - u * 0.6, c, r), '|')
        rect(g, 0, high - 3, g.W, high, () => post[8], '='); rect(g, 0, level - 1, g.W, level + 2, () => post[4], '=')
        // Stairwell with a water tank on top
        const base = level + g.ground * 0.06
        rect(g, hx - hw, base - hh, hx + hw, base, (u, v, c, r) => g.shade(wall, 0.98 - u * 0.7 - v * 0.12, c, r), '#')
        rect(g, hx - hw - 4, base - hh - 5, hx + hw + 4, base - hh, (u, _v, c, r) => g.shade(floor, 0.95 - u * 0.4, c, r), '=')
        rect(g, hx - hw * 0.62, base - 40 * s, hx - hw * 0.08, base, (u, v) => v < 0.42 && v > 0.12 && Math.abs(u - 0.5) < 0.28 ? lamp : u > 0.8 && Math.abs(v - 0.58) < 0.04 ? wall[9] : tank[1], '|')
        for (let k = 0; k < 4; k++) rect(g, hx + hw * 0.26, base - (36 - k * 5) * s, hx + hw * 0.72, base - (33.5 - k * 5) * s, () => wall[1], '=')
        const ty = base - hh - 5
        for (const k of [-0.42, 0, 0.42]) line(g, hx + hw * 0.2 + k * 34 * s, ty, hx + hw * 0.2 + k * 34 * s, ty - 8 * s, post[2], 2.6, '|')
        g.each(hx + hw * 0.2 - 19 * s, ty - 31 * s, hx + hw * 0.2 + 19 * s, ty - 7 * s, (px, py, c, r) => { const u = (px - hx - hw * 0.2) / (19 * s), v = (py - ty + 31 * s) / (24 * s); if (v < 0.2 && Math.abs(u) > 0.5 + v * 2.5) return; g.cell(c, r, g.shade(tank, 0.85 - (u + 0.35) * (u + 0.35) * 0.55 - (Math.abs(v - 0.45) < 0.05 ? 0.3 : 0), c, r), 'O') })
        const bx = g.W * 0.58, by = level + g.ground * 0.12 // Bench
        rect(g, bx - 24 * s, by - 8 * s, bx + 24 * s, by - 4.5 * s, () => bench[7], '='); rect(g, bx - 24 * s, by - 18 * s, bx + 24 * s, by - 12 * s, (_u, v) => Math.abs(v - 0.5) < 0.18 ? null : bench[5], '=')
        for (const k of [-1, 1]) line(g, bx + k * 19 * s, by - 17 * s, bx + k * 19 * s, by + 4 * s, post[3], 2.6, '|')
    })
    interface Glider { x: number; y: number; v: number; a: number; loop: number; age: number; p: number }
    const planes: Glider[] = []
    const launch = (x: number, y: number, n: number): void => { for (let i = 0; i < n; i++) planes.push({ x: x + i * 9, y: y + i * 7, v: rnd(58, 92), a: -0.45 - Math.random() * 0.35, loop: i % 3 === 1 ? 1 : 0, age: -i * 0.16, p: rnd(0, TAU) }) }
    launch(g.W * 0.08, level - g.ground * 0.3, 2)
    let wait = 5
    return (dt, t, m) => {
        drifting(dt)
        wait -= dt
        if (wait < 0) { launch(-14, level - g.ground * rnd(0.15, 0.5), 1); wait = rnd(5, 9) }
        m.taps.forEach((tap) => launch(tap.x, tap.y, 4))
        for (let i = planes.length - 1; i >= 0; i--) {
            const p = planes[i]
            p.age += dt
            if (p.age < 0) continue
            if (p.loop && p.age > 0.9 && p.age < 2.3) p.a -= TAU / 1.4 * dt
            else { const flat = Math.atan2(Math.sin(p.a), Math.cos(p.a)); p.a = flat + (0.06 + Math.sin(t * 1.2 + p.p) * 0.2 - flat) * dt * 0.9 }
            if (m.on) p.y += clamp(1 - Math.hypot(p.x - m.x, p.y - m.y) / 80) * Math.sign(p.y - m.y) * 60 * dt
            p.x += Math.cos(p.a) * p.v * dt; p.y += Math.sin(p.a) * p.v * dt
            if (p.x > g.W + 40 || p.y > g.H + 20 || p.age > 30) { planes.splice(i, 1); continue }
            for (let k = 1; k < 9; k++) g.dot(p.x - Math.cos(p.a) * (12 + k * 5), p.y - Math.sin(p.a) * (12 + k * 5) + Math.sin(k + t * 4), fade(paper.a, 0.42 - k * 0.045), '.')
            const turned = Math.cos(p.a) < 0
            sprite(g, p.x, p.y, turned ? PLANE.slice().reverse() : PLANE, paper, turned, 1)
        }
    }
} }

export const ruins: Scene = { name: 'Meadow ruins', make: (g, dark) => {
    const puff = pick(dark, ['#6f6a8c', '#c79aa4', '#ffdcb8'], ['#dcd2e4', '#f0dadb', '#fbece0'])
    const sun = pick(dark, ['#ffa861', '#ffd58b', '#fff4c9'], ['#f7a65f', '#fbca86', '#fde6b4'])
    const peak = pick(dark, ['#3b4a70', '#5f6f98', '#a99bb4'], ['#cdd4e8', '#dcdcec', '#efe2e8'])
    const hill = pick(dark, ['#2d5b56', '#4d8a6b'], ['#bcdccb', '#a3cfb5'])
    const turf = pick(dark, ['#2a6844', '#4f9a55', '#a3cf6c'], ['#7dbd7f', '#a0d191', '#cbe6a8'])
    const stone = pick(dark, ['#4c5468', '#848c98', '#c9c7bd', '#f3e9d2'], ['#9ea6b2', '#bcc0c4', '#d9d6cf', '#efe9dc'], 12)
    const moss = pick(dark, ['#3a7048', '#77ad58'], ['#6fae74', '#9ccb8a'])
    const petal = [one(dark, '#fff3d6', '#e39ab2'), one(dark, '#ffb7c9', '#d97f9f'), one(dark, '#9ed0ff', '#7ba5dd')]
    const wing = one(dark, '#e7e2ef', '#6d6a88')
    const s = clamp(g.ground / 200, 0.72, 1.5), level = (x: number): number => g.ground * (0.3 + 0.1 * noise(x / 260, 901))
    const drifting = clouds(g, Math.max(2, Math.round(g.W / 260)), puff, 1.25)
    const sx = g.W * 0.44, sr = Math.min(g.ground * 0.17, 40)
    const block = (px: number, py: number, c: number, r: number, light: number, seed: number): number => {
        const row = Math.floor(py / (8 * s)), col = Math.floor((px + (row & 1) * 8 * s) / (16 * s))
        const seam = (py / (8 * s)) % 1 < 0.2 || ((px + (row & 1) * 8 * s) / (16 * s)) % 1 < 0.1
        return g.shade(stone, light + (hash(col, row + seed) - 0.5) * 0.24 - (seam ? 0.3 : 0), c, r)
    }
    /** Two piers and a round arch; `broken` is how much of the right side has fallen. */
    const arch = (x: number, w: number, h: number, broken: number, seed: number): void => {
        const base = g.H - level(x) + 6, pier = w * 0.23, ring = w / 2, mid = base - h + ring
        g.each(x - w / 2 - 4, base - h - 6 * s, x + w / 2 + 4, base + 6, (px, py, c, r) => {
            const u = px - x, over = Math.hypot(u, py - mid), inner = ring - pier
            const solid = py > mid ? Math.abs(u) < ring && Math.abs(u) > inner : over > inner && Math.abs(u) < ring + 3 && py < mid
            if (!solid) return
            const limit = base - h * (1 - broken * smooth(-w * 0.12, w * 0.5, u)) + (hash(Math.floor(px / 7), seed) - 0.5) * 15 * s
            if (py < limit) return
            if (py < limit + 5 && hash(c, r) < 0.75 || noise(px / 11 + py / 17, seed + 3) > 0.8) { g.cell(c, r, g.shade(moss, 0.8 - (py - limit) / 60, c, r), '"'); return }
            g.cell(c, r, block(px, py, c, r, 0.72 - (u / w) * 0.45 - (py > mid ? 0 : 0.05), seed), '#')
        })
    }
    const column = (x: number, h: number, w: number, seed: number): void => {
        const base = g.H - level(x) + 6
        rect(g, x - w * 0.75, base - 5 * s, x + w * 0.75, base + 4, (u, _v, c, r) => g.shade(stone, 0.8 - u * 0.4, c, r), '=')
        g.each(x - w / 2, base - h - 6, x + w / 2, base - 5 * s, (px, py, c, r) => { const u = (px - x) / w; if (py < base - h + (hash(Math.floor(px / 4), seed) - 0.5) * 10) return; if (py < base - h + 6 && hash(c, r) < 0.6) g.cell(c, r, moss[6], '"'); else g.cell(c, r, g.shade(stone, 0.78 - u * 0.5 - (Math.floor(u * 9 + 9) & 1 ? 0.14 : 0), c, r), '|') })
    }
    const at = (u: number): number => g.W * u
    const small = g.W < 560
    g.still(() => {
        g.hills((x) => g.roof(x) * (0.42 + 0.42 * peaks(x / 120, 903)), (d, x, c, r, tall) => g.shade(peak, 1.05 - d / tall * 1.25 + (peaks(x / 120 + 0.12, 903) > peaks(x / 120, 903) ? 0.12 : -0.1), c, r), '^')
        disc(g, sx, g.H - level(sx) - g.ground * 0.2, sr, (_u, v, c, r) => g.shade(sun, 0.9 - v * 0.5, c, r), '#')
        g.hills((x) => level(x) + g.ground * (0.05 + 0.2 * noise(x / 150, 905)), (d, _x, c, r, tall) => g.shade(hill, 1 - d / tall * 0.9, c, r), '^')
        const tall = (x: number): number => (g.roof(x) - level(x))
        if (!small) { arch(at(0.8), 66 * s, tall(at(0.8)) * 0.62, 0.3, 911); arch(at(0.63), 50 * s, tall(at(0.63)) * 0.48, 0.75, 921) }
        arch(at(small ? 0.2 : 0.16), 76 * s, tall(at(0.16)) * 0.78, 0.12, 931)
        ;(small ? [[0.62, 0.4], [0.76, 0.62], [0.9, 0.3]] : [[0.05, 0.32], [0.27, 0.42], [0.33, 0.24], [0.71, 0.3], [0.9, 0.55], [0.955, 0.36]]).forEach(([u, k], i) => column(at(u), tall(at(u)) * k + 8, 12 * s, 941 + i))
        g.hills(level, (d, x, c, r, tall2) => g.shade(turf, 0.92 - d / tall2 * 0.7 + (noise(x / 30 + d / 16, 907) - 0.5) * 0.3, c, r), ',')
        for (let i = 0; i < g.W / 90; i++) { const x = hash(i, 913) * g.W, y = g.H - level(x) * (0.35 + hash(i, 915) * 0.5), w = (7 + hash(i, 917) * 12) * s; g.each(x - w, y - w * 0.6, x + w, y + 2, (px, py, c, r) => { if (Math.pow((px - x) / w, 2) + Math.pow((py - y) / (w * 0.6), 2) < 1) g.cell(c, r, py < y - w * 0.42 ? moss[7] : block(px, py, c, r, 0.62 - (px - x) / w * 0.25, i), '#') }) }
    })
    const grass = Array.from({ length: Math.round(g.W / 1.5) }, (_, i) => { const x = i * 1.5 + rnd(-1, 1), v = Math.random(); return { x, y: g.H - level(x) * (1 - v * 0.98) + 1, h: (7 + v * 19) * s * rnd(0.6, 1.15), c: rnd(-0.12, 0.16), f: Math.random() < 0.05 ? Math.floor(rnd(0, 3)) : -1 } }).sort((a, b) => a.y - b.y)
    const birds: Bird[] = []
    const seeds: { x: number; y: number; vx: number; age: number; p: number; c: number }[] = []
    let gust = 0, front = g.W * 2, calm = 3
    return (dt, t, m) => {
        drifting(dt * (1 + gust * 6))
        calm -= dt
        if (m.taps.length || calm < 0) {
            gust = m.taps.length ? 1 : 0.55; front = m.taps.length ? m.taps[0].x - 80 : -40; calm = rnd(7, 12)
            for (let i = 0; i < 30 * gust; i++) seeds.push({ x: front + rnd(-90, 60), y: g.H - g.ground * rnd(0.1, 0.62), vx: rnd(150, 260), age: 0, p: rnd(0, TAU), c: petal[Math.floor(rnd(0, 3))] })
            if (m.taps.length) for (let i = 0; i < 5; i++) birds.push({ x: m.taps[0].x + rnd(-20, 20), y: m.taps[0].y, vx: rnd(40, 90), vy: rnd(-44, -20), p: rnd(0, 6), scare: 1 })
        }
        gust = Math.max(0, gust - dt * 0.24); front += 330 * dt
        grass.forEach((b) => {
            const wave = Math.sin(b.x * 0.012 - t * 1.3 + b.y * 0.02) * 0.5 + 0.5
            const blow = Math.exp(-Math.pow((b.x - front) / 110, 2)) * 24 * Math.max(gust, 0.2)
            const push = m.on ? clamp(1 - Math.hypot(b.x - m.x, b.y - b.h / 2 - m.y) / 42) * Math.sign(b.x - m.x) * 13 : 0
            const bend = 1.5 + wave * wave * 7 + blow + push
            for (let y = 0; y < b.h; y += g.size.cellH) { const u = y / b.h; g.dot(b.x + bend * u * u, b.y - y, turf[Math.floor(clamp(0.18 + u * 0.55 + b.c + wave * 0.12 + blow * 0.012) * 9)], bend > 6 ? '/' : '|') }
            if (b.f >= 0) { const x = b.x + bend, y = b.y - b.h; for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) g.dot(x + i * g.size.cellW, y + j * g.size.cellH, i || j ? petal[b.f] : sun[8], '*') }
        })
        for (let i = seeds.length - 1; i >= 0; i--) {
            const b = seeds[i]
            b.age += dt; b.vx *= Math.pow(0.7, dt); b.x += b.vx * dt; b.y += Math.sin(t * 4 + b.p) * 22 * dt
            if (b.age > 4 || b.x > g.W + 10) { seeds.splice(i, 1); continue }
            const left = clamp(4 - b.age)
            if (i % 3 === 0) for (let k = 0; k < 9; k++) g.dot(b.x - k * 3.2, b.y + Math.sin(k * 0.5 + b.p) * 2.5, fade(petal[0], left * (0.5 - k * 0.05)), '-')
            else { g.dot(b.x, b.y, fade(b.c, left), '*'); g.dot(b.x + 2.6, b.y + 1, fade(b.c, left), '*') }
        }
        for (let i = birds.length - 1; i >= 0; i--) { const b = birds[i]; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < -20 || b.x > g.W + 30) birds.splice(i, 1); else bird(g, b, t, wing, 0.9) }
    }
} }

export const isles: Scene = { name: 'Islands in the sky', make: (g, dark) => {
    const puff = pick(dark, ['#5a7aa8', '#9fbfe0', '#eaf5ff'], ['#bcd5ee', '#d6e6f5', '#eef6fc'])
    const sea = [pick(dark, ['#40619a', '#6f93c4'], ['#c9dcf0', '#b9d1ea']), pick(dark, ['#6c90c4', '#a3c3e6'], ['#d3e3f4', '#c4daef']), pick(dark, ['#9fbfe6', '#eef7ff'], ['#dfebf7', '#f1f7fc'])]
    const turf = pick(dark, ['#2f7a4c', '#5cb35c', '#b2e077'], ['#5fae72', '#8acb86', '#c0e5a3'])
    const rock = pick(dark, ['#4a4460', '#7d6f82', '#bfa594'], ['#9c91a8', '#b9aab4', '#dccbc2'])
    const fall = pick(dark, ['#6fb7e6', '#c5ecff', '#ffffff'], ['#6fb2dd', '#9dcfec', '#cfe9f7'])
    const leaf = pick(dark, ['#266b4a', '#4aa35f', '#8fd47a'], ['#4d9a6a', '#77bb82', '#aedda0']), wood = pick(dark, ['#5b4334', '#9a7656'], ['#8a6b54', '#b3947a'])
    const stone = pick(dark, ['#7c8494', '#e3dfd0'], ['#aeb4be', '#e2ded4']), wing = one(dark, '#ffffff', '#5c6f96')
    interface Isle { x: number; y: number; w: number; d: number; p: number; seed: number; fall: number; big: boolean }
    const s = clamp(g.ground / 200, 0.72, 1.5), small = g.W < 560
    const plan: [number, number, number, number][] = small ? [[0.27, 0.6, 128, 0.72], [0.76, 0.76, 96, -0.55], [0.55, 0.36, 50, 0]] : [[0.13, 0.66, 188, 0.66], [0.36, 0.5, 92, 0], [0.55, 0.62, 142, -0.62], [0.72, 0.4, 66, 0], [0.88, 0.72, 176, -0.7]]
    const list: Isle[] = plan.map(([u, v, w, edge], i) => ({ x: g.W * u, y: g.H - g.roof(g.W * u) * v * 0.92, w: w * s, d: w * s * 0.36, p: i * 1.7, seed: i, fall: edge, big: w > 120 }))
    ;[[0.2, 0.44, 56], [0.68, 0.36, 40], [0.9, 0.6, 62]].slice(small ? 1 : 0).forEach(([u, v, w], i) => list.push({ x: g.W * u, y: g.sky * v, w: w * s, d: Math.min(w * s * 0.42, g.sky * 0.4), p: 5 + i, seed: 20 + i, fall: 0, big: false }))
    const lip = (o: Isle, u: number): number => (noise(u * 2.4 + o.seed * 5, 995) - 0.4) * o.w * 0.09 * (1 - u * u)
    const drifting = clouds(g, Math.max(2, Math.round(g.W / 300)), puff, 0.8)
    const birds: Bird[] = []
    const perch = list.filter((o) => o.big).flatMap((o, k) => Array.from({ length: 4 }, (_, i) => ({ o, u: -0.5 + i * 0.23 + hash(i, k) * 0.1, away: 0 })))
    const loose = Array.from({ length: small ? 4 : 9 }, (_, i) => ({ x: g.W * hash(i, 997), y: g.H - g.ground * (0.3 + hash(i, 999) * 0.6), r: 2.5 + hash(i, 1001) * 4.5, p: i }))
    const cloudTop = (x: number, k: number, t: number): number => { const q = x / (46 - k * 5) / s + t * (0.03 + k * 0.035) + k * 9; return g.ground * (0.27 - k * 0.085) + (Math.abs(Math.sin(q)) * 0.6 + Math.abs(Math.sin(q * 2.17 + 1)) * 0.4) * g.ground * 0.13 + Math.sin(x / 210 + k * 2) * g.ground * 0.03 }
    const flood = (k: number, t: number): void => g.hills((x) => cloudTop(x, k, t), (d, x, c, r) => g.shade(sea[k], 1.05 - d / (g.ground * 0.2) - (Math.sin(x / 13 + d / 7) * 0.08), c, r), 'o')
    return (dt, t, m) => {
        drifting(dt)
        flood(0, t)
        const bob = (o: Isle): number => o.y + Math.sin(t * 0.55 + o.p) * 2.6 + (m.on ? clamp(1 - Math.hypot(o.x - m.x, o.y - m.y) / 120) * 4 : 0)
        loose.forEach((b) => disc(g, b.x, b.y + Math.sin(t * 0.8 + b.p) * 4, b.r, (u, v, c, r) => v < -0.3 ? turf[6] : g.shade(rock, 0.7 - u * 0.4, c, r), 'o'))
        list.forEach((o) => {
            const y = bob(o), half = o.w / 2
            if (o.fall) { // Water pours off the edge into the clouds
                const fx = o.x + o.fall * half, fy = y + lip(o, o.fall), end = g.H - cloudTop(fx, 1, t) + 6, w = 5.4 * s
                g.each(fx - w * 1.7, fy, fx + w * 1.7, end, (px, py, c, r) => {
                    const v = (py - fy) / Math.max(1, end - fy)
                    if (Math.abs(px - fx) > w * (0.75 + v * 0.7) || hash(c, r) < v * 0.3 - 0.05) return
                    g.cell(c, r, g.shade(fall, 0.3 + 0.7 * noise(py / 16 - t * 3.4 + hash(c, 7) * 6, c), c, r), '|')
                })
                disc(g, fx, end - 3, 10 * s, (u, v, c, r) => hash(c, r + Math.floor(t * 6)) > 0.5 + Math.hypot(u, v) * 0.4 ? fall[8] : null, '*')
            }
            g.each(o.x - half, y - o.w * 0.08, o.x + half, y + o.d * 1.15, (px, py, c, r) => {
                const u = (px - o.x) / half, top = y + lip(o, u), e = 1 - Math.pow(Math.abs(u), 2.1)
                const deep = 5 + o.d * e * (0.42 + 0.72 * peaks((u + 1) * o.w / 34, 1003 + o.seed))
                if (py < top || py > top + deep) return
                const d = py - top, fringe = 4 + noise(px / 5, 1005 + o.seed) * 9
                g.cell(c, r, d < fringe ? g.shade(turf, 0.98 - d / 16, c, r) : g.shade(rock, 0.92 - d / deep * 0.75 - u * 0.22 + (Math.sin(py / 4.2 + noise(px / 20, 5) * 6) > 0.6 ? -0.18 : 0), c, r), d < fringe ? '"' : '#')
            })
            const stand = (u: number): [number, number] => [o.x + u * half, y + lip(o, u) + 2]
            if (o.w > 60 * s) for (let i = 0; i < (o.big ? 5 : 2); i++) { const u = -0.78 + hash(i, o.seed + 40) * 0.5 + i * (o.big ? 0.24 : 0.5), [x, by] = stand(u); if (Math.abs(u - o.fall) > 0.2 && Math.abs(u) < 0.85 && !(o.seed === 0 && Math.abs(u - 0.18) < 0.2)) roundTree(g, x, by, (24 + hash(i, o.seed + 50) * 20) * s, wood, leaf, i + o.seed, '&', true) }
            if (o.seed === 0) { // A small stone gateway looks out from the largest island
                const [x, by] = stand(0.18)
                for (const k of [-1, 1]) rect(g, x + k * 9 * s - 2.8 * s, by - 26 * s, x + k * 9 * s + 2.8 * s, by, (u, v, c, r) => g.shade(stone, 0.9 - u * 0.6 - (v * 5 % 1 < 0.18 ? 0.2 : 0), c, r), '#')
                rect(g, x - 15 * s, by - 31 * s, x + 15 * s, by - 25 * s, (u, _v, c, r) => g.shade(stone, 1 - u * 0.4, c, r), '=')
            }
        })
        perch.forEach((b) => { if (b.away > 0) { b.away -= dt; return } const x = b.o.x + b.u * b.o.w / 2, y = bob(b.o) + lip(b.o, b.u) - 2; for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [1, -1], [0, 1]]) g.dot(x + i * g.size.cellW, y - 2 + j * g.size.cellH, wing, 'o') })
        m.taps.forEach((tap) => {
            perch.forEach((b) => { if (b.away > 0) return; b.away = rnd(9, 15); const x = b.o.x + b.u * b.o.w / 2; birds.push({ x, y: bob(b.o) - 6, vx: Math.sign(x - tap.x || 1) * rnd(34, 84), vy: rnd(-46, -20), p: rnd(0, TAU), scare: 1 }) })
            for (let i = 0; i < 5; i++) birds.push({ x: tap.x + rnd(-14, 14), y: tap.y, vx: rnd(-90, 90), vy: rnd(-52, -26), p: rnd(0, TAU), scare: 1 })
        })
        flood(1, t)
        for (let i = birds.length - 1; i >= 0; i--) { const b = birds[i]; b.scare = Math.max(0.2, b.scare - dt * 0.25); b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < -20 || b.x < -30 || b.x > g.W + 30) birds.splice(i, 1); else bird(g, b, t, wing) }
        flood(2, t)
    }
} }

export const ride: Scene = { name: 'Coast road ride', make: (g, dark) => {
    const puff = pick(dark, ['#5a7ba0', '#a5c3dc', '#f2f8fc'], ['#c2d8ea', '#dbe9f4', '#eff6fb'])
    const sea = pick(dark, ['#1c4f78', '#2f7ba3', '#5cb0c6', '#a9e0e0'], ['#62a6c6', '#8cc2d7', '#b5dae5', '#dcf0f3'], 14)
    const foam = pick(dark, ['#d8f3f2', '#ffffff'], ['#eaf6f7', '#fafdfd'], 4)
    const cape = pick(dark, ['#35586a', '#54808a'], ['#b9d2da', '#cfe1e4'])
    const bank = pick(dark, ['#2e6b4d', '#58a05b', '#b4d272'], ['#7fbb85', '#a3d096', '#d0e6ab'])
    const road = pick(dark, ['#5f5b63', '#8f8987', '#bfb5a6'], ['#bdb6b2', '#d2cbc3', '#e6dfd4'])
    const wood = pick(dark, ['#6d5a4a', '#bba58a', '#f0e2c8'], ['#a08c78', '#c4b29a', '#e6dac5'])
    const sails = [one(dark, '#fff6e6', '#ffffff'), one(dark, '#ff9d73', '#ee8357'), one(dark, '#ffd36b', '#efb63d')]
    const huts = [pick(dark, ['#a84f4a', '#e88a74'], ['#d27a70', '#efab98']), pick(dark, ['#3f7393', '#78b2cb'], ['#6fa3c0', '#a2c9da']), pick(dark, ['#a8803a', '#efc566'], ['#d2a550', '#efd08c'])]
    const bloom = [one(dark, '#ffd75a', '#eeb32c'), one(dark, '#ff9fb4', '#e57892'), one(dark, '#ffffff', '#b9a6df')]
    const metal = one(dark, '#e85f4d', '#cf4837'), tyre = one(dark, '#20232c', '#4a4d5b'), spoke = one(dark, '#c4ccd6', '#8a92a2')
    const coat = [one(dark, '#f4c34e', '#e5a725'), one(dark, '#c9922c', '#c4871a')], jeans = [one(dark, '#5673a8', '#4a679c'), one(dark, '#3b5282', '#36507f')]
    const skin = one(dark, '#e7b48e', '#d99f78'), hair = one(dark, '#5a3a2c', '#4f3326'), scarf = one(dark, '#6fd0c0', '#2f9f8f'), wing = one(dark, '#ffffff', '#5f7391')
    const s = clamp(g.ground / 200, 0.7, 1.45), level = g.H - g.ground * 0.52, kerb = g.H - g.ground * 0.2, large = s * 1.38
    const surface = water(g, level, sea, foam), drifting = clouds(g, Math.max(2, Math.round(g.W / 260)), puff, 1.15)
    const boats = Array.from({ length: Math.max(2, Math.round(g.W / 330)) }, (_, i) => ({ x: g.W * hash(i, 1101), v: 3 + hash(i, 1103) * 5, c: i % 3, k: 0.7 + hash(i, 1105) * 0.6 }))
    const gulls: Bird[] = Array.from({ length: 5 }, (_, i) => ({ x: g.W * hash(i, 1107), y: g.sky * (0.4 + hash(i, 1109) * 0.5), vx: 12 + i * 3, vy: 0, p: i * 2, scare: 0 }))
    const petals: { x: number; y: number; vx: number; vy: number; age: number; c: number }[] = []
    const rings: { age: number }[] = []
    let way = 0, turn = 0, speed = 46, sprint = 0
    const { cellW, cellH } = g.size, snap = (v: number, cell: number): number => Math.round(v / cell) * cell
    /** Walks over things fixed to the ground of a layer as it slides past, a whole dot at a time. */
    const passing = (shift: number, gap: number, margin: number, draw: (x: number, i: number) => void): void => {
        for (let i = Math.floor((shift - margin) / gap); i * gap - shift < g.W + margin; i++) draw(snap(i * gap - shift, cellW), i)
    }
    return (dt, t, m) => {
        if (m.taps.length) { sprint = 1; rings.push({ age: 0 }); gulls.forEach((b) => { b.scare = 1 }) }
        sprint = Math.max(0, sprint - dt * 0.28)
        speed += ((46 + sprint * 120) * s - speed) * dt * 2
        way += speed * dt; turn += speed * dt / (13.5 * large)
        drifting(dt * (1 + sprint * 2))
        // Headlands far across the water
        g.each(0, level - g.ground * 0.2, g.W, level, (px, py, c, r) => { const tall = g.ground * 0.2 * smooth(0.42, 0.95, noise((px + way * 0.08) / 210, 1111)); if (level - py < tall) g.cell(c, r, g.shade(cape, 0.9 - (level - py) / (g.ground * 0.3), c, r), '^') })
        surface(t, m)
        boats.forEach((b) => {
            b.x -= (b.v + speed * 0.09) * dt
            if (b.x < -40) { b.x = g.W + rnd(20, 120); b.c = (b.c + 1) % 3 }
            const y = level + g.ground * (0.03 + 0.06 * b.k) + Math.sin(t * 1.3 + b.v) * 1.2, h = 27 * b.k * s
            g.each(b.x - h * 0.5, y - h, b.x + h * 0.5, y, (px, py, c, r) => { const v = (py - y + h) / h, u = px - b.x; if (u > 1.5 && u < h * 0.42 * v || u < -1 && u > -h * 0.3 * v * v) g.cell(c, r, u > 0 ? sails[b.c] : sails[0], '/') })
            g.each(b.x - h * 0.42, y, b.x + h * 0.46, y + 5 * b.k * s, (px, py, c, r) => { if (Math.abs(px - b.x) < h * 0.42 - (py - y)) g.cell(c, r, wood[2], '=') })
        })
        // The grassy bank between the beach and the road
        const rise = (x: number): number => g.ground * (0.24 + 0.12 * noise((x + way * 0.55) / 170, 1113))
        g.hills(rise, (d, x, c, r, tall) => g.shade(bank, 0.95 - d / tall * 0.65 + (noise((x + way * 0.55) / 17 + d / 9, 1115) - 0.5) * 0.3, c, r), ',')
        passing(way * 0.55, 190, 60, (x0, i) => {
            const x = x0 + snap(hash(i, 1117) * 90, cellW), base = snap(g.H - rise(x) + 4, cellH)
            if (hash(i, 1119) < 0.45) { // Striped beach huts
                for (let k = 0; k < 3; k++) {
                    const hx = x + k * 21 * s, h = 27 * s, w = 8.4 * s, tone = huts[(i + k + 300) % 3]
                    g.each(hx - w - 2, base - h - 9 * s, hx + w + 2, base, (px, py, c, r) => {
                        const v = (py - base + h + 9 * s) / (9 * s)
                        if (v < 1) { if (Math.abs(px - hx) < (w + 2) * v) g.cell(c, r, tone[1], '^'); return }
                        if (Math.abs(px - hx) < w) g.cell(c, r, Math.abs(px - hx) < 2.7 * s && py > base - 15 * s ? tone[0] : Math.floor((px - hx + 60) / (3.4 * s)) & 1 ? wood[9] : tone[8], '|')
                    })
                }
            } else roundTree(g, x, base, (42 + hash(i, 1121) * 26) * s, wood.slice(0, 5), bank.map((_, k) => bank[Math.max(0, k - 2)]), i & 63, '&', true)
        })
        passing(way * 0.55, 15, 10, (x0, i) => { const x = x0 + hash(i, 1123) * 12, y = g.H - rise(x) + 5 + hash(i, 1125) * g.ground * 0.09, c = bloom[Math.floor(hash(i, 1127) * 3)]; g.dot(x, y, c, '*'); g.dot(x + g.size.cellW, y, c, '*'); g.dot(x, y - g.size.cellH, c, '*') })
        // The road with a painted edge, and a low rail behind it
        passing(way, 34 * s, 40, (x) => rect(g, x - 1.8 * s, kerb - 13 * s, x + 1.8 * s, kerb + 2, (u, _v, c, r) => g.shade(wood, 0.95 - u * 0.5, c, r), '|'))
        rect(g, 0, kerb - 11.5 * s, g.W, kerb - 8 * s, (_u, v, c, r) => g.shade(wood, 1 - v * 0.4, c, r), '=')
        rect(g, 0, kerb, g.W, g.H, (_u, v, c, r) => {
            const x = (c + 0.5) * g.size.cellW + way
            if (v < 0.09) return wood[7]
            if (v > 0.62 && v < 0.7 && x % (58 * s) < 30 * s) return wood[9]
            return g.shade(road, 0.72 - v * 0.42 + (hash(Math.floor(x / g.size.cellW), r) > 0.95 ? 0.3 : 0), c, r)
        }, '.')
        { // The cyclist
        const s = large
        const bx = g.W * (g.W < 560 ? 0.42 : 0.36) + sprint * 34 + Math.sin(t * 0.5) * 6, R = 13.5 * s, wy = kerb + g.ground * 0.095 - R, gap = 19 * s
        const back = { x: bx - gap, y: wy }, front = { x: bx + gap, y: wy }, hub = { x: bx - 1 * s, y: wy + 1.5 * s }, seat = { x: bx - 8 * s, y: wy - 21 * s }, bar = { x: bx + 14 * s, y: wy - 24 * s }
        rect(g, bx - gap - R, wy + R - 1, bx + gap + R, wy + R + 2.6, () => road[1], '_')
        const thick = Math.max(g.size.cellW, 2.7 * s)
        const leg = (phase: number, colour: number): void => {
            const a = turn * 0.62 + phase, foot = { x: hub.x + Math.cos(a) * 6 * s, y: hub.y + Math.sin(a) * 6 * s }, hip = { x: seat.x + 1 * s, y: seat.y - 2 * s }
            const dx = foot.x - hip.x, dy = foot.y - hip.y, d = Math.hypot(dx, dy), len = 15.4 * s, out = Math.sqrt(Math.max(0, len * len - d * d / 4))
            const knee = { x: (hip.x + foot.x) / 2 + dy / d * out, y: (hip.y + foot.y) / 2 - dx / d * out }
            line(g, hip.x, hip.y, knee.x, knee.y, colour, 6 * s, '/'); line(g, knee.x, knee.y, foot.x, foot.y, colour, 4.6 * s, '/'); line(g, foot.x - 2 * s, foot.y + 1, foot.x + 4 * s, foot.y + 1, hair, 3.4 * s, '_')
        }
        leg(Math.PI, jeans[1])
        for (const w of [back, front]) {
            g.each(w.x - R, w.y - R, w.x + R, w.y + R, (px, py, c, r) => { const d = Math.hypot(px - w.x, py - w.y); if (d < R && d > R - 3.1 * s) g.cell(c, r, tyre, 'O') })
            for (let k = 0; k < 3; k++) { const a = turn + k * Math.PI / 3; line(g, w.x - Math.cos(a) * (R - 4 * s), w.y - Math.sin(a) * (R - 4 * s), w.x + Math.cos(a) * (R - 4 * s), w.y + Math.sin(a) * (R - 4 * s), fade(spoke, 0.65), 0, '-') }
        }
        for (const [a, b] of [[back, hub], [hub, { x: bar.x - 2 * s, y: bar.y + 7 * s }], [{ x: seat.x + 1.5 * s, y: seat.y + 6 * s }, { x: bar.x - 2 * s, y: bar.y + 7 * s }], [seat, hub], [{ x: seat.x + 1.5 * s, y: seat.y + 6 * s }, back], [bar, front]]) line(g, a.x, a.y, b.x, b.y, metal, thick, '/')
        line(g, seat.x - 5 * s, seat.y, seat.x + 4 * s, seat.y, hair, 3.4 * s, '='); line(g, bar.x - 5 * s, bar.y, bar.x + 1 * s, bar.y, spoke, thick, '-')
        rect(g, bar.x + 2 * s, bar.y + 2 * s, bar.x + 14 * s, bar.y + 11 * s, (u, v) => (Math.floor(u * 5) + Math.floor(v * 4)) & 1 ? wood[4] : wood[7], '#') // Basket of flowers
        for (let k = 0; k < 5; k++) disc(g, bar.x + (3.4 + k * 2.5) * s, bar.y + (1 - (k % 2) * 3) * s, 2.6 * s, () => bloom[k % 3], '*')
        leg(0, jeans[0])
        const lean = 2 + sprint * 5, neck = { x: seat.x + (11 + lean) * s, y: seat.y - (23 - lean * 0.5) * s }
        line(g, seat.x + 1 * s, seat.y - 4 * s, neck.x, neck.y + 3 * s, coat[0], 11 * s, '#'); line(g, seat.x - 2 * s, seat.y - 5 * s, neck.x - 5 * s, neck.y + 4 * s, coat[1], 4 * s, '#')
        line(g, neck.x, neck.y + 6 * s, bar.x - 5 * s, bar.y - 7 * s, coat[1], 4.6 * s, '/'); line(g, bar.x - 5 * s, bar.y - 7 * s, bar.x - 2 * s, bar.y, skin, 3.4 * s, '/')
        for (let k = 0; k < 12; k++) { const u = k / 11; line(g, neck.x - (3 + u * 25) * s, neck.y + (1 + Math.sin(u * 5 - t * (6 + sprint * 5)) * 4 * u - sprint * u * 3) * s, neck.x - (3 + u * 25) * s, neck.y + (4.4 + Math.sin(u * 5 - t * (6 + sprint * 5)) * 4 * u - sprint * u * 3) * s, scarf, 0, '~') }
        const hx = neck.x + 2.4 * s, hy = neck.y - 6 * s
        disc(g, hx - 1.4 * s, hy - 1 * s, 8.2 * s, () => hair, '@'); disc(g, hx + 1.8 * s, hy + 0.8 * s, 6.4 * s, (u) => u > -0.75 ? skin : hair, 'o'); disc(g, hx - 8 * s, hy + 1 * s, 3.4 * s, () => hair, '@')
        g.dot(hx + 5 * s, hy + 0.4 * s, hair, '.')
        line(g, neck.x - 4 * s, neck.y + 1.5 * s, neck.x + 4 * s, neck.y + 1.5 * s, scarf, 3.6 * s, '~')
        // Ringing the bell shakes petals loose from the basket
        rings.forEach((k) => { k.age += dt; for (let a = -0.9; a < 0.9; a += 0.16) for (const q of [0, 9]) { const d = k.age * 60 + q; g.dot(bar.x + 10 * s + Math.cos(a) * d, bar.y - 6 * s + Math.sin(a) * d, fade(bloom[0], 1 - k.age / 0.8), ')') } })
        while (rings.length && rings[0].age > 0.8) rings.shift()
        if (Math.random() < dt * (1.2 + sprint * 26)) petals.push({ x: bar.x + 6 * s, y: bar.y - 2 * s, vx: -speed * rnd(0.6, 1.3), vy: rnd(-26, 4), age: 0, c: bloom[Math.floor(rnd(0, 3))] })
        for (let i = petals.length - 1; i >= 0; i--) { const b = petals[i]; b.age += dt; b.x += b.vx * dt; b.y += (b.vy + Math.sin(t * 5 + i) * 18) * dt; if (b.age > 3) petals.splice(i, 1); else { g.dot(b.x, b.y, fade(b.c, 3 - b.age), '*'); g.dot(b.x + 2.6, b.y, fade(b.c, 3 - b.age), '*') } }
        }
        gulls.forEach((b) => { b.scare = Math.max(0, b.scare - dt * 0.3); b.x = (b.x + (b.vx + b.scare * 60 - speed * 0.1) * dt + g.W + 60) % (g.W + 60); b.y += Math.sin(t * 0.8 + b.p) * 4 * dt; bird(g, b, t, wing) })
        // Tall grass right at the front slips by fastest
        passing(way * 1.45, 9, 12, (x0, i) => { if (hash(i >> 4, 1129) < 0.45) return; const x = x0 + hash(i, 1131) * 7, h = (5 + hash(i, 1133) * 13) * s; for (let y = 0; y < h; y += g.size.cellH) g.dot(x - y * y / h * 0.32, g.H - y - 1, bank[1 + Math.floor(y / h * 6)], '/') })
    }
} }

export const bridge: Scene = { name: 'Bridge at dusk', make: (g, dark) => {
    const puff = pick(dark, ['#5d4a7d', '#b1799c', '#ffbd9a'], ['#d3bfdc', '#ecc9d2', '#fae0d2'])
    const sun = pick(dark, ['#f0705a', '#ffa86a', '#ffe0a0'], ['#ee8064', '#f8b380', '#fcd9a8'])
    const sea = pick(dark, ['#1e2a52', '#36497f', '#6b6ba2', '#b893b4'], ['#8093c4', '#a3b0d6', '#c8c6e0', '#e8d8e2'], 14), foam = pick(dark, ['#e7cdd6', '#fff0e6'], ['#f3eaef', '#fdf9f7'], 4)
    const shore = [pick(dark, ['#3a3560', '#554a7c'], ['#cdc4de', '#bbb0d2'])], hill = pick(dark, ['#3d3a66', '#5d5284'], ['#d6cee4', '#c5bbda'])
    const stone = pick(dark, ['#4d4760', '#85798e', '#c7afa8', '#f2d6b8'], ['#a69db2', '#c1b7c2', '#dccfcc', '#f1e4d8'], 12), steel = pick(dark, ['#33365a', '#5f6590', '#a3a0bd'], ['#8488a8', '#a5a7c2', '#c6c6d8'])
    const lamp = pick(dark, ['#ffb95a', '#fff0bf'], ['#ee9f2f', '#f9d27e'], 4), tail = one(dark, '#ff6b63', '#dc4a42'), wing = one(dark, '#f1e2ea', '#6a6890')
    const s = clamp(g.ground / 200, 0.72, 1.5), small = g.W < 560
    const level = g.H - g.ground * 0.28, deck = g.H - g.ground * 0.46, thick = 7 * s
    const span = small ? g.W * 0.56 : Math.max(300, g.W * 0.5), first = small ? g.W * 0.22 : g.W * 0.25
    const towers = [first - span, first, first + span, first + span * 2]
    const top = g.H - Math.min(g.roof(first), g.ground * 1.18) * 0.96
    /** Height of the main cable: low halfway between two towers. */
    const cable = (x: number): number => { const u = (((x - first) / span) % 1 + 1) % 1; return top + 6 * s + (deck - 9 * s - top - 6 * s) * (1 - Math.pow(2 * u - 1, 2)) }
    const sx = g.W * 0.5, sr = Math.min(g.ground * 0.19, 46), drifting = clouds(g, Math.max(2, Math.round(g.W / 240)), puff, 1.3), twinkle = stars(g, dark, 0.35)
    const pillar = (x: number): void => {
        const w = 15 * s, leg = 5.4 * s
        g.each(x - w - 3, top - 5 * s, x + w + 3, level + 4, (px, py, c, r) => {
            const u = px - x, a = Math.abs(u)
            if (py < top) { if (a < w * 0.8) g.cell(c, r, stone[10], '='); return }
            if (a > w) return
            // Two pointed openings above the road and one below it
            const openings: [number, number][] = [[top + 11 * s, top + (deck - top) * 0.5], [top + (deck - top) * 0.5 + 7 * s, deck - 2], [deck + thick + 5 * s, level + 8]]
            if (a < w - leg && openings.some(([y0, y1]) => py > y0 + (a / (w - leg)) * (a / (w - leg)) * 9 * s && py < y1)) return
            const seam = (py / (7 * s)) % 1 < 0.17
            g.cell(c, r, g.shade(stone, 0.84 - (u / w + 1) * 0.27 - (seam ? 0.16 : 0) - (py - top) / (level - top) * 0.14, c, r), '#')
        })
        rect(g, x - w - 6 * s, level - 6 * s, x + w + 6 * s, level + 5 * s, (u, v, c, r) => g.shade(stone, 0.62 - u * 0.4 - v * 0.2, c, r), '=')
    }
    let far: ReturnType<typeof buildings> = []
    g.still(() => {
        disc(g, sx, deck - sr * 0.25, sr, (_u, v, c, r) => g.shade(sun, 0.85 - v * 0.6, c, r), '#')
        g.hills((x) => g.ground * 0.28 + g.ground * 0.24 * smooth(0.38, 0.9, noise(x / 230, 1141)), (d, _x, c, r, tall) => g.shade(hill, 1 - d / tall * 1.2, c, r), '^')
        far = buildings(g, 1143, level, { width: [13, 16], height: (x, k) => g.ground * (0.05 + 0.2 * k * smooth(0.25, 0.6, Math.abs(x / g.W - 0.5) * 2)), walls: shore, lit: 0.45, gap: 3 }).filter((w) => w.on)
    })
    const surface = water(g, level, sea, foam, { x: sx, width: sr * 0.85, colours: sun })
    const cars = Array.from({ length: Math.round(g.W / 62) }, (_, i) => ({ x: hash(i, 1147) * g.W, v: (i & 1 ? -1 : 1) * (20 + hash(i, 1149) * 16) * s }))
    const bulbs: { x: number; y: number; on: number; at: number }[] = []
    for (let x = first - Math.ceil(first / 16) * 16; x < g.W + 8; x += 16) bulbs.push({ x, y: cable(x), on: hash(Math.round(x), 3) > 0.35 ? 1 : 0.15, at: -1 })
    const haze = mist(g, pick(dark, ['#8a7a9c', '#e6c9cc'], ['#d9cfe0', '#efe4e8'], 6), level - g.ground * 0.17, level + g.ground * 0.13, 0.75)
    const ship = { x: g.W * 0.12, v: 8 * s }
    const birds: Bird[] = Array.from({ length: 6 }, (_, i) => ({ x: g.W * hash(i, 1151), y: g.sky * (0.45 + hash(i, 1153) * 0.45), vx: 10 + i * 2, vy: 0, p: i * 1.6, scare: 0 }))
    let lit = true
    return (dt, t, m) => {
        twinkle(t, m); drifting(dt)
        m.taps.forEach((tap) => { lit = !lit; bulbs.forEach((b) => { b.at = Math.abs(b.x - tap.x) / 420 }) }) // The lights go in a wave from the click
        far.forEach((w) => g.dot(w.x, w.y, lamp[1 + (w.p > 0.5 ? 1 : 0)], 'o'))
        surface(t, m)
        ship.x += ship.v * dt
        if (ship.x > g.W + 80) ship.x = -80
        const y = level + (g.H - level) * 0.3 + Math.sin(t) * 0.8, L = 44 * s // A slow freighter
        g.each(ship.x - L, y - 6 * s, ship.x + L, y + 5 * s, (px, py, c, r) => { const v = (py - y + 6 * s) / (11 * s), u = (px - ship.x) / L; if (u > -1 + v * 0.05 && u < 1 - v * 0.16) g.cell(c, r, v < 0.18 ? steel[8] : v > 0.72 ? tail : g.shade(steel, 0.42 - v * 0.3, c, r), '#') })
        for (let k = 0; k < 5; k++) rect(g, ship.x - L * 0.42 + k * 10.5 * s, y - (12 + (k % 2) * 5) * s, ship.x - L * 0.42 + (k * 10.5 + 9.5) * s, y - 6 * s, () => [sun[2], steel[7], lamp[0], stone[6], puff[3]][k], '#')
        rect(g, ship.x - L * 0.9, y - 19 * s, ship.x - L * 0.52, y - 6 * s, (u, v) => v < 0.42 && v > 0.16 && u * 5 % 1 > 0.35 ? lamp[2] : stone[10], '#')
        haze(t)
        // Hangers, then the road, then towers and cables in front
        for (let x = first - Math.ceil(first / 8) * 8; x < g.W; x += 8) if (!towers.some((q) => Math.abs(q - x) < 17 * s)) line(g, x, cable(x), x, deck, fade(steel[6], 0.55), 0, '|')
        towers.forEach(pillar)
        rect(g, 0, deck, g.W, deck + thick, (_u, v, c, r) => v < 0.25 ? steel[9] : g.shade(steel, 0.5 - v * 0.35 + (Math.floor((c * g.size.cellW) / 13) & 1 ? 0.1 : 0), c, r), '=')
        for (let x = 0; x < g.W; x += 13) { line(g, x, deck + thick, x + 6.5, deck + thick + 6 * s, steel[3]); line(g, x + 6.5, deck + thick + 6 * s, x + 13, deck + thick, steel[3]) }
        line(g, 0, deck + thick + 6 * s, g.W, deck + thick + 6 * s, steel[4])
        for (let x = 0; x < g.W; x += g.size.cellW * 0.8) { g.dot(x, cable(x), steel[8], '-'); g.dot(x, cable(x) + g.size.cellH, steel[5], '-') }
        cars.forEach((b) => {
            b.x = (b.x + b.v * dt + g.W + 24) % (g.W + 24)
            const way = Math.sign(b.v), cy = deck - 2.4 * s
            rect(g, b.x - 4.5 * s, cy - 2.4 * s, b.x + 4.5 * s, cy + 1, () => way > 0 ? steel[9] : stone[7], '=')
            g.dot(b.x + way * 5 * s, cy, lamp[3], 'o'); g.dot(b.x - way * 5 * s, cy, tail, 'o')
            for (let k = 1; k < 6; k++) g.dot(b.x + way * (5 * s + k * 2.6), cy, fade(lamp[3], 0.5 - k * 0.08), '-')
        })
        bulbs.forEach((b, i) => {
            if (b.at >= 0) { b.at -= dt; if (b.at < 0) b.on = lit ? 1 : 0.15 }
            const near = m.on && Math.hypot(b.x - m.x, b.y - m.y) < 60, v = Math.max(b.on, near ? 1 : 0) * (0.88 + 0.12 * Math.sin(t * 2.3 + i))
            if (v > 0.5) g.each(b.x - 9, b.y - 9, b.x + 9, b.y + 9, (px, py, c, r) => { const d = Math.hypot(px - b.x, py - b.y) / 9; if (d < 1) g.veil(c, r, lamp[1], Math.pow(1 - d, 2) * v * 0.5, '.') })
            disc(g, b.x, b.y, 2.7, () => fade(lamp[3], 0.25 + v * 0.75), 'o')
            if (v > 0.5 && i % 2 === 0) for (let q = level + 6; q < g.H; q += 6) if (hash(Math.floor(q), i + Math.floor(t * 3)) > 0.5) g.dot(b.x + Math.sin(q + t * 2) * 3, q, fade(lamp[2], 0.75 - (q - level) / (g.H - level) * 0.5), '=')
        })
        towers.forEach((x, i) => disc(g, x, top - 9 * s, 2.8, () => fade(tail, 0.3 + 0.7 * smooth(0.4, 0.9, Math.sin(t * 1.6 + i))), '*'))
        birds.forEach((b) => { b.x = (b.x + b.vx * dt) % (g.W + 30); b.y += Math.sin(t * 0.7 + b.p) * 4 * dt; bird(g, b, t, wing, 0.9) })
    }
} }
