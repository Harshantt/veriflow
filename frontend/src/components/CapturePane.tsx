import { useState } from 'react'
import { t } from '@/config/i18n'
import { useCamera } from '@/hooks/useCamera'
import { compressToJpeg, fileToImage } from '@/lib/imageCompress'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import type { CaptureFrame, CaptureKind, Lang } from '@/types/kyc'

export function CapturePane({
  kind,
  lang,
  current,
  onCapture,
}: {
  kind: CaptureKind
  lang: Lang
  current?: CaptureFrame
  onCapture: (frame: CaptureFrame) => void
}) {
  const camera = useCamera(kind)
  const [busy, setBusy] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)

  async function fromFile(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setFileError(null)
    try {
      const image = await fileToImage(file)
      const jpeg = await compressToJpeg(image)
      onCapture({
        kind,
        ...jpeg,
        source: 'file',
        capturedAt: new Date().toISOString(),
      })
    } catch {
      setFileError(t(lang, 'badFile'))
    } finally {
      setBusy(false)
    }
  }

  async function snap() {
    setBusy(true)
    try {
      onCapture(await camera.capture())
    } finally {
      setBusy(false)
    }
  }

  const message =
    fileError ??
    (camera.state === 'denied'
      ? t(lang, 'permissionDenied')
      : camera.state === 'unsupported'
        ? t(lang, 'noCamera')
        : camera.state === 'error'
          ? t(lang, 'cameraError')
          : null)

  return (
    <div className="mt-2 grid gap-3 rounded-lg border bg-muted/30 p-3">
      <div className="relative overflow-hidden rounded-xl bg-black aspect-[4/3]">
        <video
          ref={camera.videoRef}
          className={`h-full w-full object-cover ${kind === 'selfie' ? 'scale-x-[-1]' : ''}`}
          playsInline
          muted
          autoPlay
        />
        <div className="pointer-events-none absolute inset-6 rounded-lg border-2 border-white/70" />
        <p className="pointer-events-none absolute bottom-2 left-2 right-2 text-center text-[11px] text-white">
          {t(lang, kind === 'document' ? 'overlayDoc' : 'overlaySelfie')}
        </p>
      </div>
      {message ? (
        <Alert>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {camera.state === 'live' ? (
          <>
            <Button type="button" onClick={() => void snap()} disabled={busy}>
              {t(lang, 'capturePhoto')}
            </Button>
            <Button type="button" variant="outline" onClick={camera.flip}>
              {t(lang, 'flipCamera')}
            </Button>
            <Button type="button" variant="ghost" onClick={camera.stop}>
              {t(lang, 'stopCamera')}
            </Button>
          </>
        ) : (
          <Button type="button" onClick={() => void camera.start()} disabled={camera.state === 'requesting'}>
            {t(lang, 'startCamera')}
          </Button>
        )}
        <label className="inline-flex h-8 cursor-pointer items-center rounded-lg border bg-background px-2.5 text-sm">
          {t(lang, 'useFile')}
          <input
            className="sr-only"
            type="file"
            accept="image/*"
            capture={kind === 'selfie' ? 'user' : 'environment'}
            data-testid={`file-${kind}`}
            onChange={(event) => {
              const file = event.target.files?.[0]
              void fromFile(file)
              event.target.value = ''
            }}
          />
        </label>
      </div>
      {current ? (
        <div className="grid gap-1 text-xs text-muted-foreground">
          <img
            src={current.dataUrl}
            alt={`${kind} preview`}
            className="max-h-40 w-full rounded-lg object-contain bg-muted"
          />
          <p>
            {t(lang, 'bytes')}: {current.bytes} · {current.width}×{current.height} · {current.source}
          </p>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">{t(lang, 'attachDocHint')}</p>
      )}
    </div>
  )
}
