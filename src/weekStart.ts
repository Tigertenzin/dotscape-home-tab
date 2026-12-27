/** Which day weeks start on, so "this week" is the same note here as elsewhere in the vault. */
import { moment, type App } from 'obsidian'

export type WeekStart = 'auto' | 'locale' | 'monday' | 'saturday' | 'sunday'

/** The few parts of a moment date used here; the moment types are not part of this project. */
export interface MomentDate {
	format: (format: string) => string
	clone: () => MomentDate
	add: (amount: number, unit: string) => MomentDate
	weekday: (day: number) => MomentDate
	localeData: () => object
}

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

/** The first day of the week (0 = Sunday), or undefined to leave it to Obsidian's language. */
function firstDay(app: App, setting: WeekStart | undefined): number | undefined {
	let name: string | undefined = setting ?? 'auto'
	if (name === 'auto') {
		const calendar = app.plugins.getPlugin('calendar') as unknown as { options?: { weekStart?: string } } | null
		name = calendar?.options?.weekStart
	}
	const day = DAYS.indexOf(name ?? '')
	return day < 0 ? undefined : day
}

/**
 * The current time, with its week tokens (gggg, ww, e...) following the chosen first day.
 * Weeks from Monday are numbered as in ISO 8601: week 1 is the one with 4 January in it.
 * Otherwise week 1 is the one with 1 January.
 *
 * Only this date gets the different week. Changing moment's locale instead, as the Calendar
 * plugin does while its panel is open, would change every other plugin's dates too.
 */
export function currentMoment(app: App, setting: WeekStart | undefined): MomentDate {
	const now = (moment as unknown as () => MomentDate)()
	const dow = firstDay(app, setting)
	if (dow === undefined) return now
	const locale = Object.create(now.localeData()) as { _week: { dow: number, doy: number } }
	locale._week = { dow, doy: dow === 1 ? 4 : dow + 6 }
	;(now as unknown as { _locale: object })._locale = locale
	return now
}

/** The date of a named day in the same week as `date`, or undefined if it isn't a day's name. */
export function dayOfWeek(date: MomentDate, name: string): MomentDate | undefined {
	const day = DAYS.indexOf(name.toLowerCase())
	if (day < 0) return undefined
	const { dow } = (date.localeData() as { _week: { dow: number } })._week
	return date.clone().weekday((day - dow + 7) % 7)
}
