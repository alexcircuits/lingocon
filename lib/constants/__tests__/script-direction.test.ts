import { describe, expect, it } from "vitest"

import { updateLanguageSchema } from "../../validations/language"
import {
  DEFAULT_SCRIPT_DIRECTION,
  SCRIPT_DIRECTIONS,
  isScriptDirection,
  isVerticalScriptDirection,
  scriptDirectionStyle,
  toScriptDirection,
} from "../script-direction"

describe("script direction", () => {
  it("defaults to left to right, matching the column default", () => {
    expect(DEFAULT_SCRIPT_DIRECTION).toBe("ltr")
    expect(SCRIPT_DIRECTIONS).toEqual(["ltr", "rtl", "vertical-rl", "vertical-rl-sideways"])
  })

  it("narrows unknown stored values to the default", () => {
    expect(toScriptDirection("vertical-rl")).toBe("vertical-rl")
    expect(toScriptDirection("rtl")).toBe("rtl")
    expect(toScriptDirection("vertical-rl-sideways")).toBe("vertical-rl-sideways")
    expect(toScriptDirection("sideways")).toBe("ltr")
    expect(toScriptDirection(null)).toBe("ltr")
    expect(isScriptDirection(undefined)).toBe(false)
  })

  it("gives inline styles for the settings preview", () => {
    expect(scriptDirectionStyle("ltr")).toEqual({})
    expect(scriptDirectionStyle("rtl")).toEqual({ direction: "rtl", unicodeBidi: "bidi-override" })
    expect(scriptDirectionStyle("vertical-rl")).toEqual({ writingMode: "vertical-rl", textOrientation: "upright" })
    expect(scriptDirectionStyle("vertical-rl-sideways")).toEqual({ writingMode: "vertical-rl", textOrientation: "sideways" })
  })

  it("treats both vertical modes as vertical", () => {
    expect(isVerticalScriptDirection("vertical-rl")).toBe(true)
    expect(isVerticalScriptDirection("vertical-rl-sideways")).toBe(true)
    expect(isVerticalScriptDirection("rtl")).toBe(false)
  })

  it("is accepted by the language update schema only with a known value", () => {
    const base = { id: "lang-1" }
    expect(updateLanguageSchema.safeParse({ ...base, scriptDirection: "vertical-rl" }).success).toBe(true)
    expect(updateLanguageSchema.safeParse({ ...base }).success).toBe(true)
    expect(updateLanguageSchema.safeParse({ ...base, scriptDirection: "upside-down" }).success).toBe(false)
  })
})
