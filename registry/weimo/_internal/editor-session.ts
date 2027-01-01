import { useState, useRef, useCallback, useLayoutEffect } from 'react'
import { WdfDocument, fromTiptap, toTiptap, type Diagnostic } from 'weimo-wdf'
import type { JSONContent } from '@tiptap/core'
import type { RichEditorHandle } from './document-editor'

export type SessionOptions = {
  value?: WdfDocument | undefined
  defaultValue?: WdfDocument | undefined
  onChange?: ((document: WdfDocument) => void) | undefined
  onSave?: ((document: WdfDocument) => void) | undefined
  save?: ((document: WdfDocument, signal: AbortSignal) => Promise<void>) | undefined
  onConversionError?: ((diagnostics: Diagnostic[], source: 'change' | 'save') => void) | undefined
}

// Hold a separate ProseMirror draft. Incoming values update the reading layer
// without replacing the live selection or its undo history.
export function useEditorSession(options: SessionOptions) {
  const [local, setLocal] = useState(() => options.defaultValue ?? WdfDocument.empty())
  const [sessionContent, setContent] = useState<JSONContent | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const editorRef = useRef<RichEditorHandle>(null)
  const sending = useRef<AbortController | null>(null)
  const composing = useRef(false)
  const beginSession = useCallback((doc: WdfDocument) => {
    setContent(toTiptap(doc))
    setError('')
  }, [])
  const endSession = useCallback(() => {
    composing.current = false
    setContent(null)
    setError('')
  }, [])
  useLayoutEffect(
    () => () => {
      sending.current?.abort()
    },
    [],
  )
  function commitDraft(source: 'change' | 'save', finish: () => void) {
    const content = editorRef.current?.getContent()
    if (!content || composing.current || sending.current) return
    const converted = fromTiptap(content)
    if (!converted.ok) {
      setError('内容格式无法保存，草稿已保留')
      options.onConversionError?.(converted.diagnostics, source)
      return
    }
    const doc = converted.value
    if (source === 'save' && !options.save) {
      options.onSave?.(doc)
      return
    }
    function commit() {
      if (options.value === undefined) setLocal(doc)
      options.onChange?.(doc)
      finish()
    }
    if (!options.save) {
      commit()
      return
    }
    const task = new AbortController()
    sending.current = task
    setSaving(true)
    setError('')
    const persist = options.save
    async function run() {
      try {
        await persist(doc, task.signal)
      } catch {
        if (!task.signal.aborted) setError('保存失败，草稿已保留，请重试')
        return
      } finally {
        if (!task.signal.aborted) {
          sending.current = null
          setSaving(false)
        }
      }
      if (!task.signal.aborted) commit()
    }
    void run()
  }
  return {
    currentDocument: options.value ?? local,
    editorRef,
    sessionContent,
    beginSession,
    endSession,
    commitDraft,
    composing,
    error,
    saving,
    sending,
  }
}
