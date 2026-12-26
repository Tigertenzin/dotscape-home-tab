/** Every scene, when it belongs, and how one is chosen for a new tab. */
import { petals, fireflies, leaves, night, rain, snow, waves } from './scenes/classic'
import { aurora, cabin, frozenLake, snowstorm, snowyCity } from './scenes/winter'
import { lanterns, pond, tulips } from './scenes/spring'
import { desert, fireworks, lighthouse, reef, sunflowers, thunder } from './scenes/summer'
import { campfire, pumpkins, skyline, valley, wheat } from './scenes/autumn'
import { bridge, isles, ride, rooftop, ruins, train } from './scenes/adventure'
import type { Scene } from './scenes/shared'

export type Season = 'winter' | 'spring' | 'summer' | 'autumn'
export type DayPart = 'morning' | 'day' | 'evening' | 'night'
/** How often dramatic scenes turn up. */
export type Surprises = 'never' | 'rare' | 'sometimes' | 'often'

interface Entry extends Scene {
    /** Seasons it suits; the first is where settings list it. */
    seasons: Season[]
    times: DayPart[]
    /** Dramatic scenes stay out of the normal rotation. */
    surprise?: boolean
    /** Settings heading, when it isn't the season. */
    group?: string
}

const ALL: Season[] = ['winter', 'spring', 'summer', 'autumn']
const add = (scene: Scene, seasons: Season[], times: DayPart[], surprise = false): Entry => ({ ...scene, seasons, times, surprise })
const game = (scene: Scene, seasons: Season[], times: DayPart[]): Entry => ({ ...add(scene, seasons, times), group: 'Game-inspired' })

export const SCENES: Record<string, Entry> = {
    frozenLake: add(frozenLake, ['winter'], ['morning']),
    snow: add(snow, ['winter'], ['morning', 'day']),
    snowyCity: add(snowyCity, ['winter'], ['evening', 'night']),
    cabin: add(cabin, ['winter'], ['evening', 'night']),
    aurora: add(aurora, ['winter'], ['night']),
    snowstorm: add(snowstorm, ['winter'], ['morning', 'day', 'evening', 'night'], true),

    tulips: add(tulips, ['spring'], ['morning', 'day']),
    petals: add(petals, ['spring'], ['day', 'evening']),
    rain: add(rain, ['spring', 'autumn'], ['morning', 'day', 'evening']),
    pond: add(pond, ['spring', 'summer'], ['evening']),
    lanterns: add(lanterns, ['spring'], ['night']),

    lighthouse: add(lighthouse, ['summer'], ['morning']),
    sunflowers: add(sunflowers, ['summer'], ['morning', 'day']),
    reef: add(reef, ['summer'], ['day']),
    waves: add(waves, ['summer'], ['evening']),
    desert: add(desert, ['summer'], ['evening']),
    fireflies: add(fireflies, ['summer'], ['night']),
    thunder: add(thunder, ['summer', 'spring'], ['day', 'evening', 'night'], true),
    fireworks: add(fireworks, ['summer'], ['night'], true),

    valley: add(valley, ['autumn'], ['morning']),
    leaves: add(leaves, ['autumn'], ['morning', 'day']),
    wheat: add(wheat, ['autumn'], ['day']),
    pumpkins: add(pumpkins, ['autumn'], ['evening', 'night']),
    campfire: add(campfire, ['autumn', 'summer'], ['night']),

    stars: add(night, ALL, ['night']),
    skyline: add(skyline, ALL, ['night']),

    ride: game(ride, ['spring', 'summer'], ['morning', 'day']),
    bridge: game(bridge, ALL, ['evening']),
    train: game(train, ALL, ['night']),
    rooftop: game(rooftop, ['spring', 'autumn'], ['evening']),
    ruins: game(ruins, ['spring', 'summer'], ['morning']),
    isles: game(isles, ALL, ['day']),
}

export const SEASON_NAMES: Record<Season, string> = { winter: 'Winter', spring: 'Spring', summer: 'Summer', autumn: 'Autumn' }

/** The heading a scene is listed under. */
export const sceneGroup = (id: string): string => SCENES[id].group ?? (SCENES[id].seasons.length === ALL.length ? 'Any season' : SEASON_NAMES[SCENES[id].seasons[0]])

export function seasonOf(now: Date): Season {
    const month = now.getMonth()
    return month < 2 || month === 11 ? 'winter' : month < 5 ? 'spring' : month < 8 ? 'summer' : 'autumn'
}

/** Morning, evening and night start at different hours as days get longer. */
export function dayPartOf(now: Date): DayPart {
    const [dawn, day, dusk, dark] = { winter: [6, 10, 16, 19], spring: [6, 10, 17, 20], summer: [5, 10, 18, 21], autumn: [6, 10, 17, 20] }[seasonOf(now)]
    const hour = now.getHours()
    return hour < dawn || hour >= dark ? 'night' : hour < day ? 'morning' : hour < dusk ? 'day' : 'evening'
}

/** Nights when people set off fireworks: 31 December, 1 January and 4 July. */
const isFireworkNight = (now: Date): boolean => {
    const date = `${now.getMonth() + 1}/${now.getDate()}`
    return ['12/31', '1/1', '7/4'].includes(date) && ['evening', 'night'].includes(dayPartOf(now))
}

const CHANCE: Record<Surprises, number> = { never: 0, rare: 0.07, sometimes: 0.22, often: 0.45 }

export interface PickRules { surprises: Surprises; hidden: string[] }

/**
 * Chooses a scene. `mode` is a scene key, or 'auto' (season and time), 'season',
 * 'time' or 'random'. The previous scene is skipped when there is another option.
 */
export function pickScene(mode: string, rules: PickRules, last = '', now = new Date(), random = Math.random): string {
    if (SCENES[mode]) return mode
    const season = seasonOf(now), part = dayPartOf(now)
    const shown = Object.keys(SCENES).filter((id) => !rules.hidden.includes(id))
    const fits = (id: string): boolean => (mode === 'random' || mode === 'time' || SCENES[id].seasons.includes(season))
        && (mode === 'random' || mode === 'season' || SCENES[id].times.includes(part))
    const choose = (ids: string[]): string => {
        const fresh = ids.length > 1 ? ids.filter((id) => id !== last) : ids
        return fresh[Math.floor(random() * fresh.length)]
    }
    if (rules.surprises !== 'never') {
        if (isFireworkNight(now) && mode !== 'random' && shown.includes('fireworks') && random() < 0.5) return 'fireworks'
        const special = shown.filter((id) => SCENES[id].surprise && fits(id))
        if (special.length && random() < CHANCE[rules.surprises]) return choose(special)
    }
    const usual = shown.filter((id) => !SCENES[id].surprise)
    // If everything that fits is switched off, loosen the match instead of showing nothing
    const near = [usual.filter(fits), usual.filter((id) => SCENES[id].seasons.includes(season)), usual, shown, ['stars']]
    return choose(near.find((ids) => ids.length > 0) as string[])
}
