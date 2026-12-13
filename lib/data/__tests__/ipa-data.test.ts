import { describe, it, expect } from "vitest"
import { getBaseIpa, getPhonemeKind, buildConsonantChart, IPA_CONSONANT_MAP, IPA_VOWEL_MAP, CONSONANT_PLACES, CONSONANT_MANNERS } from "@/lib/data/ipa-data"

describe("getBaseIpa", () => {
    it("returns plain letters unchanged", () => {
        expect(getBaseIpa("t")).toBe("t")
        expect(getBaseIpa("a")).toBe("a")
        expect(getBaseIpa("ɑ")).toBe("ɑ")
    })

    it("strips combining-mark diacritics (U+0300–U+036F)", () => {
        expect(getBaseIpa("ɑ̃")).toBe("ɑ") // nasalized
        expect(getBaseIpa("n̥")).toBe("n") // voiceless (ring below)
    })

    it("strips spacing modifier-letter diacritics (U+02B0–U+02FF)", () => {
        expect(getBaseIpa("tʰ")).toBe("t") // aspirated
        expect(getBaseIpa("kʷ")).toBe("k") // labialized
        expect(getBaseIpa("tʲ")).toBe("t") // palatalized
        expect(getBaseIpa("dˤ")).toBe("d") // pharyngealized
        expect(getBaseIpa("pʼ")).toBe("p") // ejective
    })

    it("strips length marks", () => {
        expect(getBaseIpa("aː")).toBe("a") // long
        expect(getBaseIpa("eˑ")).toBe("e") // half-long
    })

    it("strips affricate tie bars", () => {
        expect(getBaseIpa("t͡s")).toBe("ts")
        expect(getBaseIpa("d͡ʒ")).toBe("dʒ")
    })
})

describe("getPhonemeKind", () => {
    it("classifies plain consonants and vowels", () => {
        expect(getPhonemeKind("t")).toBe("consonant")
        expect(getPhonemeKind("a")).toBe("vowel")
    })

    it("classifies modifier-letter diacritic consonants (regression: was 'unrecognized')", () => {
        expect(getPhonemeKind("tʰ")).toBe("consonant")
        expect(getPhonemeKind("kʷ")).toBe("consonant")
        expect(getPhonemeKind("tʲ")).toBe("consonant")
        expect(getPhonemeKind("pʼ")).toBe("consonant")
    })

    it("classifies diacritic vowels", () => {
        expect(getPhonemeKind("ɑ̃")).toBe("vowel") // nasalized (combining mark)
        expect(getPhonemeKind("aː")).toBe("vowel") // long (modifier letter)
    })

    it("classifies affricates written with a tie bar", () => {
        expect(getPhonemeKind("t͡s")).toBe("consonant")
        expect(getPhonemeKind("d͡ʒ")).toBe("consonant")
    })

    it("classifies precomposed and diacriticized map keys directly", () => {
        expect(getPhonemeKind("ç")).toBe("consonant") // precomposed
        expect(getPhonemeKind("e̞")).toBe("vowel") // mid vowel key uses a combining mark
    })

    it("classifies every base symbol the IPA keyboard offers (regression: ɧ, ɚ, clicks, implosives were 'unrecognized')", () => {
        for (const s of ["ɧ", "ɓ", "ɗ", "ʄ", "ɠ", "ʛ", "ʘ", "ǀ", "ǃ", "ǂ", "ǁ", "ǃ˞"]) {
            expect(getPhonemeKind(s), s).toBe("consonant")
        }
        for (const s of ["ɚ", "ɝ"]) {
            expect(getPhonemeKind(s), s).toBe("vowel")
        }
    })

    it("classifies prenasalized stops, nasal release and extra tone letters", () => {
        for (const s of ["ⁿd", "ᵐb", "ᵑɡ", "dⁿ", "tᶣ"]) {
            expect(getPhonemeKind(s), s).toBe("consonant")
        }
        expect(getPhonemeKind("a꜒")).toBe("vowel")
    })

    it("returns null for genuinely non-IPA input", () => {
        expect(getPhonemeKind("€")).toBeNull()
        expect(getPhonemeKind("5")).toBeNull()
    })
})

describe("buildConsonantChart", () => {
    it("keeps a plain phoneme and its diacritic variant in the same cell", () => {
        const { chart } = buildConsonantChart(["t", "tʰ"])
        // both share Alveolar Plosive voiceless — neither should overwrite the other
        expect(chart["Plosive"]["Alveolar"].voiceless).toEqual(["t", "tʰ"])
        expect(chart["Plosive"]["Alveolar"].voiced).toEqual([])
    })

    it("separates voiced and voiceless variants within a cell", () => {
        const { chart } = buildConsonantChart(["t", "d", "dʲ"])
        expect(chart["Plosive"]["Alveolar"].voiceless).toEqual(["t"])
        expect(chart["Plosive"]["Alveolar"].voiced).toEqual(["d", "dʲ"])
    })

    it("sorts each cell with the base letter before longer variants", () => {
        const { chart } = buildConsonantChart(["tʰ", "t", "tʷ"])
        expect(chart["Plosive"]["Alveolar"].voiceless).toEqual(["t", "tʰ", "tʷ"])
    })

    it("deduplicates repeated symbols", () => {
        const { chart } = buildConsonantChart(["k", "k"])
        expect(chart["Plosive"]["Velar"].voiceless).toEqual(["k"])
    })

    it("only lists used places and manners, skipping vowels and unknowns", () => {
        const { places, manners } = buildConsonantChart(["t", "a", "€"])
        expect(manners).toEqual(["Plosive"])
        expect(places).toEqual(["Alveolar"])
    })
})

