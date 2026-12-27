import { NARROW_PANE } from '../settings'
import { PITCH, dotFor, latticeFor } from './lattice'
import { SCENES, nextScene, pickScene, seasonOf, type PickRules } from './scenes'
import { Stage, clamp, type Box, type Pointer, type SceneTick, type StageSize } from './stage'

export type ArtPosition = 'banner' | 'behind'
export type ArtStyle = 'ascii' | 'dots'

const INTERACTIVE = 'button, input, a, [role="button"], .home-tab-file-item, .home-tab-suggestion-container, .home-tab-search-overlay'
/** What the art must stay clear of when it sits behind the page. */
const CONTENT = '.home-tab-vault-stats, .home-tab-searchbar, .home-tab-periodic-notes-container, .home-tab-recent-files-container, .home-tab-bookmarked-files-container'
const PUSH = 46
/** The scene shown most recently in any tab, so a new tab brings a change. */
let lastScene = ''

/** Draws one scene on a canvas sized to the pane. */
export class DotEngine {
    private readonly win: Window
    private readonly ctx: CanvasRenderingContext2D
    private readonly small: HTMLCanvasElement
    private readonly observer: ResizeObserver
    private readonly viewport: IntersectionObserver
    private readonly stillness: MediaQueryList
    private readonly pointer: Pointer = { x: 0, y: 0, on: false, taps: [] }
    private readonly listeners = new AbortController()
    private stage: Stage | null = null
    private image: ImageData | null = null
    private lattice: CanvasPattern | null = null
    private tick: SceneTick | null = null
    private ratio = 1
    private key = ''
    private dark = false
    private time = 0
    private push = 0
    private last: number | null = null
    private frame = 0
    private stale = true
    private drawn = false
    private sceneId = ''
    private style: ArtStyle = 'dots'

    constructor(
        private readonly canvas: HTMLCanvasElement,
        private readonly pane: HTMLElement,
        private readonly button: HTMLElement,
        private position: ArtPosition,
        /** How much larger than its layout box the title is painted. */
        private readonly titleScale: () => number,
        private readonly onScene: (name: string) => void,
    ) {
        this.win = canvas.ownerDocument.defaultView ?? window
        this.ctx = canvas.getContext('2d') as CanvasRenderingContext2D
        this.small = canvas.ownerDocument.createElement('canvas')
        const options = { signal: this.listeners.signal, passive: true }
        pane.addEventListener('pointermove', (e) => this.track(e), options)
        pane.addEventListener('pointerdown', (e) => {
            this.track(e)
            if (this.pointer.on && !(e.target as Element).closest(INTERACTIVE)) this.pointer.taps.push({ x: this.pointer.x, y: this.pointer.y })
        }, options)
        const leave = (): void => { this.pointer.on = false }
        pane.addEventListener('pointerleave', leave, options)
        pane.addEventListener('pointercancel', leave, options)
        pane.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') leave() }, options)
        const refresh = (): void => { this.stale = true }
        // A banner scrolls along with the page, so nothing moves relative to it
        pane.addEventListener('scroll', () => { if (this.position === 'behind') refresh() }, options)
        this.observer = new ResizeObserver(refresh)
        this.observer.observe(pane)
        const page = pane.querySelector('.home-tab')
        if (page) this.observer.observe(page)
        this.stillness = this.win.matchMedia('(prefers-reduced-motion: reduce)')
        const loop = (now: number): void => {
            this.frame = this.win.requestAnimationFrame(loop)
            this.step(now)
        }
        // Runs only while some of the canvas is in view: not in background tabs, nor once a banner is scrolled away
        const Observer = (this.win as Window & typeof globalThis).IntersectionObserver
        this.viewport = new Observer((entries) => {
            this.win.cancelAnimationFrame(this.frame)
            this.last = null
            if (entries[entries.length - 1].isIntersecting) this.frame = this.win.requestAnimationFrame(loop)
        })
        this.viewport.observe(canvas)
    }

    destroy(): void {
        this.win.cancelAnimationFrame(this.frame)
        this.observer.disconnect()
        this.viewport.disconnect()
        this.listeners.abort()
    }

    setStyle(style: ArtStyle): void {
        this.style = style
        this.stale = true
    }

    setPosition(position: ArtPosition): void {
        this.position = position
        this.stale = true
    }

    /** `mode` is a scene key or a way of choosing one; see pickScene. */
    setScene(mode: string, rules: PickRules): void {
        this.show(pickScene(mode, rules, lastScene))
    }

    nextScene(mode: string, hidden: string[]): void {
        this.show(nextScene(this.sceneId, mode, hidden))
    }

    show(id: string): void {
        this.sceneId = id
        lastScene = id
        this.onScene(SCENES[id].name)
        this.stale = true
    }

    private track(e: PointerEvent): void {
        const box = this.canvas.getBoundingClientRect()
        this.pointer.x = e.clientX - box.left
        this.pointer.y = e.clientY - box.top
        this.pointer.on = this.pointer.y >= 0 && this.pointer.y <= box.height
    }

