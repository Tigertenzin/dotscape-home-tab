/** Fits the page to its pane, so lists leave the scenery at the bottom in view. */

/** Tighter arrangements, tried in this order until the scenery has its room. */
const LEVELS = ['dotscape-snug', 'dotscape-snugger']

/** Clear height the scenery wants below the lists. */
const wanted = (paneHeight: number): number => Math.max(130, Math.min(240, paneHeight * 0.24))

export function settleLayout(pane: HTMLElement, page: HTMLElement, active: boolean): void {
    if (!pane.clientHeight) return
    // Filtering or searching changes the page for a moment; leave the arrangement alone
    if (page.querySelector('.expanded, .home-tab-suggestion-container')) return
    LEVELS.forEach((level) => pane.removeClass(level))
    if (!active) return
    const limit = pane.clientHeight - wanted(pane.clientHeight)
    const bottom = (): number => {
        const last = page.lastElementChild?.getBoundingClientRect()
        return last ? last.bottom - pane.getBoundingClientRect().top + pane.scrollTop : 0
    }
    for (const level of LEVELS) {
        if (bottom() <= limit) return
        pane.addClass(level)
    }
}
