/** Pieces shared by the scenes: skies, trees, water, sprites and drifting things. */
import { clamp, fade, hash, noise, ramp, rnd, smooth, type SceneTick, type Stage } from '../stage'

/** What a scene needs to be drawn. When it appears is decided in ../scenes.ts. */
export type Season = 'winter' | 'spring' | 'summer' | 'autumn'
export interface Scene { name: string; make: (g: Stage, dark: boolean, season?: Season) => SceneTick }

export const TAU = Math.PI * 2
/** [dark theme, light theme] */
export const pick = (dark: boolean, d: string[], l: string[], steps = 10): number[] => ramp(dark ? d : l, steps)

/** Spreads trees and houses out as they grow on a tall pane. */
export const roomy = (g: Stage): number => Math.max(0.75, g.ground / 200)

// --- shared pieces ---------------------------------------------------------

export function moon(g: Stage, dark: boolean, x: number, y: number, r: number, crescent: boolean): void {
    const c = pick(dark, ['#8d8cb8', '#d9d8f2', '#fffdf0'], ['#8f8bc4', '#b9b3e6', '#d8d2f5'])
    g.each(x - r, y - r, x + r, y + r, (px, py, col, row) => {
        const d = Math.hypot(px - x, py - y)
        if (d > r || (crescent && Math.hypot(px - x - r * 0.5, py - y + r * 0.22) < r * 0.88)) return
        const crater = [[-0.3, -0.25, 0.24], [0.25, 0.3, 0.3], [-0.35, 0.4, 0.16], [0.35, -0.35, 0.14]]
            .some(([a, b, s]) => Math.hypot(px - x - a * r, py - y - b * r) < s * r)
        g.cell(col, row, g.shade(c, (crater ? 0.35 : 0.85) - (px - x) / r * 0.25, col, row), 'o')
    })
}

/** Puffy flat-bottomed clouds that fit inside the sky strip. */
export function clouds(g: Stage, count: number, colours: number[], width: number): (dt: number) => void {
    const list = Array.from({ length: count }, (_, i) => {
        const w = clamp(g.sky * 1.5, 90, 240) * width * (0.65 + hash(i, 3) * 0.5)
        const lobes = Array.from({ length: 6 }, (_l, k) => {
            const at = -0.7 + k * 0.28 + (hash(k, i * 13) - 0.5) * 0.12
            return { at, r: (0.2 + hash(k, i * 13 + 1) * 0.16) * (1.12 - Math.abs(at) * 0.7) }
        })
        const tall = Math.min(w * 0.3, g.sky * 0.4)
        return { x: (i + hash(i, 4) * 0.6) / count * (g.W + w) - w / 2, y: g.sky * (0.5 + hash(i, 5) * 0.28), w, tall, v: 3 + hash(i, 6) * 5, lobes }
    })
    return (dt) => list.forEach((cloud) => {
        cloud.x += cloud.v * dt
        if (cloud.x - cloud.w / 2 > g.W) cloud.x = -cloud.w / 2
        g.each(cloud.x - cloud.w / 2, cloud.y - cloud.tall * 1.1, cloud.x + cloud.w / 2, cloud.y, (px, py, c, r) => {
            const u = (px - cloud.x) / (cloud.w / 2)
            const up = (cloud.y - py) / cloud.tall
            let depth = 0
            for (const lobe of cloud.lobes) {
                const d = Math.hypot((u - lobe.at) / lobe.r, (up - lobe.r * 0.9) / (lobe.r * 1.9))
                if (d < 1) depth = Math.max(depth, 1 - d)
            }
            if (depth > 0) g.cell(c, r, g.shade(colours, clamp(up * 1.25 + (0.3 - depth) * 0.5), c, r), 'o')
        })
    })
}

