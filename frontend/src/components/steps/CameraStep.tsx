import { useState } from 'react'
import { t } from '@/config/i18n'
import { CapturePane } from '@/components/CapturePane'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { CaptureFrame, CaptureKind, Lang } from '@/types/kyc'

type Props = {
  lang: Lang
  document?: CaptureFrame
  selfie?: CaptureFrame
  onCapture: (frame: CaptureFrame) => void
  onBack: () => void
  onNext: () => void
}

export function CameraStep({ lang, document, selfie, onCapture, onBack, onNext }: Props) {
  const [tab, setTab] = useState<CaptureKind>(document ? 'selfie' : 'document')
  const missingDoc = !document
  const missingSelfie = !selfie

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t(lang, tab === 'document' ? 'captureDoc' : 'captureSelfie')}</CardTitle>
        <CardDescription>{t(lang, 'jpegNote')}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <Tabs
          value={tab}
          onValueChange={(value) => {
            if (value === 'document' || value === 'selfie') setTab(value)
          }}
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="document">
              {t(lang, 'captureDoc')}
              {document ? ' ✓' : ''}
            </TabsTrigger>
            <TabsTrigger value="selfie" data-testid="tab-selfie">
              {t(lang, 'captureSelfie')}
              {selfie ? ' ✓' : ''}
            </TabsTrigger>
          </TabsList>
          {tab === 'document' ? (
            <TabsContent value="document">
              <CapturePane kind="document" lang={lang} current={document} onCapture={onCapture} />
            </TabsContent>
          ) : (
            <TabsContent value="selfie">
              <Alert>
                <AlertDescription>{t(lang, 'livenessHint')}</AlertDescription>
              </Alert>
              <CapturePane kind="selfie" lang={lang} current={selfie} onCapture={onCapture} />
            </TabsContent>
          )}
        </Tabs>
        {(missingDoc || missingSelfie) && (
          <p className="text-xs text-destructive" role="status">
            {missingDoc ? t(lang, 'missingDoc') : t(lang, 'missingSelfie')}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={onBack}>
            {t(lang, 'back')}
          </Button>
          <Button type="button" disabled={missingDoc || missingSelfie} onClick={onNext}>
            {t(lang, 'continue')}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
