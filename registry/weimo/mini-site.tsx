import type { ReactNode } from 'react'
import { Button } from './button'
import { renderSiteBar, useSite, type SiteProps } from './_internal/site'
import './_internal/theme.css'
import styles from './mini-site.module.css'

/* Adapted from weimo-ui-template 0.4.9 · mini-site-template.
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
export type { ThemeMode } from './_internal/site'
export type MiniSiteProps = SiteProps & {
  headline?: ReactNode
  subheadline?: ReactNode
}

export function MiniSite(props: MiniSiteProps) {
  const { headline, subheadline, children } = props
  const site = useSite(props)
  return (
    <div {...site.root} className={[site.root.className, styles.mini].join(' ')}>
      {renderSiteBar({
        leading: props.topBarLeading,
        center: props.topBarCenter,
        actions: (
          <>
            {props.topBarActions}
            {props.showThemeToggle !== false && <Button {...site.toggle} />}
          </>
        ),
      })}
      <main className={props.mainClassName}>
        <div {...site.content}>
          {headline || subheadline ? (
            <div className={styles.hero}>
              <header>
                {headline ? <h1>{headline}</h1> : null}
                {subheadline ? <p>{subheadline}</p> : null}
              </header>
              {children}
            </div>
          ) : (
            children
          )}
        </div>
      </main>
    </div>
  )
}
