export type CompressedJpeg = {
  dataUrl: string
  bytes: number
  width: number
  height: number
  mime: 'image/jpeg'
}

const MAX_EDGE = 1280
const MAX_BYTES = 280_000

export function byteLengthOfDataUrl(dataUrl: string): number {
  const comma = dataUrl.indexOf(',')
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl
  return Math.ceil((b64.length * 3) / 4)
}

export async function compressToJpeg(
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  maxEdge = MAX_EDGE,
): Promise<CompressedJpeg> {
  const width = 'videoWidth' in source ? source.videoWidth : source.width
  const height = 'videoHeight' in source ? source.videoHeight : source.height
  if (!width || !height) {
    throw new Error('empty_frame')
  }
  const scale = Math.min(1, maxEdge / Math.max(width, height))
  const w = Math.max(1, Math.round(width * scale))
  const h = Math.max(1, Math.round(height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no_2d_context')
  ctx.drawImage(source, 0, 0, w, h)

  let quality = 0.74
  let dataUrl = canvas.toDataURL('image/jpeg', quality)
  let bytes = byteLengthOfDataUrl(dataUrl)
  while (bytes > MAX_BYTES && quality > 0.42) {
    quality -= 0.08
    dataUrl = canvas.toDataURL('image/jpeg', quality)
    bytes = byteLengthOfDataUrl(dataUrl)
  }

  return { dataUrl, bytes, width: w, height: h, mime: 'image/jpeg' }
}

export function fileToImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('bad_image'))
    }
    image.src = url
  })
}
