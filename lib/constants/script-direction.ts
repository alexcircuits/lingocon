/**
 * Writing direction for a language's custom script font.
 *
 * - "ltr": left to right (the default, and the only behaviour before this setting existed)
 * - "rtl": right to left. Scripts mapped onto Latin code points (most conscripts) carry no
 *   bidi direction of their own, so text is forced right to left with bidi-override.
 * - "vertical-rl": vertical columns, top to bottom, columns stacking right to left
 *   (Mongolian/Manchu, or traditional CJK with upright glyphs).
 *
 * FontLoader writes the value to <html data-script-direction>, and app/globals.css applies it
 * to every .font-custom-script / .font-custom-script-mono element.
 */
export const SCRIPT_DIRECTIONS = ["ltr", "rtl", "vertical-rl"] as const

export type ScriptDirection = (typeof SCRIPT_DIRECTIONS)[number]

export const DEFAULT_SCRIPT_DIRECTION: ScriptDirection = "ltr"

export function isScriptDirection(value: unknown): value is ScriptDirection {
    return typeof value === "string" && (SCRIPT_DIRECTIONS as readonly string[]).includes(value)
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
    return {}
}
