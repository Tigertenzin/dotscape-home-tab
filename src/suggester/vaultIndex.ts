import type { App } from 'obsidian'
import type HomeTab from '../main'
import { getSearchFiles } from 'src/utils/getFilesUtils'
import { DEFAULT_FUSE_OPTIONS, FileFuzzySearch, type SearchFile } from './fuzzySearch'

/** Folder scopes make an index each; past this many, start over. */
const MAX_INDEXES = 6

/**
 * The files the search bar looks through, shared by every open tab. Changes in the
 * vault only mark it out of date; the next search rebuilds what it needs, so nothing
 * is indexed while notes are being edited or synced.
 */
export class VaultIndex {
    private files: SearchFile[] | undefined
    private readonly indexes = new Map<string, FileFuzzySearch>()
    private settingsKey = ''

    constructor(private readonly app: App, private readonly plugin: HomeTab) {
        const clear = (): void => this.clear()
        plugin.registerEvent(app.vault.on('create', clear))
        plugin.registerEvent(app.vault.on('delete', clear))
        plugin.registerEvent(app.vault.on('rename', clear))
        plugin.registerEvent(app.metadataCache.on('changed', clear))
        plugin.registerEvent(app.metadataCache.on('resolved', clear))
    }

    private clear(): void {
        this.files = undefined
        this.indexes.clear()
    }

    /** Every file, plus notes that are only linked to if the settings ask for them. */
    all(): SearchFile[] {
        const { unresolvedLinks, searchTitle, searchHeadings, markdownOnly, additionalExtensions } = this.plugin.settings
        const key = JSON.stringify([unresolvedLinks, searchTitle, searchHeadings, markdownOnly, additionalExtensions])
        if (key !== this.settingsKey) {
            this.settingsKey = key
            this.clear()
        }
        return this.files ??= getSearchFiles(this.app, unresolvedLinks)
    }

    /** A search over some of the files. `key` names the selection that `select` makes. */
    search(key: string, select: (files: SearchFile[]) => SearchFile[]): FileFuzzySearch {
        const files = this.all()
        let index = this.indexes.get(key)
        if (!index) {
            if (this.indexes.size >= MAX_INDEXES) this.indexes.clear()
            index = this.create(select(files))
            this.indexes.set(key, index)
        }
        return index
    }

    private create(files: SearchFile[]): FileFuzzySearch {
        const { searchTitle, searchHeadings } = this.plugin.settings
        return new FileFuzzySearch(files, {
            ...DEFAULT_FUSE_OPTIONS,
            ignoreLocation: true,
            fieldNormWeight: 0.5,
            // The file name counts most, then its aliases, title and headings
            keys: [
                { name: 'basename', weight: 10.0 },
                { name: 'aliases', weight: 8.0 },
                ...(searchTitle ? [{ name: 'title', weight: 2.5 }] : []),
                ...(searchHeadings ? [{ name: 'headings', weight: 1.0 }] : []),
            ],
        })
    }
}
