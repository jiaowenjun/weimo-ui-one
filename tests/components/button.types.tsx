import { createRef } from 'react'
import { Button, type ButtonProps } from '../../registry/weimo/button'

const ref = createRef<HTMLButtonElement>()
const icon = <svg aria-hidden="true" />
const pill: ButtonProps = {
  children: '待读',
  shape: 'pill',
  removeLabel: '移除待读',
  onRemove: (event) => event.currentTarget.focus(),
}

;<Button {...pill} ref={ref} />
;<Button shape="icon" aria-label="收藏">
  {icon}
</Button>
;<Button shape="icon" aria-labelledby="star-label">
  {icon}
</Button>
;<Button
  form="note"
  type="submit"
  name="action"
  value="publish"
  onClick={(e) => e.currentTarget.focus()}
>
  发布
</Button>
// @ts-expect-error Explicit icon buttons need an accessible name.
;<Button shape="icon">{icon}</Button>
// @ts-expect-error The remove action needs its own accessible label.
;<Button shape="pill" onRemove={() => {}}>
  待读
</Button>
// @ts-expect-error A label alone cannot create a removable button.
;<Button shape="pill" removeLabel="移除待读">
  待读
</Button>
// @ts-expect-error Only pills support a second action.
;<Button onRemove={() => {}} removeLabel="清除">
  保存
</Button>
