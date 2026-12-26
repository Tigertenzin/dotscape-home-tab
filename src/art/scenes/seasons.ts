/** What changes with the seasons in scenes that come in four versions. */
import { hash, ramp, type Pointer, type SceneTick, type Stage } from '../stage'
import { drift, line, pick, roundTree, type Season } from './shared'

export interface Look {
    winter: boolean
    /** Leaves or blossom, a few kinds to mix. */
    foliage: number[][]
    wood: number[]
    turf: number[]
    hill: number[]
    snow: number[]
    /** Flowers; berries and sprigs in winter. */
    bloom: number[]
    /** Clouds by day and at dusk, and the low sun. */
    day: number[]
    dusk: number[]
    sun: number[]
}

const flat = (dark: boolean, d: string[], l: string[]): number[] => (dark ? d : l).map((c) => ramp([c], 1)[0])

export function lookOf(dark: boolean, season: Season): Look {
    const p = (d: string[], l: string[]): number[] => pick(dark, d, l)
    const base = {
        winter: season === 'winter',
        wood: p(['#4f3c33', '#8a6b55', '#b99a80'], ['#806452', '#a58a76', '#cdb7a5']),
        snow: p(['#8ea4cb', '#cddaf0', '#ffffff'], ['#b4c4e0', '#d3deef', '#eff4fb'])
    }
    switch (season) {
        case 'spring': return { ...base,
            foliage: [p(['#a84a74', '#ec8cb2', '#ffd6e4'], ['#cf6f98', '#eb9fbf', '#f8cddd']), p(['#b8587f', '#f5a3c2', '#ffe4ee'], ['#d9809f', '#f0b1c9', '#fadae6']), p(['#4d8a45', '#8cc665', '#d2ee9a'], ['#74ad67', '#a2cd8b', '#cfe8b4'])],
            turf: p(['#34744a', '#66b05c', '#bde67e'], ['#86c587', '#abdb9b', '#d5eeb6']), hill: p(['#35625a', '#5d9a74'], ['#c5e3d2', '#aed7bd']),
            bloom: flat(dark, ['#ffffff', '#ff9fc0', '#ffe07a'], ['#e58aae', '#d96a96', '#e9b63a']),
            day: p(['#6b7ba6', '#b3bfe0', '#f8eef8'], ['#ccd9ee', '#e3e6f5', '#f8eff6']), dusk: p(['#7a5590', '#d98fb4', '#ffd0cf'], ['#dcc3e4', '#f3cddb', '#fde5e1']), sun: p(['#ff8f7a', '#ffc08f', '#ffeec2'], ['#f58e7c', '#fbbd95', '#fde2bd']) }
        case 'summer': return { ...base,
            foliage: [p(['#1f5b40', '#3a9157', '#7cc873'], ['#4f9a68', '#77bd84', '#a8daa6']), p(['#266b3c', '#4fa34f', '#9bd46c'], ['#5a9f5c', '#86c07a', '#b7dd9f'])],
            turf: p(['#2a6844', '#4f9a55', '#a3cf6c'], ['#7dbd7f', '#a0d191', '#cbe6a8']), hill: p(['#2d5b56', '#4d8a6b'], ['#bcdccb', '#a3cfb5']),
            bloom: flat(dark, ['#ffd23f', '#ff7a59', '#ffffff'], ['#efae1c', '#e8623f', '#7ba5dd']),
            day: p(['#5a7ba0', '#a5c3dc', '#f2f8fc'], ['#c2d8ea', '#dbe9f4', '#eff6fb']), dusk: p(['#8a4a63', '#e58a66', '#ffd890'], ['#f0bda4', '#f9d3ae', '#fdeac8']), sun: p(['#ff7a3d', '#ffb84e', '#fff0a6'], ['#f5813d', '#fab655', '#fde19a']) }
        case 'autumn': return { ...base,
            foliage: [p(['#9c3524', '#dd5d3a', '#ff9a66'], ['#b8452c', '#d9704e', '#eda080']), p(['#ad5d1b', '#ee9338', '#ffc56f'], ['#c56f1c', '#e09545', '#f2bd7a']), p(['#a37c1f', '#e8c04a', '#ffe796'], ['#b98d1c', '#d8b048', '#ecd28a'])],
            turf: p(['#6b5a2c', '#a88f43', '#e2c56c'], ['#c4a964', '#d9c284', '#eeddab']), hill: p(['#5e4a3a', '#957049'], ['#e4d0b4', '#d8bd98']),
            bloom: flat(dark, ['#f08a35', '#d9483b', '#ffd36b'], ['#dd7422', '#c23c30', '#d9a22c']),
            day: p(['#6f6a78', '#b3a7a2', '#efe2d0'], ['#d9d3d3', '#e9e0d8', '#f7efe4']), dusk: p(['#7d3b4e', '#d56b4c', '#ffb878'], ['#eab09c', '#f4c7a2', '#fbe0c2']), sun: p(['#e8502f', '#ff9442', '#ffd985'], ['#e55f38', '#f5984f', '#fbcf8f']) }
        default: return { ...base,
            foliage: [base.snow], turf: base.snow, hill: p(['#5b719c', '#93a9cd'], ['#d5dff0', '#c5d2e8']),
            bloom: flat(dark, ['#e8484f', '#4fa06a', '#ffd76a'], ['#d2383f', '#3a8a57', '#e0a830']),
            day: p(['#5d6a88', '#98a7c4', '#dfe8f5'], ['#cbd4e4', '#dce4ef', '#eef2f8']), dusk: p(['#565a8e', '#a292c4', '#f2cfdc'], ['#c9cce6', '#dcd3ea', '#f3e3ec']), sun: p(['#f59aa0', '#ffc9b8', '#fff3e4'], ['#f3a3a5', '#f9c9bc', '#fdeadd']) }
    }
}