describe("IPA consonant map", () => {
    const place = (s: string) => IPA_CONSONANT_MAP[s]
    const places: readonly string[] = CONSONANT_PLACES
    const manners: readonly string[] = CONSONANT_MANNERS

    it("only uses places and manners that the chart can show", () => {
        for (const [symbol, info] of Object.entries(IPA_CONSONANT_MAP)) {
            expect(places, symbol).toContain(info.place)
            expect(manners, symbol).toContain(info.manner)
        }
    })

    it("classifies implosives and clicks (offered by the IPA keyboard)", () => {
        for (const s of ["ɓ", "ɗ", "ʄ", "ɠ", "ʛ"]) {
            expect(place(s)).toMatchObject({ manner: "Implosive", voiced: true })
        }
        expect(place("ʘ")).toMatchObject({ place: "Bilabial", manner: "Click" })
        expect(place("ǀ")).toMatchObject({ place: "Dental", manner: "Click" })
        expect(place("ǃ")).toMatchObject({ place: "Postalveolar", manner: "Click" })
        expect(place("ǂ")).toMatchObject({ place: "Palatal", manner: "Click" })
        expect(place("ǁ")).toMatchObject({ place: "Alveolar", manner: "Click" })
        expect(getPhonemeKind("ǃ˞")).toBe("consonant") // retroflex click
    })

    it("places ɼ (withdrawn letter for Czech ř) as an alveolar trill", () => {
        expect(place("ɼ")).toMatchObject({ place: "Alveolar", manner: "Trill", voiced: true })
    })

    it("treats epiglottal ʜ ʢ as fricatives, as on the IPA chart", () => {
        expect(place("ʜ")).toMatchObject({ manner: "Fricative", voiced: false })
        expect(place("ʢ")).toMatchObject({ manner: "Fricative", voiced: true })
    })

    it("keeps alveolo-palatal fricatives and affricates in the same column", () => {
        expect(place("tɕ").place).toBe(place("ɕ").place)
        expect(place("dʑ").place).toBe(place("ʑ").place)
    })

    it("charts each affricate at the place of its release", () => {
        expect(place("pf").place).toBe(place("f").place)
        expect(place("bv").place).toBe(place("v").place)
        expect(place("tʂ").place).toBe(place("ʂ").place)
        expect(place("tθ").place).toBe(place("θ").place)
        expect(place("qχ").place).toBe(place("χ").place)
    })

    it("classifies lateral affricates and old affricate ligatures", () => {
        expect(getPhonemeKind("t͡ɬ")).toBe("consonant")
        expect(place("tɬ")).toMatchObject({ place: "Alveolar", manner: "Lateral affricate" })
        for (const [ligature, digraph] of [["ʦ", "ts"], ["ʣ", "dz"], ["ʧ", "tʃ"], ["ʤ", "dʒ"], ["ʨ", "tɕ"], ["ʥ", "dʑ"]]) {
            expect(place(ligature), ligature).toEqual(place(digraph))
        }
    })

    it("charts implosives in their own row after the pulmonic rows", () => {
        const { manners } = buildConsonantChart(["ɓ", "b", "ǃ"])
        expect(manners).toEqual(["Plosive", "Implosive", "Click"])
    })
})

describe("IPA vowel map", () => {
    it("classifies the rhotacized vowels ɚ and ɝ", () => {
        expect(IPA_VOWEL_MAP["ɚ"]).toEqual({ height: "Mid", backness: "Central", rounded: false })
        expect(IPA_VOWEL_MAP["ɝ"]).toEqual({ height: "Open-mid", backness: "Central", rounded: false })
        expect(getPhonemeKind("ɚ")).toBe("vowel")
    })
})

describe("buildConsonantChart: clicks and implosives", () => {
    it("puts them in their own manner rows, after the pulmonic ones", () => {
        const { chart, manners } = buildConsonantChart(["p", "ɓ", "ʘ", "ǃ", "ǁ"])
        expect(manners).toEqual(["Plosive", "Implosive", "Click"])
        expect(chart["Implosive"]["Bilabial"].voiced).toEqual(["ɓ"])
        expect(chart["Click"]["Alveolar"].voiceless).toEqual(["ǁ"])
        expect(chart["Click"]["Postalveolar"].voiceless).toEqual(["ǃ"])
    })
})
