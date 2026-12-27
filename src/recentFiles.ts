import { Component, debounce, type App, TFile, TAbstractFile } from "obsidian";
import { get } from "svelte/store";
import type HomeTab from "./main";
import { recentFiles } from "./store";

export interface recentFile{
    file: TFile,
    timestamp: number,
}

export interface recentFileStore{
    filepath: string,
    timestamp: number,
}

export class RecentFileManager extends Component{
    private app: App
    private plugin: HomeTab
    // Guards against persisting the in-memory list before the stored list has been loaded on
    // startup, which would overwrite the persisted recent files with an empty/partial list
    private storedFilesLoaded = false
    // The list lives in the same file as the settings, so opening several notes in a row saves it once
    private readonly storeSoon = debounce(() => { void this.storeRecentFiles() }, 2000)

    constructor(app: App, plugin: HomeTab){
        super()
        this.app = app
        this.plugin = plugin
    }
    
    onload(): void {
        this.registerEvent(this.app.workspace.on('file-open', (file) => {if(file){this.updateRecentFiles(file); this.storeSoon()}})) // Save file to recent files list on opening
        this.registerEvent(this.app.vault.on('delete', (file) => {
            if (file instanceof TFile) {
                this.removeRecentFile(file)
            }
        })) // Remove recent file if deleted (removeRecentFile persists the updated list)
        this.registerEvent(this.app.vault.on('rename',  (file) => file instanceof TFile ? this.onFileRename() : null)) // Update displayed name on file rename

        this.loadStoredRecentFiles()
    }

    private updateRecentFiles(openedFile: TFile): void{
        recentFiles.update((filesArray) => {
            // If file is already in the recent files list update only the timestamp
            if(filesArray.some((item) => item.file === openedFile)){
                const itemIndex = filesArray.findIndex((item) => item.file === openedFile)
                filesArray[itemIndex].timestamp = Date.now()
            }
            // If the recent files list is full replace the last (oldest) item
            else if(filesArray.length >= this.plugin.settings.maxRecentFiles){
                filesArray[filesArray.length - 1] = {
                    file: openedFile,
                    timestamp: Date.now()
                }
            }
            // If there is space and the file is not already in the recent files list add it
            else{
                filesArray.push({
                    file: openedFile,
                    timestamp: Date.now(),
                })
            }
            // Sort files by descending (new to old) opening time
            return filesArray.sort((a,b) => b.timestamp - a.timestamp)
        })
    }
    
    removeRecentFile(file: TFile): void{
        if(!get(recentFiles).some((recentFile) => recentFile.file === file)) return
        recentFiles.update((filesArray) => filesArray.filter((recentFile) => recentFile.file !== file))

        void this.storeRecentFiles()
    }

    onNewMaxListLenght(newValue: number){
        const currentLenght = get(recentFiles).length
        if(newValue < currentLenght){
            this.removeRecentFiles(currentLenght - newValue)
        }
    }

    private removeRecentFiles(number: number){
        recentFiles.update((filesArray) => {
            filesArray.splice(filesArray.length - number, number)
            return filesArray
        })
        
        void this.storeRecentFiles()
    }

    private onFileRename(): void{
        // Trigger refresh of svelte component, not sure if it's the best approach
        recentFiles.update((filesArray) => filesArray)
        this.storeSoon() // the stored paths have changed
    }

    private async storeRecentFiles(): Promise<void>{
        if(!this.storedFilesLoaded) return // Skip persisting during startup, before the stored list has been loaded
        if(this.plugin.settings.storeRecentFile){
            let storeObj: recentFileStore[] = []
            get(recentFiles).forEach((item) => storeObj.push({
                filepath: item.file.path, // Store only the path instead of the entire TFile instance
                timestamp: item.timestamp
            }))
            if(JSON.stringify(storeObj) === JSON.stringify(this.plugin.settings.recentFilesStore)) return
            this.plugin.settings.recentFilesStore = storeObj
            await this.plugin.saveData(this.plugin.settings)
        }
    }

    onunload(): void {
        this.storeSoon.cancel()
        void this.storeRecentFiles()
    }

    /** Reads the list again, after another device has changed it. */
    loadStoredRecentFiles(): void{
        if(this.plugin.settings.storeRecentFile){
            let filesToLoad: recentFile[] = []
            this.app.workspace.onLayoutReady(() => { 
                this.plugin.settings.recentFilesStore.forEach((item) => {
                    let file: TAbstractFile | null = this.app.vault.getAbstractFileByPath(item.filepath)
                    if(file && file instanceof TFile){
                        filesToLoad.push({
                            file: file,
                            timestamp: item.timestamp
                        })
                    }
                })
                recentFiles.set(filesToLoad)
                this.storedFilesLoaded = true
                // Re-persist the loaded list to purge entries whose files no longer exist
                void this.storeRecentFiles()
            })
        }
        else{
            // Nothing to load, so persistence can start right away (e.g. if the setting is enabled later on)
            this.storedFilesLoaded = true
        }
    }

}

