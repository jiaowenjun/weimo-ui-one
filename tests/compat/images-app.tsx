import { useState } from 'react'
import { ImageCutout, type ImageCutoutState } from '../../registry/weimo/image-cutout'
import { ImageUploader } from '../../registry/weimo/image-uploader'

export function Example() {
  const endpoint = new URLSearchParams(location.search).get('endpoint')
  const [state, setState] = useState<ImageCutoutState>()
  const [file, setFile] = useState<File | null>(null)
  const [results, setResults] = useState<string[]>([])
  return (
    <>
      <ImageCutout src={endpoint + '/image'} alt="跨域图源" onStateChange={setState} />
      <output>
        {state?.status === 'ready'
          ? [state.asset.blob.type, state.asset.width, state.asset.height].join(' ')
          : state?.status}
      </output>
      <ImageUploader
        file={file}
        onFileChange={setFile}
        upload={async (body, signal) => {
          const response = await fetch(endpoint + '/upload', { method: 'POST', body, signal })
          if (!response.ok) throw new Error(String(response.status))
          return response.text()
        }}
        onUploaded={(_, url) => setResults((all) => [...all, url || ''])}
      />
      <output data-testid="results">{JSON.stringify(results)}</output>
    </>
  )
}
