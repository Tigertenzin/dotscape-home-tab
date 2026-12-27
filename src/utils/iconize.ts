import { getIcon, type App } from 'obsidian'

/** The parts of the Iconize plugin used here. */
interface Iconize {
    getIconNameFromPath?: (path: string) => string | undefined
    getIconColor?: (path: string) => string | undefined
    getSettings?: () => { iconColor?: string | null }
    api?: {
        getIconByName?: (name: string) => { svgElement?: string } | null
        getEventEmitter?: () => { on: (event: string, listener: () => void) => void, off: (event: string, listener: () => void) => void }
    }
}

export interface FileIcon { svg?: SVGElement; emoji?: string; color?: string }

const ID = 'obsidian-icon-folder'
const iconize = (app: App): Iconize | undefined =>
    (app as unknown as { plugins?: { plugins?: Record<string, Iconize | undefined> } }).plugins?.plugins?.[ID]

/** Reads an icon's drawing without letting it run or load anything. */
function parseSvg(source: string): SVGElement | undefined {
    const svg = new DOMParser().parseFromString(source, 'text/html').querySelector('svg')
    if (!svg) return undefined
    svg.querySelectorAll('script, foreignObject, image, a').forEach((el) => el.remove())
    ;[svg, ...Array.from(svg.querySelectorAll('*'))].forEach((el) => Array.from(el.attributes).forEach((attr) => {
        if (/^on/i.test(attr.name) || /href$/i.test(attr.name) && !attr.value.startsWith('#')) el.removeAttribute(attr.name)
    }))
    return svg
}

/** Icons already read, so that an unchanged icon stays the same object and isn't drawn again. */
const parsed = new Map<string, FileIcon>()
function keep(key: string, make: () => FileIcon | null): FileIcon | null {
    const known = parsed.get(key)
    if (known) return known
    const icon = make()
    if (icon) parsed.set(key, icon)
    return icon
}

/** The icon Iconize shows for a file, or null if it has none or Iconize is off. */
export function iconizeIcon(app: App, path: string): FileIcon | null {
    try {
        const plugin = iconize(app), name = plugin?.getIconNameFromPath?.(path)
        if (!plugin || typeof name !== 'string' || !name) return null
        const color = plugin.getIconColor?.(path) || plugin.getSettings?.().iconColor || undefined
        // Icon names are plain letters and digits; anything else is an emoji
        if (!/^[A-Za-z]/.test(name)) return keep(`${name}|${color}`, () => ({ emoji: name, color }))
        const source = plugin.api?.getIconByName?.(name)?.svgElement
        // Lucide icons that Obsidian has since renamed are still found by their old name
        return keep(`${name}|${color}|${source}`, () => {
            const svg = source ? parseSvg(source)
                : name.startsWith('Li') ? getIcon(name.slice(2).replace(/([a-z])([A-Z0-9])|([A-Z0-9])(?=[A-Z][a-z])/g, (_m, a, b, c) => c ? `${c}-` : `${a}-${b}`).toLowerCase()) ?? undefined
                    : undefined
            return svg ? { svg, color } : null
        })
    } catch (error) {
        console.warn('Dotscape: could not read an icon from Iconize', error)
        return null
    }
}

/** Calls back whenever Iconize's icons may have changed. Returns a function that stops it. */
function watchIconize(app: App, callback: () => void): () => void {
    let emitter: ReturnType<NonNullable<NonNullable<Iconize['api']>['getEventEmitter']>> | undefined
    // Iconize may start after this page has been drawn
    const listen = (): void => {
        const found = iconize(app)?.api?.getEventEmitter?.()
        if (found === emitter) return
        emitter?.off('allIconsLoaded', callback)
        emitter = found
        emitter?.on('allIconsLoaded', callback)
    }
    const refresh = (): void => { listen(); callback() }
    // It has no event for a changed icon, but it saves its settings straight away
    const saved = app.vault.on('raw' as 'modify', ((path: unknown) => { if (typeof path === 'string' && path.includes(ID)) refresh() }) as never)
    const shown = app.workspace.on('active-leaf-change', refresh), arranged = app.workspace.on('layout-change', refresh)
    listen()
    return () => {
        emitter?.off('allIconsLoaded', callback)
        app.vault.offref(saved); app.workspace.offref(shown); app.workspace.offref(arranged)
    }
}

const callbacks = new Set<() => void>()
let stopWatching: (() => void) | undefined

/** Like watchIconize, but every file on every open tab shares one set of listeners. */
export function onIconizeChange(app: App, callback: () => void): () => void {
    callbacks.add(callback)
    stopWatching ??= watchIconize(app, () => callbacks.forEach((changed) => changed()))
    return () => {
        callbacks.delete(callback)
        if (callbacks.size) return
        stopWatching?.()
        stopWatching = undefined
        parsed.clear()
    }
}
