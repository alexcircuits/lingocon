"use client"

import { useEffect } from "react"
import { DEFAULT_SCRIPT_DIRECTION, toScriptDirection } from "@/lib/constants/script-direction"

/**
 * An uploaded script font is one file of one weight. Registered without a weight it counts as
 * "normal", so bold text (headwords, titles) made the browser fake a bold by tracing each glyph's
 * outline. In fonts whose letters are built from overlapping or reversed contours, which hand-made
 * conscript fonts often are, that trace shows as hollow, outlined letters. Claiming the whole
 * weight range makes the browser draw the real glyphs at any weight.
 */
export const SCRIPT_FONT_DESCRIPTORS: FontFaceDescriptors = { weight: "1 1000" }

interface FontLoaderProps {
    fontUrl?: string | null
    fontFamily?: string | null
    fontScale?: number
    /** "ltr" | "rtl" | "vertical-rl" | "vertical-rl-sideways"; any other value is treated as "ltr". */
    scriptDirection?: string | null
}

export function FontLoader({ fontUrl, fontFamily, fontScale = 1.0, scriptDirection }: FontLoaderProps) {
    useEffect(() => {
        if (!fontUrl) return

        const fontName = fontFamily || "CustomLanguageFont"

        // Create new font face
        const font = new FontFace(fontName, `url(${JSON.stringify(fontUrl)})`, SCRIPT_FONT_DESCRIPTORS)

        font.load().then((loadedFont) => {
            // Add font to document
            document.fonts.add(loadedFont)

            // Set CSS variable for usage in components
            document.documentElement.style.setProperty('--language-font', fontName)
            document.documentElement.style.setProperty('--language-font-scale', String(fontScale))
        }).catch((err) => {
            console.error("Failed to load custom font:", err)
        })

        return () => {
            // Cleanup CSS variables to prevent style pollution on navigation
            document.documentElement.style.removeProperty('--language-font')
            document.documentElement.style.removeProperty('--language-font-scale')
        }
    }, [fontUrl, fontFamily, fontScale])

    // The direction only applies to text set in the custom font, so it is tied to fontUrl:
    // forcing Latin fallback text right to left or vertical would garble it.
    useEffect(() => {
        const direction = toScriptDirection(scriptDirection)
        if (!fontUrl || direction === DEFAULT_SCRIPT_DIRECTION) return

        const root = document.documentElement
        root.dataset.scriptDirection = direction

        return () => {
            // Only clear it if no other loader has replaced it in the meantime.
            if (root.dataset.scriptDirection === direction) delete root.dataset.scriptDirection
        }
    }, [fontUrl, scriptDirection])

    return null
}
