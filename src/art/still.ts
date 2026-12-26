/** Small still pictures of the scenes, for the settings. */
import { SCENES, seasonOf } from './scenes'
import { Stage } from './stage'

const CELL = 2.6
/** The picture in dots; shown smaller, each dot is one crisp pixel. */
const COLS = 208
const ROWS = 96

/** Paints a moment of a scene, once it has had time to fill with snow, birds or sparks. */
function paintStill(canvas: HTMLCanvasElement, id: string): void {
    const width = COLS * CELL, height = ROWS * CELL
    const stage = new Stage({ width, height, below: 0, sky: height * 0.5, ground: height * 0.8, content: null, cellW: CELL, cellH: CELL })
    const tick = SCENES[id].make(stage, !canvas.ownerDocument.body.classList.contains('theme-light'), seasonOf(new Date()))
    const pointer = { x: -999, y: -999, on: false, taps: [] }
    for (let i = 1; i <= 90; i++) {
        stage.begin()
        tick(0.05, i * 0.05, pointer)
    }
    stage.end()
    canvas.width = stage.cols
    canvas.height = stage.rows
    canvas.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(stage.pixels.buffer as ArrayBuffer), stage.cols, stage.rows), 0, 0)
}

/** Adds a picture of a scene to a settings row. It is drawn when it scrolls into view. */
export function addScenePreview(row: HTMLElement, id: string): void {
    row.addClass('dotscape-scene-row')
    const canvas = row.createEl('canvas', { cls: 'dotscape-scene-preview', attr: { 'aria-hidden': 'true', width: COLS, height: ROWS } })
    row.prepend(canvas)
    const seen = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        seen.disconnect()
        paintStill(canvas, id)
    }, { rootMargin: '200px' })
    seen.observe(canvas)
}
