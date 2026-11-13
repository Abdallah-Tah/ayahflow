// Interface text follows the system text size (iOS Dynamic Type). The app's sizes are fixed px, which iOS never scales
// inside a web view, so the system's own body size is read from the page and applied as a text-size adjustment: every
// piece of interface text grows or shrinks together, with no size rewritten. Android's web view already applies the
// system font scale itself, so nothing is done there.
/** iOS's body text at the default "Large" setting, in px: the size the interface was designed at. */
export const BODY_PX = 17;
/** Limits. Interface text grows to 1.6×; beyond that the phone layout cannot hold it and iOS's own Zoom and the
 * reader's sizes take over. Places with no room to grow (the tab bar, the tasbih stage, the reader's bar) stop at 1.25×. */
export const MIN_TEXT = .85, MAX_TEXT = 1.6, MAX_TIGHT = 1.25;
/** From this scale on, the fixed Mushaf page is hard to read and the reader points to its ayah-by-ayah layout. */
export const LARGE_TEXT = 1.3;
export interface TextScales { text: number; tight: number }
/** The scales for a system body size in px (17 → 1; 23, the largest standard size → 1.35; 53, the largest accessibility size → 1.6). */
export function textScales(bodyPx: number): TextScales {
    const raw = Number.isFinite(bodyPx) && bodyPx > 0 ? bodyPx / BODY_PX : 1;
    const text = Math.round(Math.min(MAX_TEXT, Math.max(MIN_TEXT, raw)) * 100) / 100;
    return { text, tight: Math.min(text, MAX_TIGHT) };
}
let current: TextScales = { text: 1, tight: 1 }, probe: HTMLElement | null = null;
/** The scale in use now (1 where the system size cannot be read). */
export const textScale = (): number => current.text;
/** Reads the system size now and whenever it changes (the setting can change while the app is open), and applies it. */
export function watchTextSize(): void {
    // Only where the page can see Dynamic Type: iOS's web view. (macOS Safari knows the keyword but reports a fixed 13px.)
    if (probe || typeof CSS === 'undefined' || !CSS.supports('font', '-apple-system-body') || !CSS.supports('-webkit-touch-callout', 'none')) return;
    probe = document.createElement('div'); probe.setAttribute('aria-hidden', 'true'); probe.textContent = 'M';
    // Its own adjustment is pinned to 100%, so what is measured is the system's size and never the scale just applied.
    probe.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;white-space:nowrap;font:-apple-system-body;-webkit-text-size-adjust:100%;text-size-adjust:100%';
    document.body.append(probe);
    const apply = () => {
        const next = textScales(parseFloat(getComputedStyle(probe!).fontSize));
        if (next.text === current.text && next.tight === current.tight) return;
        current = next;
        const root = document.documentElement.style;
        root.setProperty('--ts', `${Math.round(next.text * 100)}%`); root.setProperty('--ts-tight', `${Math.round(next.tight * 100)}%`);
        document.documentElement.classList.toggle('big-text', next.text >= 1.15); // lets one-line headings wrap
    };
    apply();
    if (typeof ResizeObserver === 'function') new ResizeObserver(apply).observe(probe);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) apply(); });
}
