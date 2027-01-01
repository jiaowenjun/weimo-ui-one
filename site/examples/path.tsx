import { useState } from 'react'
import { TagBreadcrumb } from '../../registry/weimo/breadcrumb'

export default function Example() {
  const [path, setPath] = useState('写作/散文/旅行/西南/大理')
  return (
    <div>
      <TagBreadcrumb tag={path} maxVisible={3} onSelect={setPath} />
      <p>
        当前路径　<output>{path}</output>
      </p>
    </div>
  )
}
