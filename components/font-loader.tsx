"use client"

import { useEffect } from "react"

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
}

export function FontLoader({ fontUrl, fontFamily, fontScale = 1.0 }: FontLoaderProps) {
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

    return null
}
