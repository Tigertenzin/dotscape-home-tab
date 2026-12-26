<script lang="ts">
    import { onDestroy, onMount } from 'svelte'
    import { Menu } from 'obsidian'
    import { SCENES, sceneGroup } from '../art/scenes'
    import { DotEngine, type ArtPosition } from '../art/dotEngine'
    import { effectiveParticleEffectScale, type HomeTabSettings } from 'src/settings'

    export let pluginSettings: HomeTabSettings
    export let position: ArtPosition

    let rootEl: HTMLElement
    let canvasEl: HTMLCanvasElement
    let buttonEl: HTMLElement
    let engine: DotEngine | undefined
    let sceneName = ''

    // The settings store fires on every save; plain strings only change when edited.
    let scene = pluginSettings.scene
    let style = pluginSettings.artStyle
    $: scene = pluginSettings.scene
    $: style = pluginSettings.artStyle

    $: engine?.setPosition(position)
    // Rules only matter for the next pick, so editing them leaves this tab alone
    $: rules = { surprises: pluginSettings.surprises, hidden: pluginSettings.hiddenScenes ?? [] }
    const pick = (mode: string): void => engine?.setScene(mode, rules)
    $: if (engine) pick(scene)
    $: engine?.setStyle(style)

    onMount(() => {
        engine = new DotEngine(canvasEl, rootEl.parentElement as HTMLElement, buttonEl, position,
            () => pluginSettings.particleEffect ? effectiveParticleEffectScale(pluginSettings) : 1,
            (name) => { sceneName = name })
    })
    onDestroy(() => engine?.destroy())

    /** Right-click (or long-press) the name to jump straight to a scene. */
    function chooseScene(event: MouseEvent): void {
        event.preventDefault()
        const menu = new Menu()
        let group = ''
        Object.entries(SCENES).forEach(([id, entry]) => {
            if (sceneGroup(id) !== group) {
                group = sceneGroup(id)
                menu.addItem((item) => item.setTitle(group).setIsLabel(true))
            }
            menu.addItem((item) => item.setTitle(entry.name).setChecked(entry.name === sceneName).onClick(() => engine?.show(id)))
        })
        menu.showAtMouseEvent(event)
    }
</script>

<!-- In its own layer above the page, so the title's wide margins never cover it -->
<div class="dotscape-corner" class:behind={position === 'behind'}>
    <button type="button" class="dotscape-next clickable-icon" aria-label="Next scene this season (right-click to choose)" on:contextmenu={chooseScene} bind:this={buttonEl} on:click={() => engine?.nextScene(scene, rules.hidden)}>{sceneName} ↻</button>
</div>
<div class="dotscape-art" class:behind={position === 'behind'} bind:this={rootEl}>
    <canvas bind:this={canvasEl}></canvas>
</div>

<style>
    .dotscape-art{
        position: relative;
        line-height: 0;
    }
    .dotscape-art.behind{
        position: sticky;
        top: 0;
        height: 0;
    }
    .dotscape-corner{
        position: relative;
        z-index: 3;
        height: 0;
    }
    .dotscape-corner.behind{
        position: sticky;
        top: 0;
    }
    canvas{
        display: block;
    }
    .behind canvas{
        opacity: 0.9;
    }
    .dotscape-next{
        position: absolute;
        top: 6px;
        right: 8px;
        height: auto;
        padding: 4px 8px;
        line-height: 1.3;
        font-size: var(--font-ui-smaller);
        color: var(--text-faint);
    }
</style>
