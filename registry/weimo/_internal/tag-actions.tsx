import * as Dropdown from '@radix-ui/react-dropdown-menu'
import styles from '../tree.module.css'

export type ExtraAction = { key: string; label: string; onAction: (tag: string) => void }

type Props = {
  label: string
  tag: string
  container: HTMLElement | undefined
  onAction: ((action: 'rename' | 'delete', tag: string) => void) | undefined
  extra: readonly ExtraAction[]
}

export function TagActions({ label, tag, container, onAction, extra }: Props) {
  return (
    <Dropdown.Root modal={false}>
      <Dropdown.Trigger className={styles.tool} aria-label={label}>
        ⋯
      </Dropdown.Trigger>
      <Dropdown.Portal container={container}>
        <Dropdown.Content
          data-wm-ui=""
          className={styles.menu}
          align="end"
          sideOffset={4}
          collisionPadding={8}
          onEscapeKeyDown={(event) => event.stopPropagation()}
        >
          {extra.map((action) => (
            <Dropdown.Item key={action.key} onSelect={() => action.onAction(tag)}>
              {action.label}
            </Dropdown.Item>
          ))}
          {onAction && (
            <>
              {extra.length > 0 && <Dropdown.Separator className={styles.rule} />}
              <Dropdown.Item onSelect={() => onAction('rename', tag)}>重命名</Dropdown.Item>
              <Dropdown.Item className={styles.danger} onSelect={() => onAction('delete', tag)}>
                删除
              </Dropdown.Item>
            </>
          )}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  )
}
