import { type ComponentPropsWithoutRef, useEffect, useRef, useState } from 'react'
import { watchGlass } from './_internal/glass'
import glass from './_internal/glass.module.css'
import './_internal/theme.css'
import styles from './notice.module.css'

/* Adapted from weimo-ui-core 0.4.0 · layout/bars (TopBarNotice).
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

export type NoticeProps = ComponentPropsWithoutRef<'div'> & {
  /** 到期时调用 onDismissed 一次。请由调用方清空 children 播放退场动画。 */
  duration?: number | undefined
  onDismissed?: () => void
  /** 可选的进度百分比。进度环只作装饰，请同时提供状态文字。 */
  progress?: number | undefined
  /** 默认进度达到 100 时完成。可传 false 等待任务确认。 */
  done?: boolean | undefined
}

const circumference = 2 * Math.PI * 6

function Ring({ progress, done }: { progress: number; done?: boolean | undefined }) {
  const percent = Number.isFinite(progress) ? Math.max(0, Math.min(100, progress)) : 0
  const complete = done ?? percent >= 100
  return (
    <svg aria-hidden="true" className={styles.ring} data-done={complete} viewBox="0 0 16 16" fill="none">
      <circle className={styles.track} cx="8" cy="8" r="6" strokeWidth="2.5" />
      <circle
        className={styles.arc}
        cx="8"
        cy="8"
        r="6"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={Math.round(circumference * 100) / 100}
        strokeDashoffset={Math.round(circumference * (1 - percent / 100) * 100) / 100}
        transform="rotate(-90 8 8)"
      />
      {complete && (
        <path
          className={styles.check}
          d="M5 8.6 L7 10.6 L11 5.4"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={0}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.2"
        />
      )}
    </svg>
  )
}

export function Notice({
  children,
  className,
  duration,
  onDismissed,
  progress,
  done,
  ...props
}: NoticeProps) {
  const visible = children != null && typeof children !== 'boolean' && children !== ''
  // Keep the last message and its matching ring together until the scale transition ends.
  const [last, setLast] = useState<Pick<NoticeProps, 'children' | 'progress' | 'done'> | null>(null)
  if (
    visible &&
    (!Object.is(last?.children, children) || !Object.is(last?.progress, progress) || last?.done !== done)
  ) {
    setLast({ children, progress, done })
  }
  useEffect(() => {
    if (visible || !last) return
    const timer = setTimeout(() => setLast(null), 260)
    return () => clearTimeout(timer)
  }, [visible, last])

  const dismiss = useRef(onDismissed)
  useEffect(() => {
    dismiss.current = onDismissed
  }, [onDismissed])
  useEffect(() => {
    if (!visible || !duration || duration <= 0 || !Number.isFinite(duration)) return
    const timer = setTimeout(() => dismiss.current?.(), duration)
    return () => clearTimeout(timer)
  }, [duration, visible, children])

  return (
    <div
      role="status"
      aria-atomic="true"
      {...props}
      ref={watchGlass}
      data-wm-ui=""
      data-visible={visible}
      className={[glass.surface, styles.notice, className].filter(Boolean).join(' ')}
    >
      {last && (
        <span className={styles.content} inert={!visible}>
          {last.children}
          {last.progress != null && <Ring progress={last.progress} done={last.done} />}
        </span>
      )}
    </div>
  )
}
