import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, CircleAlert, CloudUpload, FileText, LoaderCircle, Menu, MessageSquareText, Moon, PanelLeftOpen, RotateCw, Sun, X } from 'lucide-react'
import { api, ApiError, type Pdf } from './api'
import { Chat, Composer, pending, type Turn } from './Chat'
import { Library, Modal, type DialogName } from './Library'

const mobile = window.matchMedia('(max-width: 760px)')
const sampleName = 'A Guide to the Solar System.pdf'
const errorText = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong. Please try again.'

function usePreference(key: string, fallback: boolean) {
  const [value, setValue] = useState(() => {
    try { return (localStorage.getItem(key) ?? String(fallback)) === 'true' }
    catch { return fallback }
  })
  useEffect(() => {
    try { localStorage.setItem(key, String(value)) } catch { /* Storage can be disabled */ }
  }, [key, value])
  return [value, setValue] as const
}

export default function App() {
  const [light, setLight] = usePreference('folio.light', false)
  const [expanded, setExpanded] = usePreference('folio.sources', false)
  const [enterToSend, setEnter] = usePreference('folio.enter', true)
  const [small, setSmall] = useState(mobile.matches)
  const [sidebar, setSidebar] = useState(!mobile.matches)
  const [dialog, setDialog] = useState<DialogName>()
  const [docs, setDocs] = useState<Pdf[]>([])
  const [id, setId] = useState('')
  const [history, setHistory] = useState<Record<string, Turn[]>>({})
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [connected, setConnected] = useState<boolean>()
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState('')
  const [target, setTarget] = useState<Pdf>()
  const [deleting, setDeleting] = useState(false)
  const [dragging, setDragging] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const revision = useRef(0)
  const pdf = docs.find(doc => doc.document_id === id)
  const turns = history[id] ?? []
  const busy = !!uploading || deleting

  const refresh = useCallback(async () => {
    const version = ++revision.current
    setLoading(true)
    try {
      const list = (await api.list()).reverse()
      if (version !== revision.current) return
      setDocs(list)
      setId(prev => list.some(item => item.document_id === prev) ? prev : list[0]?.document_id ?? '')
      setConnected(true)
      setFailed(false)
    } catch {
      if (version !== revision.current) return
      setFailed(true)
      setConnected(false)
    } finally {
      if (version === revision.current) setLoading(false)
    }
  }, [])

  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => {
    let active = true
    const check = async () => {
      try {
        await api.health()
        if (!active) return
        if (connected === false || failed) void refresh()
        else setConnected(true)
      } catch { if (active) setConnected(false) }
    }
    const timer = window.setInterval(check, connected ? 30000 : 10000)
    window.addEventListener('online', check)
    return () => {
      active = false
      window.clearInterval(timer)
      window.removeEventListener('online', check)
    }
  }, [connected, failed, refresh])

  const pick = () => picker.current?.click()
  useEffect(() => {
    const resize = () => { setSmall(mobile.matches); setSidebar(!mobile.matches) }
    const keydown = (event: KeyboardEvent) => {
      if (dialog) return
      if (event.key === 'Escape') {
        setError('')
        if (small) setSidebar(false)
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'o' && !busy) {
        event.preventDefault()
        pick()
      }
    }
    mobile.addEventListener('change', resize)
    window.addEventListener('keydown', keydown)
    return () => {
      mobile.removeEventListener('change', resize)
      window.removeEventListener('keydown', keydown)
    }
  }, [busy, dialog, small])

  function select(next: string) {
    setId(next)
    setError('')
    if (small) setSidebar(false)
  }

  async function upload(file?: File, sample = false) {
    if (busy || (!sample && !file)) return
    if (small) setSidebar(false)
    setError('')
    if (file && (!/\.pdf$/i.test(file.name) || !file.size)) {
      setError('Choose a non-empty PDF file.')
      return
    }
    try {
      setUploading(file?.name ?? sampleName)
      if (!file) {
        const res = await fetch('/sample.pdf')
        if (!res.ok) throw new Error('Could not load the sample PDF.')
        file = new File([await res.blob()], sampleName, { type: 'application/pdf' })
      }
      const doc = await api.upload(file)
      setDocs(prev => [doc, ...prev.filter(d => d.document_id !== doc.document_id)])
      select(doc.document_id)
      setConnected(true)
      void refresh()
    } catch (err) {
      setError(errorText(err))
    } finally { setUploading('') }
  }

  async function remove(doc: Pdf) {
    setDeleting(true)
    setError('')
    try {
      await api.remove(doc.document_id)
      ++revision.current
      setLoading(false)
      const rest = docs.filter(item => item.document_id !== doc.document_id)
      setDocs(rest)
      if (doc.document_id === id) select(rest[0]?.document_id ?? '')
      setHistory(prev => ({ ...prev, [doc.document_id]: [] }))
      setDrafts(prev => ({ ...prev, [doc.document_id]: '' }))
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) void refresh()
      setError(errorText(err))
      if (small) setSidebar(false)
    } finally { setDeleting(false); setDialog(undefined) }
  }

  async function ask(text: string) {
    const question = text.trim()
    if (!pdf || !question || busy || pending(turns.at(-1))) return
    const last = turns.at(-1)
    const prior = last?.error && last.question === question ? turns.slice(0, -1) : turns
    const update = (turn: Turn) => setHistory(prev => ({ ...prev, [id]: [...prior, turn] }))
    update({ question })
    if (drafts[id]?.trim() === question) setDrafts(prev => ({ ...prev, [id]: '' }))
    try {
      const reply = await api.ask(id, question)
      update({ question, reply })
      setConnected(true)
    } catch (err) {
      update({ question, error: errorText(err) })
      if (err instanceof ApiError && err.status === 404) {
        setError('That PDF is no longer available. The library has been refreshed.')
        void refresh()
      }
    }
  }

  return <div className={'app' + (light ? ' light' : '')}
    onDragOver={event => {
      if (!event.dataTransfer.types.includes('Files')) return
      event.preventDefault()
      if (!busy && !dialog) setDragging(true)
    }}
    onDragLeave={event => {
      if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
        setDragging(false)
      }
    }}
    onDrop={event => {
      event.preventDefault()
      setDragging(false)
      if (busy || dialog) return
      if (event.dataTransfer.files.length !== 1) {
        setError('Drop one PDF at a time.')
        if (small) setSidebar(false)
      } else void upload(event.dataTransfer.files[0])
    }}>
    <input type="file" accept=".pdf,application/pdf" ref={picker} hidden onChange={event => {
      void upload(event.target.files?.[0])
      event.target.value = ''
    }} />
    {small && sidebar && <button className="backdrop" aria-label="Close sidebar" onClick={() => setSidebar(false)} />}
    {sidebar && <Library {...{ docs, id, select, pick, busy, loading, failed }}
      retry={refresh} dialog={setDialog} close={() => setSidebar(false)}
      remove={doc => { setTarget(doc); setDialog('delete') }} />}
    <main inert={small && sidebar}>
      <header>
        {!sidebar && <button className="icon" onClick={() => setSidebar(true)} aria-label="Open sidebar">
          {small ? <Menu size={21} /> : <PanelLeftOpen size={19} />}
        </button>}
        <MessageSquareText className="chat-icon" size={19} />
        <h2 title={pdf?.filename}>{pdf ? pdf.filename : 'Document chat'}</h2>
        <button className={'status ' + (connected ? 'online' : connected === false ? 'offline' : '')}
          onClick={refresh} disabled={loading || busy} title="Refresh connection and documents" aria-label="Refresh connection and documents">
          <i />{connected === undefined ? 'Connecting' : connected ? 'Connected' : 'Offline'}
          {connected === false && <RotateCw size={14} className={loading ? 'spin' : ''} />}
        </button>
        <div className="divider" />
        <button className="icon theme" onClick={() => setLight(!light)} title={light ? 'Switch to dark mode' : 'Switch to light mode'}
          aria-label={light ? 'Switch to dark mode' : 'Switch to light mode'}>{light ? <Moon size={19} /> : <Sun size={20} />}</button>
      </header>
      {error && <div role="alert" className="alert"><CircleAlert size={17}/>{error}<button className="icon" aria-label="Dismiss" onClick={() => setError('')}><X size={16}/></button></div>}
      <div className="stage">
        {uploading ? <div className="processing" role="status">
          <LoaderCircle className="spin" size={34} /><h2>Indexing your PDF…</h2><p>{uploading}</p>
        </div> : pdf ? <Chat key={id} {...{ pdf, turns, ask, expanded }} disabled={busy} />
          : <div className="welcome">
            <img className="art" src="/document.svg" alt="" />
            <h1>Chat with your <span>PDFs</span></h1>
            <p>Ask questions and get answers with sources from your documents.</p>
            <button className="dropzone" onClick={pick}>
              <CloudUpload size={34} strokeWidth={1.65} />
              <b>Drag &amp; drop your PDF here</b>
              <span>or <strong>browse files</strong> to upload</span>
            </button>
            <button className="sample" onClick={() => upload(undefined, true)} title="Upload a two-page sample about the solar system">
              <FileText size={16} /> Try a sample PDF <ArrowUpRight size={15} />
            </button>
          </div>}
      </div>
      <Composer draft={drafts[id] || ''} setDraft={value => setDrafts(prev => ({ ...prev, [id]: value }))}
        hasPdf={!!pdf && !uploading} busy={busy || pending(turns.at(-1))} uploading={busy} pick={pick} send={ask} enterToSend={enterToSend} />
    </main>
    {dragging && <div className="drag"><CloudUpload size={40} /> Drop your PDF to upload</div>}
    {dialog && <Modal title={{ help: 'Help & shortcuts', settings: 'Settings', delete: 'Delete PDF?' }[dialog]} close={() => setDialog(undefined)} busy={deleting}>
      {dialog === 'delete' && target && <>
        <p>Delete <strong>{target.filename}</strong> and its indexed passages from the server? This also removes its conversation and cannot be undone.</p>
        <div className="actions">
          <button disabled={deleting} onClick={() => setDialog(undefined)}>Cancel</button>
          <button className="danger" disabled={deleting || pending(history[target.document_id]?.at(-1))} onClick={() => remove(target)}>{deleting ? 'Deleting…' : pending(history[target.document_id]?.at(-1)) ? 'Waiting for reply…' : 'Delete PDF'}</button>
        </div>
      </>}
      {dialog === 'settings' && <>
        <label>Light mode<input type="checkbox" checked={light} onChange={() => setLight(!light)} /></label>
        <label>Expand sources in new answers<input type="checkbox" checked={expanded} onChange={() => setExpanded(!expanded)} /></label>
        <label>Send with Enter<input type="checkbox" checked={enterToSend} onChange={() => setEnter(!enterToSend)} /></label>
        <p>Preferences are saved on this device.</p>
      </>}
      {dialog === 'help' && <>
        <p>Upload a PDF with selectable text, then ask about it. Open the source excerpts below an answer to see the passages the assistant retrieved.</p>
        <p>Each PDF has its own conversation. Reloading clears the messages you see. The server may retain context until it restarts.</p>
        <p>The server stores your PDFs and sends questions, relevant passages and recent context to Groq for answers.</p>
        <div className="shortcut">Upload a PDF <kbd>Ctrl / ⌘ + O</kbd></div>
        <div className="shortcut">Send question <kbd>{enterToSend ? 'Enter' : 'Ctrl / ⌘ + Enter'}</kbd></div>
        <div className="shortcut">New line <kbd>Shift + Enter</kbd></div>
      </>}
    </Modal>}
  </div>
}