export function stars(g: Stage, dark: boolean, density: number): (t: number, m: { x: number; y: number; on: boolean }) => void {
    const c = pick(dark, ['#8fa2e8', '#cfd8ff', '#fff3c4'], ['#8a97cf', '#7d74c4', '#b58a2a'], 6)
    const area = g.W * (g.sky + g.H * 0.25)
    const list = Array.from({ length: Math.round(area / 900 * density) }, () => {
        // Dense at the top edge, thinning out on the way down.
        const y = Math.pow(Math.random(), 1.7) * (g.sky + g.H * 0.3)
        return { x: rnd(0, g.W), y, p: rnd(0, TAU), v: rnd(0.6, 2.2), c: c[Math.floor(rnd(0, 6))], big: Math.random() < 0.1 }
    })
    return (t, m) => list.forEach((s) => {
        const near = m.on && Math.hypot(s.x - m.x, s.y - m.y) < 70
        const glow = near ? 1 : 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * s.v + s.p))
        g.dotBehind(s.x, s.y, fade(s.c, glow), '*')
        if (s.big || near) {
            const { cellW, cellH } = g.size
            const arm = fade(s.c, glow * 0.55)
            g.dotBehind(s.x - cellW, s.y, arm, '-'); g.dotBehind(s.x + cellW, s.y, arm, '-')
            g.dotBehind(s.x, s.y - cellH, arm, '\''); g.dotBehind(s.x, s.y + cellH, arm, '.')
        }
    })
}

/**
 * Flakes, petals or leaves drifting down. They thin out halfway down the
 * page, so the motion gathers at the top and bottom, and the pointer pushes them.
 */
export function drift(g: Stage, o: { per: number; colours: number[]; glyph: string; fall: [number, number]; sway: number; shapes: [number, number][][] }): SceneTick {
    const make = (y: number) => ({ x: rnd(0, g.W), y, v: rnd(...o.fall), p: rnd(0, TAU), vx: 0, vy: 0, k: Math.random(), c: o.colours[Math.floor(rnd(0, o.colours.length))] })
    const bits = Array.from({ length: Math.round(g.W * g.H / o.per) }, () => make(rnd(0, g.H)))
    return (dt, t, m) => {
        m.taps.forEach((tap) => {
            for (let i = 0; i < 40; i++) {
                const angle = rnd(0, TAU), speed = rnd(40, 170)
                Object.assign(bits[Math.floor(rnd(0, bits.length))], { x: tap.x, y: tap.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, k: 0 })
            }
        })
        const drag = Math.pow(0.12, dt)
        bits.forEach((b, i) => {
            if (m.on) {
                const dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy)
                if (d < 80 && d > 0.1) { b.vx += dx / d * (80 - d) * dt * 14; b.vy += dy / d * (80 - d) * dt * 14 }
            }
            b.vx *= drag; b.vy *= drag
            b.x = (b.x + (Math.sin(t * 0.9 + b.p) * o.sway + b.vx) * dt + g.W) % g.W
            b.y += (b.v + b.vy) * dt
            if (b.y > g.H) { bits[i] = make(-6); return }
            const middle = smooth(g.sky, g.sky + 90, b.y) * (1 - smooth(g.H - g.ground - 90, g.H - g.ground, b.y))
            if (b.k < middle * 0.6) return
            const shape = o.shapes[Math.floor(b.k * 97 + t * (o.shapes.length > 2 ? 1.6 : 0) + b.p) % o.shapes.length]
            shape.forEach(([cx, cy]) => g.dot(b.x + cx * g.size.cellW, b.y + cy * g.size.cellH, b.c, o.glyph))
        })
    }
}

/** A branch reaching in from a top corner. Calls `tip` where blossoms or leaves go. */
export function branch(g: Stage, side: 1 | -1, wood: number[], seed: number, tip: (x: number, y: number, size: number) => void): void {
    let n = 0
    const next = (): number => hash(seed, ++n)
    const limb = (x: number, y: number, angle: number, length: number, width: number, depth: number): void => {
        const steps = Math.ceil(length / 1.5)
        for (let i = 0; i < steps; i++) {
            x += Math.cos(angle) * 1.5 * side
            y += Math.sin(angle) * 1.5
            angle += (next() - 0.5) * 0.14 + (0.12 - angle) * 0.012
            const w = width * (1 - i / steps * 0.6)
            g.each(x - w, y - w, x + w, y + w, (px, py, c, r) => {
                if (Math.hypot(px - x, py - y) <= w) g.cell(c, r, g.shade(wood, 0.5 + (y - py) / w * 0.5, c, r), '#')
            })
            if (depth > 0 && i > steps * 0.25 && next() < 1.5 / length * 3.2) limb(x, y, angle + (next() - 0.45) * 1.5, length * (0.3 + next() * 0.25), w * 0.55, depth - 1)
            if (i > steps * 0.16 && next() < 0.085) tip(x + (next() - 0.5) * 22, y + (next() - 0.5) * 18, 5 + next() * 7)
        }
        tip(x, y, 7 + next() * 6)
    }
    const reach = Math.min(g.W * 0.27, 400)
    const x = side > 0 ? -4 : g.W + 4
    limb(x, g.sky * 0.2, 0.2, reach, 4.6, 2)
    limb(x, g.sky * 0.62, 0.32, reach * 0.55, 3.6, 2)
}

