import { Component, Notice, TAbstractFile, TFile, type App, type BookmarkItem, type BookmarksPlugin, type IconName } from "obsidian";
import { get, type Writable } from "svelte/store";
import type HomeTab from "./main";
import { openBookmarkGroups } from "./store";

export interface bookmarkedFileStore{
    filepath: string
    iconId: IconName | undefined
    // Custom title from the bookmarks panel (shown instead of the file name)
    title?: string
}
export interface bookmarkedFile{
    file: TFile
    iconId: IconName | undefined
    title?: string
}

export interface bookmarkFileRow{
    kind: 'file'
    // Unique among its neighbours
    key: string
    entry: bookmarkedFile
    // The bookmark behind this row; the same file can have one in several groups
    bookmark: BookmarkItem
}
export interface bookmarkGroupRow{
    kind: 'group'
    key: string
    title: string
    // Titles of this group and the groups around it, joined with "/"
    path: string
    // Files inside, including those in nested groups
    count: number
    rows: bookmarkRow[]
}
export type bookmarkRow = bookmarkFileRow | bookmarkGroupRow

/** Kept per device and per vault, so opening a group never touches the synced settings. */
const OPEN_GROUPS_KEY = 'dotscape-open-bookmark-groups'

export class bookmarkedFilesManager extends Component{
    private app: App
    private plugin: HomeTab
    private bookmarkedFilesStore: Writable<bookmarkedFile[]>

    constructor(app: App, plugin: HomeTab, bookmarkedFilesStore: Writable<bookmarkedFile[]>){
        super()

        this.app = app
        this.plugin = plugin
        this.bookmarkedFilesStore = bookmarkedFilesStore
    }

    onload(): void{
        // Load stored bookmarked files, then check if they've changed
        const storedGroups: unknown = this.app.loadLocalStorage(OPEN_GROUPS_KEY)
        if(Array.isArray(storedGroups)) openBookmarkGroups.set(storedGroups.filter((path): path is string => typeof path === 'string'))
        this.loadStoredBookmarkedFiles()
        this.updateBookmarkedFiles()
        // Update stored bookmarked files list when a file is bookmarked or unbookmarked
        const bookmarksPlugin = this.app.internalPlugins.getPluginById('bookmarks')
        if(bookmarksPlugin){
            this.registerEvent(bookmarksPlugin.instance.on('changed', () => this.updateBookmarkedFiles()))
        }
    }

    private updateBookmarkedFiles(): void{
        const bookmarkedFiles = this.getBookmarkedFiles()
        
        this.bookmarkedFilesStore.update((filesArray) => {
            const updatedArray: bookmarkedFile[] = []

            bookmarkedFiles.forEach((bookmarkedFile) => {
                updatedArray.push({
                    file: bookmarkedFile.file,
                    title: bookmarkedFile.title,
                    // Retrieve icon from stored array
                    iconId: filesArray.find((item) => item.file === bookmarkedFile.file)?.iconId ?? undefined
                })
            })
            
            return updatedArray
        })

        void this.storeBookmarkedFiles()
    }

    public updateFileIcon(file: TFile, iconId: IconName): void{
        this.bookmarkedFilesStore.update((filesArray) => {
            const itemIndex = filesArray.findIndex((item) => item.file === file)
            filesArray[itemIndex].iconId = iconId
            return filesArray
        })

        void this.storeBookmarkedFiles()
    }

    private getBookmarkedFiles(): bookmarkedFile[]{
        if(this.app.internalPlugins.getPluginById('bookmarks')){
            const bookmarkedItems = this.app.internalPlugins.plugins.bookmarks.instance.getBookmarks()
            const bookmarkedFiles: bookmarkedFile[] = []
    
            bookmarkedItems.forEach((item: BookmarkItem) => {
                if (item.type === 'file'){
                    const file = this.app.vault.getAbstractFileByPath(item.path)
                    // A file can be bookmarked in several groups, or once per heading; list it once
                    if (file instanceof TFile && !bookmarkedFiles.some((entry) => entry.file === file)){
                        bookmarkedFiles.push({ file, iconId: undefined, title: item.title || undefined })
                    }
                }
            })
            return bookmarkedFiles
        }
        return []
    }

    private async storeBookmarkedFiles(): Promise<void>{
        if(this.app.internalPlugins.getPluginById('bookmarks')){
            let storeObj: bookmarkedFileStore[] = []
            get(this.bookmarkedFilesStore).forEach((item) => storeObj.push({
                filepath: item.file.path, // Store only the path instead of the entire TFile instance
                iconId: item.iconId,
                title: item.title
            }))
            if(JSON.stringify(storeObj) === JSON.stringify(this.plugin.settings.bookmarkedFileStore)) return
            this.plugin.settings.bookmarkedFileStore = storeObj
            await this.plugin.saveData(this.plugin.settings)
        }
    }

