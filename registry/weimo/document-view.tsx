import { Fragment, useEffect, useMemo, useRef, type ComponentPropsWithRef } from 'react'
import {
  validateAndCanonicalize,
  type Diagnostic,
  type WdfBlock,
  type WdfDocument,
  type WdfText,
} from 'weimo-wdf'
import './_internal/theme.css'
import styles from './_internal/document.module.css'

/* Adapted from weimo-ui-editor 0.4.3 · WdfRender.
MIT License

Copyright (c) 2025 jiaowenjun

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
export type { Diagnostic, WdfDocument } from 'weimo-wdf'
export type DocumentViewProps = Omit<
  ComponentPropsWithRef<'div'>,
  'children' | 'content' | 'dangerouslySetInnerHTML'
> & {
  content: WdfDocument
  onInvalidDocument?: (diagnostics: Diagnostic[]) => void
}

function inline(content: WdfText[]) {
  return content.map(({ text, marks }, i) => {
    const lines = text.split('\n').map((line, j) => (
      <Fragment key={j}>
        {j > 0 && <br />}
        {line}
      </Fragment>
    ))
    return marks?.some((mark) => mark.type === 'bold') ? (
      <strong key={i}>{lines}</strong>
    ) : (
      <Fragment key={i}>{lines}</Fragment>
    )
  })
}

function block(node: WdfBlock, i: number) {
  switch (node.type) {
    case 'paragraph':
      return <p key={i}>{inline(node.content)}</p>
    case 'heading': {
      const Tag = (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const)[node.attrs.level - 1]!
      return <Tag key={i}>{inline(node.content)}</Tag>
    }
    case 'blockquote':
      return <blockquote key={i}>{node.content.map(block)}</blockquote>
    case 'bullet_list':
    case 'ordered_list': {
      const items = node.content.map((item, j) => <li key={j}>{inline(item.content[0].content)}</li>)
      return node.type === 'ordered_list' ? (
        <ol key={i} start={node.attrs.start}>
          {items}
        </ol>
      ) : (
        <ul key={i}>{items}</ul>
      )
    }
  }
}

export function DocumentView({
  content,
  onInvalidDocument,
  className,
  onMouseDown,
  ...props
}: DocumentViewProps) {
  const result = useMemo(() => validateAndCanonicalize(content), [content])
  const listener = useRef(onInvalidDocument)
  useEffect(() => {
    listener.current = onInvalidDocument
  })
  useEffect(() => {
    if (!result.ok) listener.current?.(result.diagnostics)
  }, [result])
  return (
    <div
      {...props}
      data-wm-ui=""
      className={[styles.prose, className].filter(Boolean).join(' ')}
      onMouseDown={(event) => {
        if (event.detail > 1) event.preventDefault()
        onMouseDown?.(event)
      }}
    >
      {result.ok ? (
        result.value.root.content.map(block)
      ) : (
        <span role="alert" className={styles.error}>
          文档格式错误 · {result.diagnostics[0]?.code} {result.diagnostics[0]?.path.join('.')}
        </span>
      )}
    </div>
  )
}
