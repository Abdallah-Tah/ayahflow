// Where Back goes: to the screen the user came from, not to a fixed parent. Pure, so it can be tested without the app.
/** A place the user was: the screen, and which tab of Prayers was showing (Prayers is one screen with four tabs). */
export interface Step<V extends string = string, T extends string = string> { view: V; tab: T }
/** The five screens of the tab bar. Arriving at one starts afresh: they have no Back button. */
export const ROOT_VIEWS: readonly string[] = ['today', 'adhkar', 'quran', 'prayer', 'progress'];
/** Screens that are passed through, not places to come back to: a session in progress, its result, a recording, the wake check. */
export const PASSING_VIEWS: readonly string[] = ['session', 'result', 'recite', 'wake'];
const LIMIT = 24;
/** The trail after moving forward from `from` to `to`. */
export function trailAfter<V extends string, T extends string>(trail: readonly Step<V, T>[], from: Step<V, T>, to: V): Step<V, T>[] {
    if (ROOT_VIEWS.includes(to)) return [];
    if (from.view === to || PASSING_VIEWS.includes(from.view)) return [...trail];
    return [...trail, from].slice(-LIMIT);
}
/** Where Back leads from `current`: the last place that is not the current screen, or null when there is none
 * (the app was opened straight onto this screen), in which case the caller uses the screen's parent. */
export function backFrom<V extends string, T extends string>(trail: readonly Step<V, T>[], current: V): { to: Step<V, T> | null; trail: Step<V, T>[] } {
    const rest = [...trail];
    let to = rest.pop() ?? null;
    while (to && to.view === current) to = rest.pop() ?? null;
    return { to, trail: rest };
}
/** The trail after the system's own Back (a swipe or Android's button) arrived at `to`. */
export function trailAfterSystemBack<V extends string, T extends string>(trail: readonly Step<V, T>[], to: V): Step<V, T>[] {
    if (ROOT_VIEWS.includes(to)) return [];
    const i = trail.map(s => s.view).lastIndexOf(to);
    return i < 0 ? [...trail] : trail.slice(0, i);
}
