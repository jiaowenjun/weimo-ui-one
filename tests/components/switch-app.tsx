import { useState } from 'react'
import { Switch } from '../../registry/weimo/switch'

export function Example() {
  const [checked, setChecked] = useState(true)
  const [events, log] = useState<boolean[]>([])
  const record = (next: boolean) => log((prev) => [...prev, next])
  return (
    <div data-wm-mode="light">
      <form
        id="preferences"
        onSubmit={(e) => {
          e.preventDefault()
          throw new Error('unexpected submit')
        }}
      >
        <Switch
          ariaLabel="启用"
          labelOn="已启用"
          labelOff="已禁用"
          checked={checked}
          name="enabled"
          value="yes"
          required
          onCheckedChange={(next) => {
            record(next)
            setChecked(next)
          }}
        />
        <Switch ariaLabel="禁用项" name="locked" checked disabled onCheckedChange={record} />
        <button type="reset">重置表单</button>
      </form>
      <Switch
        ariaLabel="拒绝回传"
        form="preferences"
        name="other"
        checked={false}
        onCheckedChange={record}
      />
      <output>{JSON.stringify(events)}</output>
    </div>
  )
}
