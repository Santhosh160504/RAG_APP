import { useEffect, useRef, useState } from 'react'
import { ArrowUp, ArrowUpRight, BookOpen, Check, ChevronDown, Copy, FileText, Lightbulb, List, LoaderCircle, Paperclip, RotateCcw, Sparkles } from 'lucide-react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { Pdf, Reply, Source } from './api'

export type Turn = { question: string, reply?: Reply, error?: string }
export const pending = (turn?: Turn) => !!turn && !turn.reply && !turn.error
export const pageCount = (pdf: Pdf) => pdf.total_pages + (pdf.total_pages === 1 ? ' page' : ' pages')

function Sources({ sources, expanded }: { sources: Source[], expanded: boolean }) {
  const [open, setOpen] = useState(expanded)
  if (!sources?.length) return null
  return <div className="sources">
    <button onClick={() => setOpen(!open)} aria-expanded={open}>
      <BookOpen size={15} /> {sources.length} source {sources.length === 1 ? 'excerpt' : 'excerpts'}
      <ChevronDown size={15} className={open ? 'up' : ''} />
    </button>
    {open && sources.map(({ content, metadata }, index) => {
      const page = metadata?.page_label || (typeof metadata?.page === 'number' ? metadata.page + 1 : null)
      return <blockquote key={index}>
        <strong>{page ? 'Page ' + page : 'Excerpt ' + (index + 1)}</strong>{content}
      </blockquote>
    })}
  </div>
}

function CopyAnswer({ answer }: { answer: string }) {
  const [status, setStatus] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(answer)
      setStatus('Copied')
    } catch {
      setStatus('Select the text to copy it manually.')
    }
    setTimeout(() => setStatus(''), 2200)
  }
  return <button className="copy" onClick={copy} aria-label="Copy answer" title="Copy answer">
    {status === 'Copied' ? <Check size={15} /> : <Copy size={15} />} {status}
  </button>
}

const starters = [
  { icon: List, text: 'Summarize this document' },
  { icon: Lightbulb, text: 'What are the key takeaways?' },
  { icon: BookOpen, text: 'Explain the main concepts' },
]

interface ChatProps {
  pdf: Pdf
  turns: Turn[]
  ask: (question: string) => void
  expanded: boolean
  disabled: boolean
}

export function Chat({ pdf, turns, ask, expanded, disabled }: ChatProps) {
  const log = useRef<HTMLDivElement>(null)
  const last = turns.at(-1)
  useEffect(() => {
    const node = log.current
    if (!node) return
    const answer = node.querySelector<HTMLElement>('article:last-child .response')
    node.scrollTop = answer && !pending(last) ? answer.offsetTop - 90 : node.scrollHeight
  }, [last])
  if (!turns.length) return <div className="ready">
    <div className="pdf-icon"><FileText size={35} /></div>
    <h1>{pdf.filename}</h1>
    <p>{pageCount(pdf)} · {pdf.total_chunks} indexed passages</p>
    <div className="starters">
      {starters.map(({ icon: Icon, text }) => <button key={text} disabled={disabled} onClick={() => ask(text)}>
        <Icon size={19} /> {text} <ArrowUpRight size={16} />
      </button>)}
    </div>
  </div>
  return <div className="log" ref={log} role="log" aria-label="Conversation">
    <div className="thread">
      {turns.map(({ question, reply, error }, i) => <article key={i}>
        <div className="question">{question}</div>
        <div className="response">
          <div className="bot"><Sparkles size={17} /></div>
          <div className="answer">
            {reply ? <>
              <Markdown remarkPlugins={[remarkGfm]} skipHtml components={{
                img: () => null,
                a: props => <a {...props} target="_blank" rel="noopener noreferrer" />,
              }}>{reply.answer}</Markdown>
              <div className="tools">
                <Sources sources={reply.source} expanded={expanded} />
                <CopyAnswer answer={reply.answer} />
              </div>
            </> : error ? <div className="failure">
              {error}
              {i === turns.length - 1 && <button disabled={disabled} onClick={() => ask(question)}><RotateCcw size={14}/> Retry</button>}
            </div> : <div className="thinking"><LoaderCircle className="spin" size={16} /> Searching your PDF…</div>}
          </div>
        </div>
      </article>)}
    </div>
  </div>
}

interface ComposerProps {
  draft: string
  setDraft: (value: string) => void
  hasPdf: boolean
  busy: boolean
  uploading: boolean
  pick: () => void
  send: (value: string) => void
  enterToSend: boolean
}

export function Composer({ draft, setDraft, hasPdf, busy, uploading, pick, send, enterToSend }: ComposerProps) {
  const input = useRef<HTMLTextAreaElement>(null)
  const enabled = !busy && hasPdf && !!draft.trim()
  useEffect(() => {
    const node = input.current!
    node.style.height = 'auto'
    node.style.height = node.scrollHeight + 'px'
  }, [draft])
  return <footer>
    <form className="composer" onSubmit={event => {
      event.preventDefault()
      if (enabled) send(draft)
    }}>
      <button type="button" className="icon" disabled={uploading} onClick={pick} aria-label="Attach a PDF" title="Upload another PDF"><Paperclip size={20} /></button>
      <textarea rows={1} ref={input} aria-label="Question" disabled={!hasPdf}
        placeholder={hasPdf ? 'Ask a question about this PDF…' : 'Upload a PDF to start chatting…'}
        value={draft} onChange={event => setDraft(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing && !event.shiftKey && (enterToSend || event.ctrlKey || event.metaKey)) {
            event.preventDefault()
            event.currentTarget.form?.requestSubmit()
          }
        }} />
      <button className="send" disabled={!enabled} aria-label="Send question" title="Send question">
        {busy ? <LoaderCircle size={19} className="spin" /> : <ArrowUp size={21} strokeWidth={2.3} />}
      </button>
    </form>
    <small>AI can make mistakes. Verify important information with your PDF.</small>
  </footer>
}
