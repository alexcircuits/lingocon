import { describe, it, expect } from "vitest"
import { SWADESH_LIST, SWADESH_CATEGORIES, matchSwadeshList } from "@/lib/data/swadesh-list"

describe("SWADESH_LIST", () => {
    it("holds the 207 concepts with unique ids and words", () => {
        expect(SWADESH_LIST).toHaveLength(207)
        expect(new Set(SWADESH_LIST.map((c) => c.id)).size).toBe(207)
        expect(new Set(SWADESH_LIST.map((c) => c.english)).size).toBe(207)
    })

    it("numbers the concepts 1…207 in list order", () => {
        expect(SWADESH_LIST.map((c) => c.id)).toEqual(Array.from({ length: 207 }, (_, i) => i + 1))
    })

    it("only uses known categories", () => {
        const categories: readonly string[] = SWADESH_CATEGORIES
        for (const c of SWADESH_LIST) expect(categories, c.english).toContain(c.category)
    })

    it("includes the standard concepts that were missing", () => {
        const words = SWADESH_LIST.map((c) => c.english)
        for (const w of ["some", "stick", "fruit", "meat", "fat", "wing", "guts"]) expect(words).toContain(w)
        for (const w of ["arm", "path", "mud", "cry", "cook"]) expect(words).not.toContain(w)
    })

    it("counts a gloss once, even for a word like 'fly' (noun and verb)", () => {
        expect(matchSwadeshList(["to fly"]).matched.size).toBe(1)
        expect(matchSwadeshList(["right"]).matched.size).toBe(1)
    })
})
