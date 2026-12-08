/**
 * Writing direction for a language's custom script font.
 *
 * - "ltr": left to right (the default, and the only behaviour before this setting existed)
 * - "rtl": right to left. Scripts mapped onto Latin code points (most conscripts) carry no
 *   bidi direction of their own, so text is forced right to left with bidi-override.
 * - "vertical-rl": vertical columns, top to bottom, columns stacking right to left, with the
 *   font's glyphs set upright (traditional CJK, or a font drawn for vertical setting).
 * - "vertical-rl-sideways": the same columns, for a font whose glyphs are drawn turned 90°
 *   counter-clockwise and laid out as ordinary horizontal text (Mongolian-style sideways
 *   fonts). The browser turns the run back upright. Use this for joining scripts mapped onto
 *   Latin code points: WebKit/Safari does not shape upright Latin-mapped text as a whole run,
 *   so joins and contextual forms break with "vertical-rl" there.
 *
 * FontLoader writes the value to <html data-script-direction>, and app/globals.css applies it
 * to every .font-custom-script / .font-custom-script-mono element.
 */
export const SCRIPT_DIRECTIONS = ["ltr", "rtl", "vertical-rl", "vertical-rl-sideways"] as const

export type ScriptDirection = (typeof SCRIPT_DIRECTIONS)[number]

export const DEFAULT_SCRIPT_DIRECTION: ScriptDirection = "ltr"

export function isScriptDirection(value: unknown): value is ScriptDirection {
    return typeof value === "string" && (SCRIPT_DIRECTIONS as readonly string[]).includes(value)
}

/** True for both vertical modes. */
export function isVerticalScriptDirection(direction: ScriptDirection): boolean {
    return direction === "vertical-rl" || direction === "vertical-rl-sideways"
}

/** Narrow an unknown stored value to a ScriptDirection, falling back to the default. */
export function toScriptDirection(value: unknown): ScriptDirection {
    return isScriptDirection(value) ? value : DEFAULT_SCRIPT_DIRECTION
}

/**
 * Inline styles for one element, for places that render the custom font outside the
 * html[data-script-direction] scope (e.g. the settings preview, which previews an unsaved value).
 */
export function scriptDirectionStyle(direction: ScriptDirection): Record<string, string> {
    if (direction === "rtl") return { direction: "rtl", unicodeBidi: "bidi-override" }
    if (direction === "vertical-rl") return { writingMode: "vertical-rl", textOrientation: "upright" }
    if (direction === "vertical-rl-sideways") return { writingMode: "vertical-rl", textOrientation: "sideways" }
    return {}
}
