import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { NextIntlClientProvider } from "next-intl"
import { usePathname } from "next/navigation"
import { beforeEach, describe, expect, it, vi } from "vitest"
import en from "@/messages/en.json"

const actions = vi.hoisted(() => ({ acceptLegalTerms: vi.fn(), setWordGeneratorAllowed: vi.fn() }))
vi.mock("@/app/actions/legal", () => actions)
const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }))
vi.mock("sonner", () => ({ toast }))

import { TermsPrompt } from "../terms-prompt"
import { Tour } from "@/components/onboarding/tour"
import { WordGeneratorSwitch } from "../word-generator-switch"

function renderIntl(ui: React.ReactNode) {
  return render(<NextIntlClientProvider locale="en" messages={en}>{ui}</NextIntlClientProvider>)
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(usePathname).mockReturnValue("/dashboard")
})

describe("TermsPrompt", () => {
  it("summarises the terms with one Accept button and links to the documents", () => {
    renderIntl(<TermsPrompt />)
    const dialog = screen.getByRole("alertdialog", { name: en.legal.prompt.title })
    expect(dialog).toHaveTextContent(en.legal.prompt.pointOwnership)
    expect(screen.getAllByRole("button")).toHaveLength(1)
    expect(screen.getByRole("button", { name: "Accept" })).toBeInTheDocument()
    // The word generator line is plain text: the switch lives on the Terms page the prompt links to.
    expect(dialog).toHaveTextContent(en.legal.prompt.pointGenerator)
    expect(screen.getAllByRole("link")).toHaveLength(2)
    expect(screen.getByRole("link", { name: "Terms of Use" })).toHaveAttribute("href", "/terms")
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy")
  })

  it("closes once the acceptance is saved", async () => {
    actions.acceptLegalTerms.mockResolvedValue({ success: true })
    renderIntl(<TermsPrompt />)
    fireEvent.click(screen.getByRole("button", { name: "Accept" }))
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument())
    expect(actions.acceptLegalTerms).toHaveBeenCalledTimes(1)
  })

  it("stays open and says so when saving fails", async () => {
    actions.acceptLegalTerms.mockResolvedValue({ error: "Failed to save" })
    renderIntl(<TermsPrompt />)
    fireEvent.click(screen.getByRole("button", { name: "Accept" }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.legal.prompt.error))
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
  })

  it("does not cover the legal pages, so they can be read", () => {
    for (const path of ["/terms", "/privacy", "/cookies"]) {
      vi.mocked(usePathname).mockReturnValue(path)
      const { unmount } = renderIntl(<TermsPrompt />)
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
      unmount()
    }
  })

  it("is not dismissed by Escape", () => {
    renderIntl(<TermsPrompt />)
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" })
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
  })
})

describe("TermsPrompt and the onboarding tour", () => {
  it("holds the tour back until the terms are accepted, so two dialogs never stack", async () => {
    localStorage.removeItem("terms-test-tour")
    actions.acceptLegalTerms.mockResolvedValue({ success: true })
    renderIntl(
      <>
        <Tour storageKey="terms-test-tour" steps={[{ id: "hello", title: "Hello tour", description: "First step" }]} />
        <TermsPrompt />
      </>
    )
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
    expect(screen.queryByText("First step")).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Accept" }))
    await waitFor(() => expect(screen.getByText("First step")).toBeInTheDocument())
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
  })
})

describe("WordGeneratorSwitch", () => {
  it("saves the new choice", async () => {
    actions.setWordGeneratorAllowed.mockResolvedValue({ success: true })
    renderIntl(<WordGeneratorSwitch initialAllowed />)
    const toggle = screen.getByRole("switch", { name: en.legal.wordGenerator.label })
    expect(toggle).toBeChecked()
    fireEvent.click(toggle)
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(en.legal.wordGenerator.savedOff))
    expect(actions.setWordGeneratorAllowed).toHaveBeenCalledWith(false)
    expect(toggle).not.toBeChecked()
  })

  it("puts the switch back when saving fails", async () => {
    actions.setWordGeneratorAllowed.mockResolvedValue({ error: "Failed to save" })
    renderIntl(<WordGeneratorSwitch initialAllowed={false} />)
    const toggle = screen.getByRole("switch")
    fireEvent.click(toggle)
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.legal.wordGenerator.error))
    expect(toggle).not.toBeChecked()
  })
})
