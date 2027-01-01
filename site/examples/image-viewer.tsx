import { ImageViewer } from '../../registry/weimo/image-viewer'

const sample =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="#f7f9fb"/><rect x="92" y="56" width="456" height="368" rx="25" fill="white"/><path d="M140 112h145" stroke="#1e1a17" stroke-width="16" stroke-linecap="round"/><path d="M140 181h312m-312 31h360m-360 31h325" stroke="#d7e6e8" stroke-width="11" stroke-linecap="round"/><path d="M140 320h110" stroke="#f4c94b" stroke-width="12" stroke-linecap="round"/></svg>',
  )
export default function Example() {
  return <ImageViewer alt="示例文档" src={sample} imageWidth={640} imageHeight={480} />
}