/**
 * Fills a fuzzy round clump, lit from the top left. A clump that moves needs its own `seed`,
 * which fixes its outline and texture to it; otherwise they follow its place on the page.
 */
export function clump(g: Stage, x: number, y: number, r: number, colours: number[], glyph: string, density = 0.86, seed?: number): void {
    const phase = seed ?? x, c0 = seed === undefined ? 0 : Math.round(x / g.size.cellW) - seed * 31, r0 = seed === undefined ? 0 : Math.round(y / g.size.cellH)
    g.each(x - r, y - r, x + r, y + r, (px, py, c, row) => {
        const edge = r * (0.82 + 0.18 * Math.sin(Math.atan2(py - y, px - x) * 5 + phase))
        if (Math.hypot(px - x, py - y) > edge || hash((c - c0) * 3 + 1, row - r0) > density) return
        g.cell(c, row, g.shade(colours, 0.5 - ((px - x) * 0.35 + (py - y) * 0.75) / r * 0.55, c - c0, row - r0), glyph)
    })
}

/** Fills a disc; `paint` gets positions relative to the centre in units of the radius. */
export function disc(g: Stage, x: number, y: number, r: number, paint: (u: number, v: number, c: number, row: number) => number | null, glyph = 'o'): void {
    g.each(x - r, y - r, x + r, y + r, (px, py, c, row) => {
        const u = (px - x) / r, v = (py - y) / r
        if (u * u + v * v > 1) return
        const colour = paint(u, v, c, row)
        if (colour !== null) g.cell(c, row, colour, glyph)
    })
}

/** Fills a rectangle; `paint` gets positions from 0 to 1 across and down. */
export function rect(g: Stage, x0: number, y0: number, x1: number, y1: number, paint: (u: number, v: number, c: number, row: number) => number | null, glyph = '#'): void {
    g.each(x0, y0, x1, y1, (px, py, c, row) => {
        const colour = paint((px - x0) / (x1 - x0), (py - y0) / (y1 - y0), c, row)
        if (colour !== null) g.cell(c, row, colour, glyph)
    })
}

/** A straight line, one dot thick unless `w` says otherwise. */
export function line(g: Stage, x0: number, y0: number, x1: number, y1: number, colour: number, w = 0, glyph = '.'): void {
    const step = Math.min(g.size.cellW, g.size.cellH) * 0.8
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step))
    for (let i = 0; i <= n; i++) {
        const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n
        if (w < step) g.dot(x, y, colour, glyph)
        else g.each(x - w / 2, y - w / 2, x + w / 2, y + w / 2, (_px, _py, c, r) => g.cell(c, r, colour, glyph))
    }
}

/** A little picture made of dots. Each character of `rows` names a colour; '.' is empty. */
export function sprite(g: Stage, x: number, y: number, rows: string[], colours: Record<string, number>, flip = false, scale = 1): void {
    const { cellW, cellH } = g.size
    // ASCII cells are bigger than dots, so skip through the picture to keep its size
    const sx = Math.max(1, Math.round(cellW / 3.4)) / scale, sy = Math.max(1, Math.round(cellH / 3.4)) / scale
    const w = Math.ceil(rows[0].length / sx), h = Math.ceil(rows.length / sy)
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
        const key = rows[Math.floor(r * sy)]?.[Math.floor((flip ? w - 1 - c : c) * sx)]
        if (key && key !== '.') g.dot(x + (c - w / 2) * cellW, y + (r - h / 2) * cellH, colours[key], key)
    }
}

