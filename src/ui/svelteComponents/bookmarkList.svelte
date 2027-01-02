<script lang="ts">
    import type { App, Menu } from 'obsidian'
    import { createEventDispatcher } from 'svelte'
    import type { bookmarkFileRow, bookmarkGroupRow, bookmarkRow } from 'src/bookmarkedFiles'
    import type { HomeTabSettings } from 'src/settings'
    import FileDisplayItem from './fileDisplayItem.svelte'

    export let rows: bookmarkRow[]
    export let app: App
    export let pluginSettings: HomeTabSettings
    export let contextualMenu: Menu
    // Row picked with the keyboard, at any depth
    export let selectedRow: bookmarkRow | undefined = undefined
    // Paths of the groups that are open
    export let openGroups: string[] = []
    // True for the files inside an open group
    export let nested = false

    const dispatch = createEventDispatcher<{ rowMenu: bookmarkFileRow, toggleGroup: bookmarkGroupRow }>()

    async function toggle(group: bookmarkGroupRow): Promise<undefined> {
        dispatch('toggleGroup', group)
        return undefined
    }
</script>

<div class="home-tab-bookmarked-files-list"
    class:compact={pluginSettings.compactMode}
    class:grid={pluginSettings.fileListLayout === 'grid'}
    class:nested
>
    {#each rows as row (row.key)}
        {#if row.kind === 'group'}
            <FileDisplayItem {app} {pluginSettings} {contextualMenu}
                displayName={row.title}
                customIcon={openGroups.includes(row.path) ? 'folder-open' : 'folder'}
                group={{ count: row.count, open: openGroups.includes(row.path) }}
                customOpen={() => toggle(row)}
                showMenuButton={false}
                selected={row === selectedRow}
                gridAligned={pluginSettings.fileListLayout === 'grid'}/>
            {#if openGroups.includes(row.path)}
                <svelte:self rows={row.rows} {app} {pluginSettings} {contextualMenu} {selectedRow} {openGroups} nested on:rowMenu on:toggleGroup/>
            {/if}
        {:else}
            <FileDisplayItem file={row.entry.file} customIcon={row.entry.iconId} {app} {pluginSettings} {contextualMenu}
                displayName={row.entry.title}
                selected={row === selectedRow}
                gridAligned={pluginSettings.fileListLayout === 'grid'}
                on:itemMenu={() => dispatch('rowMenu', row)}/>
        {/if}
    {/each}
</div>

<style>
    .home-tab-bookmarked-files-list{
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;

        width: 100%;
    }
    .home-tab-bookmarked-files-list.compact{
        gap: 6px 8px;
    }

    /* Dense, so files after an open group still fill the rest of its row */
    .home-tab-bookmarked-files-list.grid{
        --home-tab-grid-item-width: 125px;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(100%, max(var(--home-tab-grid-item-width), calc((100% - 24px) / 4))), 1fr));
        grid-auto-flow: row dense;
        gap: 6px 8px;
        align-items: stretch;
    }
    .home-tab-bookmarked-files-list.grid.compact{
        --home-tab-grid-item-width: 200px;
    }

    /* An open group: a full row under its name, in the same columns as the list around it */
    .home-tab-bookmarked-files-list.nested{
        grid-column: 1 / -1;
        border-radius: var(--radius-m);
        background-color: color-mix(in srgb, var(--text-normal) 5%, transparent);
    }

    @media(max-width: 600px){
        .home-tab-bookmarked-files-list{
            gap: 6px 8px;
        }
        .home-tab-bookmarked-files-list.grid{
            --home-tab-grid-item-width: 200px;
        }
    }
</style>