    /** The page's content on the canvas, as one box from the title to the last list. */
    private measure(): Box | null {
        const origin = this.canvas.getBoundingClientRect()
        const boxes: Box[] = []
        const add = (el: Element, scale = 1): void => {
            const r = el.getBoundingClientRect()
            if (!r.width || !r.height) return
            const gx = r.width * (scale - 1) / 2, gy = r.height * (scale - 1) / 2
            boxes.push({ left: r.left - gx - origin.left, right: r.right + gx - origin.left, top: r.top - gy - origin.top, bottom: r.bottom + gy - origin.top })
        }
        this.pane.querySelectorAll('.home-tab-wordmark-container').forEach((el) => add(el, this.titleScale()))
        this.pane.querySelectorAll(CONTENT).forEach((el) => add(el))
        if (!boxes.length) return null
        return {
            left: Math.min(...boxes.map((b) => b.left)), right: Math.max(...boxes.map((b) => b.right)),
            top: Math.min(...boxes.map((b) => b.top)), bottom: Math.max(...boxes.map((b) => b.bottom))
        }
    }

    /** How much of the pane's bottom edge Obsidian's floating phone toolbar covers. */
    private toolbar(): number {
        const bar = this.canvas.ownerDocument.querySelector('.mobile-navbar')?.getBoundingClientRect()
        const pane = this.pane.getBoundingClientRect()
        // On an unfolded phone the buttons stand beside the page instead of over it
        if (!bar?.height || bar.height > bar.width || bar.left >= pane.right || bar.right <= pane.left) return 0
        if (bar.top >= pane.bottom || bar.bottom <= pane.top) return 0
        return Math.round(clamp(pane.bottom - bar.top, 0, pane.height * 0.25))
    }

    /** Re-measures the page; rebuilds the scene only if its space really changed. */
    private fit(): void {
        const width = this.pane.clientWidth
        const paneHeight = this.pane.clientHeight
        if (!width || !paneHeight || !this.sceneId) return
        const behind = this.position === 'behind'
        const small = width < NARROW_PANE
        const titled = !!this.pane.querySelector('.home-tab-wordmark-container')
        const total = behind ? paneHeight : Math.round(Math.max(130, Math.min(460, paneHeight * (!small ? 0.34 : titled ? 0.27 : 0.32))))
        const covered = this.toolbar()
        const below = behind ? covered : 0
        const height = total - below
        const dots = this.style === 'dots'

        // Room that is always kept free under the lists, so scenery shows even on a short pane.
        const reserve = Math.round(Math.max(110, Math.min(240, paneHeight * 0.2)))
        this.pane.style.setProperty('--dotscape-ground', `${behind ? reserve + below : covered && covered + 16}px`)
        this.pane.style.setProperty('--dotscape-sky', !small ? '0px' : titled ? (behind ? '44px' : '0px') : behind ? `${Math.round(paneHeight * 0.3)}px` : '14px')
        // The scene's name belongs to the top of the page, not on top of the lists
        this.button.style.visibility = behind && this.pane.scrollTop > 24 ? 'hidden' : ''
        const box = behind ? this.measure() : null
        const scroll = this.pane.scrollTop
        const size: StageSize = {
            width, height, below,
            sky: box ? Math.max(50, Math.min(height * 0.35, box.top + scroll)) : height * 0.5,
            ground: box ? Math.max(reserve * 0.92, Math.min(height * 0.46, height - box.bottom - scroll)) : height * 0.8,
            content: box && { left: box.left, right: box.right },
            cellW: dots ? PITCH : 7, cellH: dots ? PITCH : 11,
        }
        const lattice = latticeFor(this.win)
        this.ratio = lattice.ratio
        if (dots) size.cellW = size.cellH = lattice.step / lattice.ratio
        const round = (v: number): number => Math.round(v / 4)
        const key = [this.sceneId, this.style, this.dark, this.ratio, width, height, below, round(size.sky), round(size.ground), round(box?.left ?? 0), round(box?.right ?? 0)].join()
        if (key !== this.key || !this.stage) {
            this.key = key
            this.canvas.style.width = `${width}px`
            this.canvas.style.height = `${total}px`
            this.canvas.width = Math.round(width * this.ratio)
            this.canvas.height = Math.round(total * this.ratio)
            this.stage = new Stage(size)
            this.small.width = this.stage.cols
            this.small.height = this.stage.rows
            this.image = new ImageData(new Uint8ClampedArray(this.stage.pixels.buffer as ArrayBuffer), this.stage.cols, this.stage.rows)
            this.lattice = dots ? this.makeLattice(Math.round(size.cellW * this.ratio)) : null
            this.tick = SCENES[this.sceneId].make(this.stage, this.dark, seasonOf(new Date()))
            this.time = 0
        }
        const clear: Box[] = []
        if (box) clear.push({ left: box.left - 6, right: box.right + 6, top: box.top - 4, bottom: box.bottom + 2 })
        const label = this.button.getBoundingClientRect()
        const origin = this.canvas.getBoundingClientRect()
        this.stage.setClear(clear, small ? 14 : 30)
        this.stage.addClear({ left: label.left - origin.left, right: label.right - origin.left, top: label.top - origin.top, bottom: label.bottom - origin.top }, 8, 34)
        this.drawn = false
    }