/** A bare tree with snow lying along its branches. Its shape depends only on `seed`. */
export function bareTree(g: Stage, x: number, base: number, h: number, look: Look, seed: number): void {
    let n = 0
    const { cellH } = g.size
    const limb = (x0: number, y0: number, angle: number, length: number, depth: number): void => {
        const x1 = x0 + Math.cos(angle) * length, y1 = y0 + Math.sin(angle) * length, w = depth > 2 ? h * 0.045 : 0
        line(g, x0, y0, x1, y1, look.wood[2 + depth], w, '|')
        if (depth < 4) line(g, x0, y0 - cellH * (w ? 1.6 : 1), x1, y1 - cellH, look.snow[7 + (n % 3)], 0, '*')
        if (!depth) return
        for (const side of [-1, 1]) limb(x1, y1, angle + side * (0.36 + hash(seed, ++n) * 0.34), length * (0.62 + hash(seed, n + 40) * 0.18), depth - 1)
    }
    limb(x, base, -Math.PI / 2 + (hash(seed, 77) - 0.5) * 0.14, h * 0.34, 4)
}

/** A tree dressed for the season. Set `moving` if it is drawn in a new place each frame. */
export function seasonTree(g: Stage, x: number, base: number, h: number, look: Look, seed: number, moving = false): void {
    if (look.winter) bareTree(g, x, base, h * 1.02, look, seed)
    else roundTree(g, x, base, h, look.wood, look.foliage[Math.floor(hash(seed, 1201) * look.foliage.length)], seed, '&', moving)
}

/** Snow, petals or leaves in the air; clear in summer. */
export function weather(g: Stage, dark: boolean, season: Season, look: Look): SceneTick {
    if (season === 'summer') return () => undefined
    const quiet: Pointer = { x: 0, y: 0, on: false, taps: [] }
    const leaf: [number, number][][] = [[[0, 0], [1, 0], [1, 1]], [[0, 0], [1, 1], [0, 1]], [[1, 0], [0, 1], [1, 1]]]
    const fall = season === 'winter'
        ? drift(g, { per: 3000, colours: dark ? look.snow.slice(6) : look.snow.slice(0, 4), glyph: '*', fall: [18, 38], sway: 14, shapes: [[[0, 0]], [[0, 0], [1, 0], [0, 1], [1, 1]]] })
        : season === 'spring'
            ? drift(g, { per: 9500, colours: look.foliage[0].slice(4), glyph: '*', fall: [13, 26], sway: 24, shapes: [[[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 1]]] })
            : drift(g, { per: 9500, colours: [...look.foliage[0].slice(4), ...look.foliage[1].slice(4), ...look.foliage[2].slice(4)], glyph: '&', fall: [15, 30], sway: 34, shapes: leaf })
    return (dt, t, m) => { quiet.x = m.x; quiet.y = m.y; quiet.on = m.on; fall(dt, t, quiet) }
}

/** Fallen leaves or petals dotted over the ground, for a cell. */
export const litter = (look: Look, season: Season, c: number, r: number): number => {
    const chance = season === 'autumn' ? 0.045 : season === 'spring' ? 0.022 : 0, h = hash(c * 7 + 3, r)
    return h < chance ? look.foliage[season === 'autumn' ? (c + r) % 3 : 0][6] : 0
}
