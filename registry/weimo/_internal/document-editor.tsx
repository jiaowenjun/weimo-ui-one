// Adapted from weimo-ui-editor 0.4.3. MIT notice in document-card.tsx.
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import { isAndroid, isSafari, isiOS, type Editor, type JSONContent } from '@tiptap/core'
import { createRichEditorExtensions } from './document-extensions'
import prose from './document.module.css'
import styles from './document-card.module.css'

export type RichEditorContent = JSONContent
export type RichEditorFocusPosition = 'start' | 'end'
export type RichEditorBlockFormat = 'paragraph' | 'heading' | 'list' | 'quote'
export type RichEditorSelectionFormat = Readonly<{
  block: RichEditorBlockFormat
  bold: boolean
}>

export type RichEditorHandle = {
  clear: () => void
  focus: (position?: RichEditorFocusPosition) => void
  getContent: () => RichEditorContent
  getContentHeight: () => number
  getSelectionFormat: () => RichEditorSelectionFormat | null
  setBlockFormat: (format: RichEditorBlockFormat) => boolean
  setBold: (active: boolean) => boolean
  toggleBlockFormat: (format: Exclude<RichEditorBlockFormat, 'paragraph'>) => boolean
  toggleBold: () => boolean
}

function focusEditor(editor: Editor, position?: RichEditorFocusPosition) {
  const needsNativeFocusBeforeFrame = isSafari() || isiOS() || isAndroid()

  if (!needsNativeFocusBeforeFrame) {
    editor.commands.focus(position)
    return
  }

  if (position) {
    editor.commands.setTextSelection(position === 'start' ? 0 : editor.state.doc.content.size)
  }

  const view = editor.view
  const dom = view.dom as HTMLElement

  if (isiOS() || isAndroid()) {
    dom.focus()
  } else {
    try {
      dom.focus({ preventScroll: true })
    } catch {
      dom.focus()
    }
  }

  const ownerWindow = dom.ownerDocument.defaultView ?? window

  ownerWindow.requestAnimationFrame(() => {
    if (editor.isDestroyed) return

    view.focus()
    editor.commands.scrollIntoView()
  })
}

function selectionFormatsEqual(
  left: RichEditorSelectionFormat | null,
  right: RichEditorSelectionFormat | null,
) {
  return left?.block === right?.block && left?.bold === right?.bold
}

function resolveRichEditorSelectionFormat(editor: Editor): RichEditorSelectionFormat {
  let block: RichEditorBlockFormat = 'paragraph'

  if (editor.isActive('heading')) {
    block = 'heading'
  } else if (editor.isActive('bulletList') || editor.isActive('orderedList')) {
    block = 'list'
  } else if (editor.isActive('blockquote')) {
    block = 'quote'
  }

  return { block, bold: editor.isActive('bold') }
}

function setEditorBlockFormat(editor: Editor, format: RichEditorBlockFormat) {
  const headingActive = editor.isActive('heading')
  const bulletListActive = editor.isActive('bulletList')
  const orderedListActive = editor.isActive('orderedList')
  const listActive = bulletListActive || orderedListActive
  const quoteActive = editor.isActive('blockquote')
  const command = editor.chain().focus()

  if (format !== 'heading' && headingActive) command.setParagraph()
  if (format !== 'list' && bulletListActive) command.toggleBulletList()
  if (format !== 'list' && orderedListActive) command.toggleOrderedList()
  if (format !== 'quote' && quoteActive) command.unsetBlockquote()

  if (format === 'heading' && !headingActive) command.setHeading({ level: 1 })
  if (format === 'list' && !listActive) command.toggleBulletList()
  if (format === 'quote' && !quoteActive) command.toggleBlockquote()

  return command.run()
}

export type EditorOptions = {
  className?: string
  editorClassName?: string
  disabled?: boolean
  placeholder?: string
  onContentHeightChange?: (height: number) => void
  onSelectionFormatChange?: (format: RichEditorSelectionFormat | null) => void
}

type Props = EditorOptions & {
  ref: Ref<RichEditorHandle>
  defaultValue: JSONContent
  onReady: () => void
  onSave: () => void
}

export function RichEditor({ ref, ...props }: Props) {
  const latest = useRef(props)
  useLayoutEffect(() => {
    latest.current = props
  })
  const last = useRef<RichEditorSelectionFormat | null>(null)
  function selection(instance: Editor) {
    const format = resolveRichEditorSelectionFormat(instance)
    if (selectionFormatsEqual(last.current, format)) return
    last.current = format
    latest.current.onSelectionFormatChange?.(format)
  }
  const [extensions] = useState(() => createRichEditorExtensions(props.placeholder ?? ''))
  const editor = useEditor({
    extensions,
    content: props.defaultValue,
    editable: !props.disabled,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: [styles.content, prose.prose].join(' '),
        role: 'textbox',
        'aria-label': '文档正文',
        'aria-multiline': 'true',
        'data-wm-document-editor': '',
      },
      handleKeyDown(view, event) {
        if (event.key.toLowerCase() !== 's' || !(event.metaKey || event.ctrlKey)) return false
        event.preventDefault()
        if (!latest.current.disabled && !event.isComposing && event.keyCode !== 229 && !view.composing)
          latest.current.onSave()
        return true
      },
    },
    onTransaction: ({ editor }) => selection(editor),
  })
  useEffect(() => {
    if (!editor) return
    selection(editor)
    latest.current.onReady()
    return () => latest.current.onSelectionFormatChange?.(null)
  }, [editor])
  useLayoutEffect(() => {
    editor?.setEditable(!props.disabled, false)
  }, [editor, props.disabled])
  const height = useCallback(() => {
    if (!editor || editor.isDestroyed) return 0
    const el = editor.view.dom
    return Math.max(el.scrollHeight, el.getBoundingClientRect().height)
  }, [editor])
  useLayoutEffect(() => {
    if (!editor || !latest.current.onContentHeightChange) return
    const observer = new ResizeObserver(() => latest.current.onContentHeightChange?.(height()))
    observer.observe(editor.view.dom)
    return () => observer.disconnect()
  }, [editor, height])
  useImperativeHandle(ref, () => {
    const edit = (fn: (instance: Editor) => boolean) =>
      !!editor && !editor.isDestroyed && !props.disabled && fn(editor)
    return {
      focus: (position) => {
        if (editor && !props.disabled) focusEditor(editor, position)
      },
      clear: () => edit((e) => e.commands.clearContent()),
      getContent: () => editor?.getJSON() ?? props.defaultValue,
      getContentHeight: height,
      getSelectionFormat: () => (editor ? resolveRichEditorSelectionFormat(editor) : null),
      setBlockFormat: (format) => edit((e) => setEditorBlockFormat(e, format)),
      toggleBlockFormat: (format) =>
        edit((e) =>
          setEditorBlockFormat(
            e,
            resolveRichEditorSelectionFormat(e).block === format ? 'paragraph' : format,
          ),
        ),
      setBold: (active) =>
        edit((e) => (active ? e.chain().focus().setBold().run() : e.chain().focus().unsetBold().run())),
      toggleBold: () => edit((e) => e.chain().focus().toggleBold().run()),
    }
  })
  return (
    <div
      className={[styles.editor, props.className].filter(Boolean).join(' ')}
      data-disabled={props.disabled || undefined}
    >
      <div className={styles.viewport}>
        {editor ? (
          <EditorContent editor={editor} className={props.editorClassName} />
        ) : (
          <div className={styles.skeleton} />
        )}
      </div>
    </div>
  )
}
