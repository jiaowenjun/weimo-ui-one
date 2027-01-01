import { useEffect, useState, type ComponentPropsWithoutRef, type ReactNode, type Ref } from 'react'
import { Monitor, Moon, Sun } from 'lucide-react'
import styles from './site.module.css'

/* Adapted from weimo-ui-template 0.4.9 · site-template.
MIT License

Copyright (c) 2026 jiaowenjun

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
const themes = {
  system: { next: 'light', label: '切换到浅色主题', Icon: Monitor },
  light: { next: 'dark', label: '切换到深色主题', Icon: Sun },
  dark: { next: 'system', label: '切换到跟随系统主题', Icon: Moon },
} as const
export type ThemeMode = keyof typeof themes

export type SiteProps = {
  siteName: string
  pageTitle?: string
  children?: ReactNode
  contentClassName?: string
  contentProps?: Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'className'>
  mainClassName?: string
  manageDocumentTitle?: boolean
  defaultTheme?: ThemeMode
  theme?: ThemeMode
  onThemeChange?: (theme: ThemeMode) => void
  showThemeToggle?: boolean
  topBarActions?: ReactNode
  topBarCenter?: ReactNode
  topBarLeading?: ReactNode
}

export function useSite(props: SiteProps) {
  const {
    defaultTheme = 'system',
    theme,
    onThemeChange,
    siteName,
    pageTitle,
    manageDocumentTitle = true,
  } = props
  const [local, setLocal] = useState(defaultTheme)
  const current = theme ?? local
  const { label, next, Icon } = themes[current]
  useEffect(() => {
    if (!manageDocumentTitle) return
    const previous = document.title
    const title = pageTitle ? pageTitle + ' - ' + siteName : siteName
    document.title = title
    return () => {
      if (document.title === title) document.title = previous
    }
  }, [manageDocumentTitle, pageTitle, siteName])
  return {
    root: {
      className: styles.page,
      'data-wm-ui': '',
      'data-wm-mode': current === 'system' ? 'auto' : current,
    },
    content: {
      ...props.contentProps,
      className: [styles.content, props.contentClassName].filter(Boolean).join(' '),
    },
    toggle: {
      shape: 'icon',
      variant: 'glass',
      tooltip: label,
      'aria-label': label,
      children: <Icon />,
      onClick() {
        if (theme === undefined) setLocal(next)
        onThemeChange?.(next)
      },
    } as const,
  }
}

export function renderSiteBar({
  leading,
  center,
  actions,
  barRef,
}: {
  leading: ReactNode
  center: ReactNode
  actions: ReactNode
  barRef?: Ref<HTMLElement>
}) {
  return (
    <header className={styles.bar} ref={barRef}>
      <div className={styles.frame}>
        <div className={styles.slot} data-site-slot="leading">
          {leading}
        </div>
        <div className={styles.slot} data-site-slot="actions">
          {actions}
        </div>
        {center != null && (
          <div className={styles.center} data-site-slot="center">
            {center}
          </div>
        )}
      </div>
    </header>
  )
}
