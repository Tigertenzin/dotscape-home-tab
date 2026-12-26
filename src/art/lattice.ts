/** The dots everything on the page is made of: the scenes, the logo and the title. */

/** Distance between dots, and how much of it a dot fills. */
export const PITCH = 2.6
const DOT = 0.68

export interface Lattice {
    /** Device pixels per CSS pixel. */
    ratio: number
    /** Whole device pixels from one dot to the next. This keeps every dot identical and crisp. */
    step: number
}

export function latticeFor(win: Window): Lattice {
    const ratio = Math.min(3, win.devicePixelRatio || 1)
    return { ratio, step: Math.max(2, Math.round(PITCH * ratio)) }
}

/** Device pixels across one dot. */
export const dotFor = (step: number): number => Math.max(1, Math.round(step * DOT))