export interface PineStyle { colours: number[]; bark: number; snow?: number[]; lean?: number }
/** A tiered conifer. `lean` bends the top sideways, in pixels. */
export function pineTree(g: Stage, x: number, base: number, h: number, o: PineStyle): void {
    const tiers = Math.max(3, Math.round(h / 24)), lean = o.lean ?? 0
    const reach = h * 0.3 + Math.abs(lean)
    g.each(x - reach, base - h, x + reach, base, (px0, py, c, r) => {
        const t = (py - base + h) / (h * 0.93)
        const px = px0 - lean * Math.pow(clamp(1 - t), 1.6)
        if (t > 1) { if (Math.abs(px - x) < h * 0.028 + 1) g.cell(c, r, o.bark, '|'); return }
        const step = t * tiers % 1
        const half = h * 0.27 * (t * 0.72 + step * 0.28) * (0.4 + 0.6 * smooth(0, 0.25, t)) + 0.8
        const off = (px - x) / half
        if (Math.abs(off) > 1) return
        if (o.snow && step > 0.6 + Math.abs(off) * 0.16 && hash(c, r) > 0.25) g.cell(c, r, g.shade(o.snow, 0.7 - off * 0.3, c, r), '*')
        else g.cell(c, r, g.shade(o.colours, 0.62 - off * 0.45 - step * 0.2, c, r), px < x ? '/' : '\\')
    })
}

/** Conifers along a ground line. */
export function pines(g: Stage, seed: number, gap: [number, number], size: [number, number], ground: (x: number) => number, o: PineStyle, skip: (x: number) => boolean = () => false): void {
    for (let x = hash(seed, 1) * 30, i = 0; x < g.W + 20; x += (gap[0] + hash(i, seed) * gap[1]) * roomy(g), i++) {
        if (!skip(x)) pineTree(g, x, g.H - ground(x) + 3, g.roof(x) * (size[0] + size[1] * hash(i, seed + 1)), o)
    }
}

/** A tree with a round crown of clumps. Set `moving` if it is drawn in a new place each frame. */
export function roundTree(g: Stage, x: number, base: number, h: number, wood: number[], colours: number[], seed: number, glyph = '@', moving = false): void {
    rect(g, x - h * 0.02 - 1.4, base - h * 0.6, x + h * 0.02 + 1.4, base, (_u, _v, c, r) => g.shade(wood, 0.4, c, r), '|')
    const crown: [number, number, number][] = [[-0.3, 0.6, 0.2], [0.3, 0.62, 0.2], [0, 0.6, 0.23], [-0.16, 0.78, 0.2], [0.17, 0.8, 0.19]]
    crown.forEach(([cx, cy, size], k) => clump(g, x + (cx + (hash(k, seed) - 0.5) * 0.1) * h, base - h * cy, h * (size + 0.05 * hash(k + 9, seed)), colours, glyph, 0.95, moving ? seed * 5 + k : undefined))
}

/** Drifting fog that softens whatever is behind it. Its top and bottom are uneven and melt away. */
export function mist(g: Stage, colours: number[], y0: number, y1: number, density: number): (t: number) => void {
    const LANES = 6
    const banks = new Float32Array(g.cols * LANES), top = new Float32Array(g.cols), low = new Float32Array(g.cols), sway = new Float32Array(g.cols)
    const { cellW } = g.size, tall = y1 - y0
    return (t) => {
        // The shape only changes along x, so work it out once per column
        for (let c = 0; c < g.cols; c++) {
            const x = (c + 0.5) * cellW
            for (let n = 0; n < LANES; n++) banks[c * LANES + n] = noise(x / 150 + t * (0.05 + (n & 1) * 0.05) + n * 7.3, 301 + n)
            top[c] = noise(x / 190 - t * 0.035, 331) * 0.34
            low[c] = 1 - noise(x / 170 + t * 0.03, 337) * 0.24
            sway[c] = Math.sin(x / 90 + t * 0.12) * 0.35 + 0.5
        }
        g.each(0, y0, g.W, y1, (_px, py, c, r) => {
            const v = (py - y0) / tall
            const body = smooth(top[c], top[c] + 0.48, v) * (1 - smooth(low[c] - 0.42, low[c], v))
            if (body <= 0) return
            const lane = v * 3.2 + sway[c], k = Math.floor(lane), u = smooth(0, 1, lane - k)
            const bank = banks[c * LANES + k] * (1 - u) + banks[c * LANES + k + 1] * u
            const thick = Math.min(0.96, smooth(0.08, 0.66, bank) * density * body)
            if (thick > 0.01) g.veil(c, r, colours[Math.floor(clamp(0.35 + thick * 0.6) * (colours.length - 1) + hash(c, r) * 0.99)], thick, '~')
        })
    }
}

