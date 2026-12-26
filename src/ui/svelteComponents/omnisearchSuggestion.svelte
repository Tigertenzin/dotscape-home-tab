<script lang="ts">
	import { File, FolderOpen } from "lucide-svelte";
	import type { ResultNoteApi } from "src/suggester/omnisearchSuggester";
	import type { TextInputSuggester } from "src/suggester/suggester";
	import { getExtensionFromFilename } from "src/utils/getFileTypeUtils";
	import Suggestion from "./suggestion.svelte";

    export let index: number
    export let textInputSuggester: TextInputSuggester<ResultNoteApi>
    export let selectedItemIndex: number

    export let suggestion: ResultNoteApi

    export let nameToDisplay: string
    export let filePath: string | undefined = undefined
    export let excerpt: string | undefined = undefined

    // Reactive: rows are reused while typing, so these must follow the suggestion
    $: fileExtension = getExtensionFromFilename(suggestion.path)
    $: folderPath = filePath ? filePath.split('/').slice(0, -1).join('/') : ''
</script>

<Suggestion {index} {textInputSuggester} {selectedItemIndex}
    suggestionItemClass={'suggestion-item omnisearch-result'}
    suggestionContentClass={''}
    suggestionTitleClass={'omnisearch-result__title-container'}>
    <svelte:fragment slot="suggestion-title">
        <span class="omnisearch-result__title">
            <span>
                <File size={15}/>
            </span>
            <span>{nameToDisplay}</span>
            <span class="omnisearch-result__extension">{`.${fileExtension}`}</span>
            {#if suggestion.matches.length > 0}
                <span class="omnisearch-result__counter">{`${suggestion.matches.length} match${suggestion.matches.length > 1 ? 'es' : ''}`}</span>
            {/if}
        </span>
    </svelte:fragment>
    <svelte:fragment slot="suggestion-extra-content">
        <!-- File path -->
        {#if folderPath.length > 0}
            <div class="omnisearch-result__folder-path">
                <FolderOpen size={15}/>
                <span>{folderPath}</span>
            </div>
        {/if}
        <!-- File content -->
        {#if excerpt}
            <div class="omnisearch-result__body">
                {@html excerpt}
            </div>
        {/if}
    </svelte:fragment>
</Suggestion>