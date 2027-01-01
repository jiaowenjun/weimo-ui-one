import { useState, type ComponentType } from 'react'
import { CalendarDays, Folder, Hash, RotateCcw } from 'lucide-react'
import { TagBreadcrumb } from '../registry/weimo/breadcrumb'
import { Example as Notes } from './examples/notes'
import { initialTag, noteTags } from './examples/linked'

const nodes = noteTags(<Folder />, <CalendarDays />)

export function TagPreview() {
  return (
    <section className="tag-stage" aria-label="与标签树联动">
      <Notes
        initialNodes={nodes}
        initialTag={initialTag}
        initialExpanded={[initialTag]}
        renderPath={(tag, select) => (
          <TagBreadcrumb label="当前笔记路径" tag={tag} prefix={<Hash />} onSelect={select} />
        )}
      />
    </section>
  )
}

export function TagCard({ title, hint, Demo }: { title: string; hint: string; Demo: ComponentType }) {
  const [reset, setReset] = useState(0)
  const [changed, setChanged] = useState(false)
  return (
    <section className="surface preview tag-card" aria-label={title}>
      <div className="row">
        <h2>
          {title} <code>{hint}</code>
        </h2>
        {changed && (
          <button
            aria-label={'重置' + title}
            title="重置"
            className="restore"
            onClick={() => {
              setReset(reset + 1)
              setChanged(false)
            }}
          >
            <RotateCcw size={15} />
          </button>
        )}
      </div>
      <div
        className="canvas"
        onClickCapture={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest('button:not([aria-haspopup]), [role="menuitem"]')
          )
            setChanged(true)
        }}
      >
        <Demo key={reset} />
      </div>
    </section>
  )
}