    /** A tile that keeps one square of each cell and cuts the gaps between dots. */
    private makeLattice(step: number): CanvasPattern | null {
        const tile = this.canvas.ownerDocument.createElement('canvas')
        tile.width = tile.height = step
        const dot = dotFor(step)
        const ctx = tile.getContext('2d')
        ctx?.fillRect(0, 0, dot, dot)
        return this.ctx.createPattern(tile, 'repeat')
    }

    private step(now: number): void {
        // Skip hidden tabs, and cap at about 30 fps to save battery.
        if (!this.canvas.offsetParent) { this.last = null; return }
        if (this.last !== null && now - this.last < 32) return
        const dark = !this.canvas.ownerDocument.body.classList.contains('theme-light')
        if (dark !== this.dark) { this.dark = dark; this.stale = true }
        // Moving to a screen with another pixel density doesn't resize anything
        if (this.ratio !== latticeFor(this.win).ratio) this.stale = true
        if (this.stale) { this.stale = false; this.fit() }
        if (!this.stage || !this.tick) return
        const dt = this.last === null ? 0.033 : Math.min(0.1, (now - this.last) / 1000)
        this.last = now
        // Dots the pointer pushed aside still get to slide back
        if (this.stillness.matches && this.drawn && !this.pointer.on && this.push < 0.03) return
        this.time += dt
        this.push += ((this.pointer.on ? 1 : 0) - this.push) * Math.min(1, dt * 9)
        this.stage.begin()
        this.tick(dt, this.time, this.pointer)
        this.stage.end()
        this.pointer.taps.length = 0
        if (this.style === 'dots') this.paintDots(this.stage)
        else this.paintText(this.stage)
        this.drawn = true
    }

    private paintDots(stage: Stage): void {
        const { ctx, canvas, small } = this
        const step = Math.round(stage.size.cellW * this.ratio)
        if (this.image) small.getContext('2d')?.putImageData(this.image, 0, 0)
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.globalCompositeOperation = 'source-over'
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(small, 0, 0, stage.cols * step, stage.rows * step)
        if (this.lattice) {
            ctx.globalCompositeOperation = 'destination-in'
            ctx.fillStyle = this.lattice
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            ctx.globalCompositeOperation = 'source-over'
        }
        if (this.push > 0.03) this.pushDots(stage, step)
    }

    /** Dots near the pointer slide away from it, like the title's do. */
    private pushDots(stage: Stage, step: number): void {
        const { ctx } = this
        const reach = Math.round(PUSH * this.ratio / step)
        const px = this.pointer.x * this.ratio, py = this.pointer.y * this.ratio
        const cc = Math.floor(px / step), cr = Math.floor(py / step)
        const dot = dotFor(step)
        const near: [number, number, number][] = []
        for (let r = Math.max(0, cr - reach); r <= Math.min(stage.rows - 1, cr + reach); r++) for (let c = Math.max(0, cc - reach); c <= Math.min(stage.cols - 1, cc + reach); c++) {
            const colour = stage.pixels[r * stage.cols + c]
            if (!colour) continue
            const x = c * step, y = r * step
            const dx = x + step / 2 - px, dy = y + step / 2 - py
            const d = Math.hypot(dx, dy) / (reach * step)
            if (d >= 1) continue
            ctx.clearRect(x, y, step, step)
            const shift = (1 - d) * (1 - d) * reach * step * 0.42 * this.push / Math.max(0.05, d) / (reach * step)
            near.push([x + dx * shift, y + dy * shift, colour])
        }
        for (const [x, y, colour] of near) {
            ctx.fillStyle = css(colour)
            ctx.fillRect(x, y, dot, dot)
        }
    }

    private paintText(stage: Stage): void {
        const { ctx } = this
        const { cellW, cellH } = stage.size
        ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0)
        ctx.clearRect(0, 0, stage.W, stage.H + stage.size.below)
        ctx.font = `${Math.round(cellH * 0.95)}px ui-monospace, Menlo, monospace`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        let last = 0
        for (let i = 0; i < stage.pixels.length; i++) {
            const colour = stage.pixels[i]
            if (!colour) continue
            if (colour !== last) { ctx.fillStyle = css(colour); last = colour }
            ctx.fillText(String.fromCharCode(stage.glyphs[i]), (i % stage.cols + 0.5) * cellW, (Math.floor(i / stage.cols) + 0.5) * cellH)
        }
    }
}

const css = (c: number): string => `rgba(${c & 255},${(c >> 8) & 255},${(c >> 16) & 255},${(c >>> 24) / 255})`
