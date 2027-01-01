import { useState } from 'react'
import { Switch } from '../../registry/weimo/switch'

export default function Example() {
  const [checked, setChecked] = useState(false)
  return (
    <form onReset={() => setChecked(false)}>
      <Switch
        ariaLabel="接收提醒"
        labelOn="接收提醒"
        labelOff="暂停提醒"
        name="reminders"
        value="yes"
        checked={checked}
        onCheckedChange={setChecked}
      />
      <button type="reset">重置</button>
    </form>
  )
}