/** Rolling water below `level`. `glow` lights a path towards the viewer. */
export function water(g: Stage, level: number, sea: number[], foam: number[], glow?: { x: number; width: number; colours: number[] }): (t: number, m: { x: number; y: number; on: boolean }) => void {
    return (t, m) => g.each(0, level, g.W, g.H, (px, py, c, r) => {
        const depth = (py - level) / (g.H - level)
        const swell = Math.sqrt(depth) * (g.H - level) / 7.5 + Math.sin(px * 0.011 + t * 0.35) * 0.3
        const band = Math.floor(swell), crest = 1 - (swell - band)
        const wide = 0.05 - depth * 0.026, way = band & 1 ? 1 : -0.7
        let v = (Math.sin(px * wide + band * 2.4 + t * way * 0.9) * 0.55 + Math.sin(px * wide * 0.37 + band * 5.1 - t * way * 0.5) * 0.45) * (0.45 + crest * 0.75) + crest * 0.3 - 0.2
        if (m.on) { const d = Math.hypot(px - m.x, (py - m.y) * 2); if (d < 90) v += Math.sin(d * 0.16 - t * 7) * (1 - d / 90) * 0.9 }
        if (glow && Math.abs(px - glow.x + Math.sin(py * 0.5 + t * 1.6) * 5) < glow.width * (0.35 + depth * 0.75) && v > -0.1 && hash(c >> 1, r + Math.floor(t * 2.5)) > 0.42) g.cell(c, r, g.shade(glow.colours, 0.45 + v * 0.5, c, r), '=')
        else if (v > 0.76) g.cell(c, r, g.shade(foam, v - 0.5, c, r), '^')
        else g.cell(c, r, g.shade(sea, 0.42 + v * 0.36 - depth * 0.3, c, r), v > 0 ? '~' : '-')
    })
}

/** Mirrors whatever has been drawn above `level` into the water below it. */
export function reflect(g: Stage, level: number, base: number[], strength: number): (t: number) => void {
    const { cellW, cellH } = g.size
    return (t) => g.each(0, level, g.W, g.H, (px, py, c, r) => {
        const depth = (py - level) / (g.H - level)
        const sway = Math.sin(py * 0.7 + t * 1.8) * (1 + depth * 4) + Math.sin(px * 0.05 + t) * 1.5
        const seen = g.read(Math.floor((px + sway) / cellW), Math.floor((level - (py - level) * 2.1) / cellH) - 1)
        const calm = 1 - depth * 0.45
        if (seen && hash(c, r + Math.floor(t * 1.4)) < strength * calm) g.cell(c, r, seen, '=')
        else g.cell(c, r, g.shade(base, 0.7 - depth * 0.5 + Math.sin(px * 0.03 + py * 0.9 + t) * 0.16, c, r), '-')
    })
}

