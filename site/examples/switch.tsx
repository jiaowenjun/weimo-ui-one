import { useState } from 'react'
import { Switch } from '../../registry/weimo/switch'

export default function Example() {
  const [enabled, setEnabled] = useState(true)
  return (
    <Switch
      ariaLabel="启用"
      checked={enabled}
      labelOn="已启用"
      labelOff="已禁用"
      onCheckedChange={setEnabled}
    />
  )
}
