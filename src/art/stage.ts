/**
 * The surface scenes draw on: a fine lattice of equal dots, addressed in CSS
 * pixels so a scene looks the same whatever the dot pitch (or ASCII cell) is.
 */
export interface Box { left: number; top: number; right: number; bottom: number }
export interface Pointer { x: number; y: number; on: boolean; taps: { x: number; y: number }[] }
export type SceneTick = (dt: number, t: number, m: Pointer) => void

export interface StageSize {
    width: number
    /** Height down to the ground line, where scenery stands. */
    height: number
    /** Extra depth below the ground line, hidden behind a floating toolbar. */
    below: number
    /** Height of the clear strip above the content; clouds, stars and branches live here. */
    sky: number
    /** Height of the clear strip below the content; scenery stands here. */
    ground: number
    /** The content's column, or null when nothing is in the way. */
    content: { left: number; right: number } | null
    cellW: number
    cellH: number
}

export const clamp = (v: number, a = 0, b = 1): number => v < a ? a : v > b ? b : v
export const smooth = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const rnd = (a: number, b: number): number => a + Math.random() * (b - a)
/** Stable pseudo-random value in [0, 1) for a pair of integers. */
export const hash = (x: number, y: number): number => {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
/** Smooth 1D noise in [0, 1), with a little detail on top. */
export function noise(x: number, seed: number): number {
    const layer = (v: number, k: number): number => {
        const i = Math.floor(v)
        return hash(i, seed + k) + (hash(i + 1, seed + k) - hash(i, seed + k)) * smooth(0, 1, v - i)
    }
    return layer(x, 0) * 0.62 + layer(x * 2.3, 11) * 0.26 + layer(x * 5.1, 23) * 0.12
}

/** Jagged 1D noise in [0, 1): alternating summits and saddles joined by straight slopes. */
export function peaks(x: number, seed: number): number {
    const layer = (v: number, k: number): number => {
        const i = Math.floor(v)
        const at = (n: number): number => n & 1 ? 0.05 + hash(n, seed + k) * 0.35 : 0.6 + hash(n, seed + k) * 0.4
        return at(i) + (at(i + 1) - at(i)) * (v - i)
    }
    return layer(x, 0) * 0.74 + layer(x * 2.7, 31) * 0.18 + layer(x * 7.3, 57) * 0.08
}

type RGB = [number, number, number]
const parse = (hex: string): RGB => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
/** Packs a colour for the little-endian pixel buffer. */
const pack = (c: RGB, alpha: number): number => ((Math.round(clamp(alpha) * 255) << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0
/** `steps` packed colours running evenly through the given stops. */
export function ramp(stops: string[], steps = 10, alpha = 1): number[] {
    const rgb = stops.map(parse)
    return Array.from({ length: steps }, (_, i) => {
        const at = steps === 1 ? 0 : i / (steps - 1) * (rgb.length - 1)
        const k = Math.min(rgb.length - 2, Math.floor(at))
        if (rgb.length === 1) return pack(rgb[0], alpha)
        return pack(rgb[k].map((v, j) => Math.round(v + (rgb[k + 1][j] - v) * (at - k))) as RGB, alpha)
    })
}
export const fade = (colour: number, alpha: number): number => ((colour & 0xffffff) | (Math.round((colour >>> 24) * clamp(alpha)) << 24)) >>> 0

export class Stage {
    readonly cols: number
    readonly rows: number
    /** First row below the ground line. */
    private readonly base: number
    readonly pixels: Uint32Array
    readonly glyphs: Uint16Array
    private readonly stillPixels: Uint32Array
    private readonly stillGlyphs: Uint16Array
    /** 0 where the page's content is, so nothing is ever drawn behind it. */
    private readonly open: Uint8Array
    /** 0 beside the content rising to 1 well away from it, for things that should thin out. */
    private readonly airy: Float32Array
    private colours: Uint32Array
    private chars: Uint16Array

    constructor(readonly size: StageSize) {
        this.cols = Math.ceil(size.width / size.cellW)
        this.base = Math.ceil(size.height / size.cellH)
        this.rows = this.base + Math.ceil(size.below / size.cellH)
        const n = this.cols * this.rows
        this.pixels = new Uint32Array(n)
        this.glyphs = new Uint16Array(n)
        this.stillPixels = new Uint32Array(n)
        this.stillGlyphs = new Uint16Array(n)
        this.open = new Uint8Array(n).fill(1)
        this.airy = new Float32Array(n).fill(1)
        this.colours = this.stillPixels
        this.chars = this.stillGlyphs
    }

    get W(): number { return this.size.width }
    get H(): number { return this.size.height }
    get sky(): number { return this.size.sky }
    get ground(): number { return this.size.ground }

    /** Clears the lattice around the boxes, dissolving over `soft` pixels. */
    setClear(boxes: Box[], soft: number): void {
        this.open.fill(1)
        this.airy.fill(1)
        boxes.forEach((box) => this.addClear(box, soft, 66))
    }

    /** `thin` is how far beyond the soft edge fog and light take to reach full strength. */
    addClear(b: Box, soft: number, thin: number): void {
        const { cellW, cellH } = this.size
        const c0 = Math.max(0, Math.floor((b.left - soft - thin) / cellW))
        const c1 = Math.min(this.cols - 1, Math.ceil((b.right + soft + thin) / cellW))
        const r0 = Math.max(0, Math.floor((b.top - soft - thin) / cellH))
        const r1 = Math.min(this.rows - 1, Math.ceil((b.bottom + soft + thin) / cellH))
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
            const x = (c + 0.5) * cellW
            const y = (r + 0.5) * cellH
            const d = Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom))
            const i = r * this.cols + c
            if (d < soft && hash(c, r) >= smooth(0, 1, d / soft)) this.open[i] = 0
            this.airy[i] *= smooth(soft * 0.7, soft + thin, d)
        }
    }

    /**
     * How high scenery may stand at x: up to the content in the middle, and
     * gently higher in the free margins on either side.
     */
    roof(x: number): number {
        const { content, ground, height } = this.size
        const middle = ground * 0.86
        if (!content) return middle
        const free = Math.max(content.left - x, x - content.right)
        const margin = Math.max(60, Math.min(content.left, this.W - content.right))
        return middle + (Math.min(height * 0.5, ground * 1.45) - middle) * smooth(-20, margin, free)
    }

    /** Starts a frame from the still scenery. */
    begin(): void {
        this.pixels.set(this.stillPixels)
        this.glyphs.set(this.stillGlyphs)
        this.colours = this.pixels
        this.chars = this.glyphs
    }

    /** Draws scenery that never changes; call while making a scene. */
    still(draw: () => void): void {
        this.stillPixels.fill(0)
        this.colours = this.stillPixels
        this.chars = this.stillGlyphs
        draw()
    }

    /** Adds to the still scenery. */
    stillMore(draw: () => void): void {
        this.colours = this.stillPixels
        this.chars = this.stillGlyphs
        draw()
    }

    cell(c: number, r: number, colour: number, glyph: string): void {
        if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return
        const i = r * this.cols + c
        this.colours[i] = colour
        this.chars[i] = glyph.charCodeAt(0)
    }

    /** How freely fog and light may spread in a cell: 0 beside the content, 1 away from it. */
    air(c: number, r: number): number {
        return c < 0 || r < 0 || c >= this.cols || r >= this.rows ? 0 : this.airy[r * this.cols + c]
    }

    /** Lays a see-through colour over a cell: `amount` 0 leaves it, 1 covers it. Thins out near the content. */
    veil(c: number, r: number, colour: number, amount: number, glyph: string): void {
        amount *= this.air(c, r)
        if (amount < 0.012) return
        const under = this.read(c, r)
        if (!under) { this.cell(c, r, fade(colour, amount), glyph); return }
        const mix = (shift: number): number => { const a = (under >>> shift) & 255; return Math.round(a + (((colour >>> shift) & 255) - a) * amount) << shift }
        this.cell(c, r, (mix(0) | mix(8) | mix(16) | (Math.max(under >>> 24, Math.round(amount * 255)) << 24)) >>> 0, String.fromCharCode(this.chars[r * this.cols + c] || 46))
    }

    /** The colour drawn so far in a cell, or 0. */
    read(c: number, r: number): number {
        return c < 0 || r < 0 || c >= this.cols || r >= this.rows ? 0 : this.colours[r * this.cols + c]
    }

    dot(x: number, y: number, colour: number, glyph = '.'): void {
        this.cell(Math.floor(x / this.size.cellW), Math.floor(y / this.size.cellH), colour, glyph)
    }

    /** Like dot, but hidden by any still scenery in front of it. */
    dotBehind(x: number, y: number, colour: number, glyph = '.'): void {
        const c = Math.floor(x / this.size.cellW), r = Math.floor(y / this.size.cellH)
        if (!this.stillPixels[r * this.cols + c]) this.cell(c, r, colour, glyph)
    }

    /** Applies the clear area to the finished frame. */
    end(): void {
        const { open, pixels, cols, base, rows } = this
        // Carry the ground on downwards by scattering the dots of its last few rows
        for (let r = base; r < rows; r++) for (let c = 0; c < cols; c++) {
            const from = (base - 1 - Math.floor(hash(c, r) * 3)) * cols + clamp(c + Math.floor(hash(r, c) * 7) - 3, 0, cols - 1)
            pixels[r * cols + c] = pixels[from]
            this.glyphs[r * cols + c] = this.glyphs[from]
        }
        for (let i = 0; i < open.length; i++) if (!open[i]) pixels[i] = 0
    }

    /** Visits every cell of a pixel rectangle with its centre and lattice position. */
    each(x0: number, y0: number, x1: number, y1: number, visit: (x: number, y: number, c: number, r: number) => void): void {
        const { cellW, cellH } = this.size
        const c0 = Math.max(0, Math.floor(x0 / cellW)), c1 = Math.min(this.cols - 1, Math.floor(x1 / cellW))
        const r0 = Math.max(0, Math.floor(y0 / cellH)), r1 = Math.min(this.rows - 1, Math.floor(y1 / cellH))
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) visit((c + 0.5) * cellW, (r + 0.5) * cellH, c, r)
    }

    /** A filled hill line. `height(x)` is measured up from the bottom edge. */
    hills(height: (x: number) => number, paint: (depth: number, x: number, c: number, r: number, tall: number) => number, glyph: string): void {
        const { cellW, cellH } = this.size
        for (let c = 0; c < this.cols; c++) {
            const x = (c + 0.5) * cellW
            const tall = height(x)
            for (let r = Math.max(0, Math.ceil((this.H - tall) / cellH)); r < this.rows; r++) {
                this.cell(c, r, paint((r + 0.5) * cellH - (this.H - tall), x, c, r, tall), glyph)
            }
        }
    }

    /** Picks from a ramp, dithering between neighbours so shading stays in equal dots. */
    shade(colours: number[], t: number, c: number, r: number): number {
        return colours[Math.floor(clamp(t) * (colours.length - 1) + hash(c, r))]
    }
}