    /** Reads the chosen icons again, after another device has changed them. */
    reload(): void {
        this.loadStoredBookmarkedFiles()
        this.updateBookmarkedFiles()
    }

    private loadStoredBookmarkedFiles(): void{
        if(this.app.internalPlugins.getPluginById('bookmarks')){
            let filesToLoad: bookmarkedFile[] = []
            this.app.workspace.onLayoutReady(() => {
                this.plugin.settings.bookmarkedFileStore.forEach((item) => {
                    let file: TAbstractFile | null = this.app.vault.getAbstractFileByPath(item.filepath)
                    if(file && file instanceof TFile){
                        filesToLoad.push({
                            file: file,
                            iconId: item.iconId,
                            title: item.title || undefined
                        })
                    }
                })
                this.bookmarkedFilesStore.set(filesToLoad)   
            })
        }
    }

    public removeBookmark = (bookmark: BookmarkItem) => {
        const bookmarksPlugin: BookmarksPlugin | undefined = this.app.internalPlugins.getPluginById('bookmarks')
        if(bookmarksPlugin){
            bookmarksPlugin.instance.removeItem(bookmark)
        }
        else{
            new Notice("Bookmarks plugin is not enabled")
        }
    }

    public toggleGroup(path: string): void{
        openBookmarkGroups.update((open) => open.includes(path) ? open.filter((item) => item !== path) : [...open, path])
        this.app.saveLocalStorage(OPEN_GROUPS_KEY, get(openBookmarkGroups))
    }

    /**
     * The bookmarked files and groups, in the order of the bookmarks panel.
     * The bookmarks plugin stores a tree: "group" items have a title and child
     * items. Groups without any file to show are left out.
     */
    public getRows(files: bookmarkedFile[]): bookmarkRow[]{
        const iconIds = new Map(files.map((entry) => [entry.file, entry.iconId]))

        const visit = (items: BookmarkItem[], prefix: string): bookmarkRow[] => {
            const rows: bookmarkRow[] = []
            const seen = new Set<TFile>()
            items.forEach((item, index) => {
                if(item.type === 'group'){
                    const path = prefix ? `${prefix}/${item.title ?? ''}` : item.title ?? ''
                    const children = visit(item.items ?? [], path)
                    if(children.length === 0) return
                    const count = children.reduce((sum, row) => sum + (row.kind === 'group' ? row.count : 1), 0)
                    // Two groups can share a title, so the key needs the position too
                    rows.push({ kind: 'group', key: `group:${index}:${path}`, title: item.title || 'Untitled group', path, count, rows: children })
                }
                else if(item.type === 'file'){
                    const file = this.app.vault.getAbstractFileByPath(item.path)
                    // A file can be bookmarked once per heading; list it once in each group
                    if(!(file instanceof TFile) || seen.has(file)) return
                    seen.add(file)
                    rows.push({ kind: 'file', key: `file:${file.path}`, entry: { file, iconId: iconIds.get(file), title: item.title || undefined }, bookmark: item })
                }
            })
            return rows
        }
        const rows = visit(this.app.internalPlugins.getPluginById('bookmarks')?.instance.items ?? [], '')
        return this.keepSelectedGroups(rows)
    }

    /** Selected bookmark group paths from the settings (trim + drop empties) */
    private getSelectedGroups(): string[]{
        return (this.plugin.settings.bookmarkedGroups ?? '')
            .split(',')
            .map((group) => group.trim())
            .filter((group) => group !== '')
    }

    /**
     * Keeps only the groups selected in the settings; when none is selected
     * everything is kept. A single group needs no folder around its files.
     */
    private keepSelectedGroups(rows: bookmarkRow[]): bookmarkRow[]{
        const selectedGroups = this.getSelectedGroups()
        if(selectedGroups.length === 0) return rows

        const found: bookmarkGroupRow[] = []
        const visit = (items: bookmarkRow[], parent: string): void => items.forEach((row) => {
            if(row.kind !== 'group') return
            // Groups from different places are now neighbours, so the key gets their parent too
            if(selectedGroups.includes(row.path)) found.push({ ...row, key: `${parent}>${row.key}` })
            else visit(row.rows, `${parent}>${row.key}`)
        })
        visit(rows, '')
        return found.length === 1 ? found[0].rows : found
    }
}

/** Rows in reading order, going into the groups for which `isOpen` holds. */
export function flattenRows(rows: bookmarkRow[], isOpen: (group: bookmarkGroupRow) => boolean): bookmarkRow[]{
    return rows.flatMap((row) => row.kind === 'group' && isOpen(row) ? [row, ...flattenRows(row.rows, isOpen)] : [row])
}