export interface Window { x: number; y: number; on: boolean; p: number }
/** A row of flat-roofed buildings. Returns the windows so the scene can switch them on and off. */
export function buildings(g: Stage, seed: number, base: number, o: { width: [number, number]; height: (x: number, k: number) => number; walls: number[][]; snow?: number[]; lit: number; gap?: number }): Window[] {
    const windows: Window[] = []
    for (let x = -14, i = 0; x < g.W; i++) {
        const w = (o.width[0] + hash(i, seed) * o.width[1]) * Math.min(1.4, roomy(g))
        const h = o.height(x + w / 2, hash(i, seed + 1)), top = base - h, wall = o.walls[Math.floor(hash(i, seed + 2) * o.walls.length)]
        const kind = hash(i, seed + 3)
        rect(g, x, top, x + w, base, (u, _v, c, r) => g.shade(wall, 0.85 - u * 0.6, c, r))
        if (kind > 0.62) { // A narrower top storey
            rect(g, x + w * 0.22, top - h * 0.13, x + w * 0.78, top, (u, _v, c, r) => g.shade(wall, 0.85 - u * 0.6, c, r))
            if (kind > 0.8) line(g, x + w / 2, top - h * 0.13, x + w / 2, top - h * 0.13 - 16, wall[4])
        } else if (kind < 0.22) { // A water tank on legs
            const tx = x + w * 0.62
            line(g, tx - 5, top, tx - 5, top - 7, wall[3]); line(g, tx + 5, top, tx + 5, top - 7, wall[3])
            rect(g, tx - 7, top - 19, tx + 7, top - 6, (u, _v, c, r) => g.shade(wall, 0.7 - u * 0.5, c, r))
        }
        if (o.snow) {
            const snow = o.snow, step = kind > 0.62 ? h * 0.13 : 0
            rect(g, x - 1.5, top - 4, x + w + 1.5, top + 1, (_u, v, c, r) => step && v < 0.5 ? null : g.shade(snow, 1 - v * 0.4, c, r), '*')
            if (step) rect(g, x + w * 0.2, top - step - 4, x + w * 0.8, top - step, (_u, v, c, r) => g.shade(snow, 1 - v * 0.4, c, r), '*')
        }
        const across = Math.max(2, Math.floor((w - 7) / 11)), pitch = (w - 7) / across
        for (let wy = top + 10, k = 0; wy < base - 12; wy += 15, k++) for (let a = 0; a < across; a++) {
            windows.push({ x: x + 3.5 + pitch * (a + 0.5), y: wy, on: hash(i * 31 + a, seed + k) < o.lit, p: hash(k, i * 17 + a) })
        }
        x += w + (o.gap ?? 0) * hash(i, seed + 4)
    }
    return windows
}

/** Draws windows, switches one now and then, and lights those near the pointer. */
export function lightWindows(g: Stage, windows: Window[], lamp: number[], off: number, size: [number, number] = [4.6, 6.6]): (dt: number, m: { x: number; y: number; on: boolean }) => void {
    let wait = 1
    return (dt, m) => {
        wait -= dt
        if (wait < 0 && windows.length) { const w = windows[Math.floor(rnd(0, windows.length))]; w.on = !w.on; wait = rnd(0.25, 1.1) }
        windows.forEach((w) => {
            const near = m.on && Math.hypot(w.x - m.x, w.y - m.y) < 55
            const colour = w.on || near ? lamp[Math.floor(w.p * lamp.length)] : off
            g.each(w.x - size[0] / 2, w.y - size[1] / 2, w.x + size[0] / 2, w.y + size[1] / 2, (_x, _y, c, r) => g.cell(c, r, colour, 'o'))
        })
    }
}

/** Smoke, steam or sparks rising from a point. */
export function rising(g: Stage, x: number, y: number, o: { colours: number[]; rate: number; speed: [number, number]; life: [number, number]; spread: number; grow: number; wind: number; glyph: string }): (dt: number, t: number, extra?: number) => void {
    const bits: { x: number; y: number; vx: number; vy: number; age: number; life: number; c: number }[] = []
    let due = 0
    return (dt, t, extra = 0) => {
        due += dt * o.rate + extra
        for (; due >= 1; due--) bits.push({ x: x + rnd(-o.spread, o.spread) * 0.4, y, vx: rnd(-o.spread, o.spread), vy: -rnd(...o.speed), age: 0, life: rnd(...o.life), c: o.colours[Math.floor(rnd(0, o.colours.length))] })
        for (let i = bits.length - 1; i >= 0; i--) {
            const b = bits[i]
            b.age += dt
            if (b.age > b.life) { bits.splice(i, 1); continue }
            b.x += (b.vx + o.wind * b.age + Math.sin(t * 2 + b.life * 9) * 4) * dt; b.y += b.vy * dt
            const left = 1 - b.age / b.life, r = o.grow * (b.age / b.life)
            if (r < 2) g.dot(b.x, b.y, fade(b.c, left), o.glyph)
            else g.each(b.x - r, b.y - r, b.x + r, b.y + r, (px, py, c, row) => { if (Math.hypot(px - b.x, py - b.y) < r && hash(c, row) < left * 0.7) g.cell(c, row, b.c, o.glyph) })
        }
    }
}
