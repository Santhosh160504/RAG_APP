import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CircleHelp, FileText, FolderOpen, PanelLeftClose, Plus, Search, Settings2, Trash2, X } from 'lucide-react'
import { pageCount } from './Chat'
import type { Pdf } from './api'

export type DialogName = 'help' | 'settings' | 'delete'
interface Props {
  docs: Pdf[]
  id: string
  select: (id: string) => void
  remove: (pdf: Pdf) => void
  pick: () => void
  close: () => void
  dialog: (name: DialogName) => void
  loading: boolean
  busy: boolean
  failed: boolean
  retry: () => void
}

export function Library({ docs, id, select, remove, pick, close, dialog, loading, busy, failed, retry }: Props) {
  const [search, setSearch] = useState(false)
  const [query, setQuery] = useState('')
  const filtered = docs.filter(doc => doc.filename.toLowerCase().includes(query.trim().toLowerCase()))
  function reset() { setSearch(false); setQuery('') }

  return <aside aria-label="PDF library">
    <div className="brand"><img src="/folio.svg" alt="" />Folio
      <button className="icon" onClick={close} title="Collapse sidebar" aria-label="Collapse sidebar"><PanelLeftClose size={19} /></button>
    </div>
    <button className="primary upload" onClick={() => { reset(); pick() }} disabled={busy}><Plus size={19} /> Upload PDF</button>
    <div className="library-heading">
      {search ? <div className="search">
        <Search size={16} /><input autoFocus placeholder="Search documents" aria-label="Search documents"
          value={query} onChange={event => setQuery(event.target.value)}
          onKeyDown={event => { if (event.key === 'Escape') reset() }} />
        <button className="icon" onClick={reset} aria-label="Close search"><X size={16} /></button>
      </div> : <>
        Documents <span>{docs.length}</span>
        <button className="icon" onClick={() => setSearch(true)} aria-label="Search documents" title="Search documents"><Search size={17} /></button>
      </>}
    </div>
    <div className="documents">
      {loading ? <p>Loading documents…</p> : failed && !docs.length ? <div className="empty">
        <b>Library unavailable</b><button className="link" onClick={retry}>Try again</button>
      </div> : !docs.length ? <div className="empty">
        <FolderOpen size={32} strokeWidth={1.45} />
        <b>No documents yet</b>
        <p>Your PDFs will appear here</p>
      </div> : !filtered.length ? <p>No matching documents</p> : filtered.map(doc =>
        <div className={'doc ' + (id === doc.document_id ? 'selected' : '')} key={doc.document_id}>
          <button className="select" aria-current={id === doc.document_id} title={doc.filename} onClick={() => select(doc.document_id)}>
            <FileText size={19} /><span><b>{doc.filename}</b><small>{pageCount(doc)}</small></span>
          </button>
          <button className="icon remove" disabled={busy} title="Delete PDF" aria-label={'Delete ' + doc.filename} onClick={() => remove(doc)}><Trash2 size={16} /></button>
        </div>)}
    </div>
    <div className="side-actions">
      <button onClick={() => dialog('settings')}><Settings2 size={18} /> Settings</button>
      <button onClick={() => dialog('help')}><CircleHelp size={18} /> Help &amp; shortcuts</button>
    </div>
  </aside>
}

export function Modal({ title, children, close, busy }: { title: string, children: ReactNode, close: () => void, busy?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const modal = ref.current!
    modal.showModal()
    return () => modal.close()
  }, [])
  return <dialog ref={ref} aria-labelledby="modal-title"
    onCancel={e => { e.preventDefault(); if (!busy) close() }}
    onClick={e => { if (!busy && e.target === ref.current) close() }}>
    <section>
      <div className="modal-heading"><h2 id="modal-title">{title}</h2><button className="icon" disabled={busy} onClick={close} aria-label="Close"><X size={19} /></button></div>
      {children}
    </section>
  </dialog>
}
