import { render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { FontLoader } from "../font-loader"

describe("FontLoader script direction", () => {
  beforeEach(() => {
    // jsdom has no FontFace; the direction effect does not depend on the font loading.
    vi.stubGlobal("FontFace", class {
      load() {
        return new Promise(() => {})
      }
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    delete document.documentElement.dataset.scriptDirection
  })

  it("marks the page with the language's direction while mounted", () => {
    const { unmount } = render(<FontLoader fontUrl="/fonts/siratu.woff2" scriptDirection="vertical-rl" />)
    expect(document.documentElement.dataset.scriptDirection).toBe("vertical-rl")
    unmount()
    expect(document.documentElement.dataset.scriptDirection).toBeUndefined()
  })

  it("leaves left to right languages unmarked", () => {
    render(<FontLoader fontUrl="/fonts/latin.woff2" scriptDirection="ltr" />)
    expect(document.documentElement.dataset.scriptDirection).toBeUndefined()
  })

  it("ignores the direction when there is no custom font", () => {
    render(<FontLoader fontUrl={null} scriptDirection="rtl" />)
    expect(document.documentElement.dataset.scriptDirection).toBeUndefined()
  })

  it("treats an unknown stored value as left to right", () => {
    render(<FontLoader fontUrl="/fonts/x.woff2" scriptDirection="diagonal" />)
    expect(document.documentElement.dataset.scriptDirection).toBeUndefined()
  })

  it("follows a change of direction", () => {
    const { rerender } = render(<FontLoader fontUrl="/fonts/x.woff2" scriptDirection="rtl" />)
    expect(document.documentElement.dataset.scriptDirection).toBe("rtl")
    rerender(<FontLoader fontUrl="/fonts/x.woff2" scriptDirection="vertical-rl" />)
    expect(document.documentElement.dataset.scriptDirection).toBe("vertical-rl")
  })
})
