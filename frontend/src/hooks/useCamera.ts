import { useCallback, useEffect, useRef, useState } from 'react'
import { compressToJpeg } from '@/lib/imageCompress'
import type { CameraState, CaptureFrame, CaptureKind } from '@/types/kyc'

function stopTracks(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop())
}

export function useCamera(kind: CaptureKind) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const liveRef = useRef(false)
  const [state, setState] = useState<CameraState>('idle')
  const [facing, setFacing] = useState<'user' | 'environment'>(
    kind === 'selfie' ? 'user' : 'environment',
  )
  const [error, setError] = useState<string | null>(null)

  const stop = useCallback(() => {
    liveRef.current = false
    stopTracks(streamRef.current)
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setState('idle')
  }, [])

  const start = useCallback(async () => {
    if (!window.isSecureContext) {
      setState('unsupported')
      setError('insecure_origin')
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setState('unsupported')
      setError('no_media_devices')
      return
    }
    setState('requesting')
    setError(null)
    stopTracks(streamRef.current)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      })
      streamRef.current = stream
      liveRef.current = true
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setState('live')
    } catch (err) {
      liveRef.current = false
      const name = err instanceof DOMException ? err.name : ''
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setState('denied')
        setError('permission_denied')
      } else if (name === 'NotFoundError' || name === 'OverconstrainedError') {
        setState('unsupported')
        setError('no_camera')
      } else {
        setState('error')
        setError('camera_failed')
      }
    }
  }, [facing])

  const flip = useCallback(() => {
    setFacing((prev) => (prev === 'user' ? 'environment' : 'user'))
  }, [])

  useEffect(() => {
    if (!liveRef.current) return
    void start()
  }, [facing, start])

  useEffect(() => () => stopTracks(streamRef.current), [])

  const capture = useCallback(async (): Promise<CaptureFrame> => {
    const video = videoRef.current
    if (!video) throw new Error('no_video')
    const jpeg = await compressToJpeg(video)
    return {
      kind,
      ...jpeg,
      source: 'camera',
      capturedAt: new Date().toISOString(),
    }
  }, [kind])

  return { videoRef, state, facing, error, start, stop, flip, capture }
}
