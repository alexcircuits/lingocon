import Link from "next/link"
import ReactMarkdown from "react-markdown"
import type { Components } from "react-markdown"

const linkClass = "text-primary underline underline-offset-4"

const components: Components = {
  a({ href, children }) {
    if (href?.startsWith("/")) {
      return <Link href={href} className={linkClass}>{children}</Link>
    }
    if (href?.startsWith("mailto:")) {
      return <a href={href} className={linkClass}>{children}</a>
    }
    return <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>{children}</a>
  },
  p({ children }) {
    return <p className="text-muted-foreground leading-relaxed">{children}</p>
  },
  ul({ children }) {
    return <ul className="list-disc space-y-2 pl-6 leading-relaxed text-muted-foreground">{children}</ul>
  },
  strong({ children }) {
    return <strong className="font-semibold text-foreground">{children}</strong>
  },
}

/**
 * The legal documents' Markdown: paragraphs, lists, bold and links. A server component, so the
 * parser never ships to the browser; raw HTML stays disabled.
 */
export function LegalMarkdown({ content }: { content: string }) {
  return (
    <div className="space-y-4">
      <ReactMarkdown components={components}>{content}</ReactMarkdown>
    </div>
  )
}
