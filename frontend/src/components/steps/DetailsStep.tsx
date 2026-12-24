import { useEffect, useState } from 'react'
import { Controller, useForm, type Resolver } from 'react-hook-form'
import { SearchList } from '@/components/SearchList'
import { zodResolver } from '@hookform/resolvers/zod'
import { t } from '@/config/i18n'
import { fieldLabel, optionLabel, WORKFLOWS } from '@/config/workflows'
import { buildDetailsSchema } from '@/lib/kycSchema'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CapturePane } from '@/components/CapturePane'
import type { CaptureFrame, FlowKind, Lang } from '@/types/kyc'

type Props = {
  flow: FlowKind
  lang: Lang
  values: Record<string, string>
  document?: CaptureFrame
  onChange: (values: Record<string, string>) => void
  onCapture: (frame: CaptureFrame) => void
  onNext: () => void
}

export function DetailsStep({ flow, lang, values, document, onChange, onCapture, onNext }: Props) {
  const [docError, setDocError] = useState(false)
  const workflow = WORKFLOWS[flow]
  const schema = buildDetailsSchema(workflow.fields, lang)
  const form = useForm<Record<string, string>>({
    resolver: zodResolver(schema) as Resolver<Record<string, string>>,
    defaultValues: values,
    mode: 'onBlur',
  })

  useEffect(() => {
    form.reset(values)
  }, [flow, lang]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const sub = form.watch((next) => {
      onChange(next as Record<string, string>)
    })
    return () => sub.unsubscribe()
  }, [form, onChange])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t(lang, 'stepDetails')}</CardTitle>
        <CardDescription>{t(lang, 'saveDraft')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-4"
          onSubmit={form.handleSubmit(() => {
          if (!document) {
            setDocError(true)
            return
          }
          setDocError(false)
          onNext()
        })}
          noValidate
        >
          {workflow.fields.map((field) => {
            const error = form.formState.errors[field.name]?.message
            return (
              <div key={field.name} className="grid gap-1">
                <Label htmlFor={field.name}>{fieldLabel(lang, field.name)}</Label>
                {field.type === 'select' ? (
                  <select
                    id={field.name}
                    className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                    aria-invalid={Boolean(error)}
                    {...form.register(field.name)}
                  >
                    <option value="">
                      {field.name === 'docType' ? t(lang, 'chooseDoc') : t(lang, 'required')}
                    </option>
                    {field.options?.map((option) => (
                      <option key={option.value} value={option.value}>
                        {optionLabel(lang, option.labelKey)}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'search' ? (
                  <Controller
                    name={field.name}
                    control={form.control}
                    render={({ field: controlField }) => (
                      <SearchList
                        id={field.name}
                        lang={lang}
                        value={controlField.value ?? ''}
                        invalid={Boolean(error)}
                        onChange={controlField.onChange}
                      />
                    )}
                  />
                ) : (
                  <Input
                    id={field.name}
                    type={field.type}
                    autoComplete={field.type === 'email' ? 'email' : 'off'}
                    inputMode={field.type === 'tel' ? 'numeric' : undefined}
                    aria-invalid={Boolean(error)}
                    {...form.register(field.name)}
                  />
                )}
                {error ? (
                  <p className="text-xs text-destructive" role="alert">
                    {String(error)}
                  </p>
                ) : null}
                {field.name === 'docType' ? (
                  <>
                    <p className="mt-2 text-sm font-medium">{t(lang, 'docPhoto')}</p>
                    <CapturePane kind="document" lang={lang} current={document} onCapture={onCapture} />
                    {docError && !document ? (
                      <p className="text-xs text-destructive" role="alert">
                        {t(lang, 'missingDoc')}
                      </p>
                    ) : null}
                  </>
                ) : null}
              </div>
            )
          })}
          {flow === 'kyb' ? (
            <div className="grid gap-1">
              <Label>{t(lang, 'kybDoc')}</Label>
              <CapturePane kind="document" lang={lang} current={document} onCapture={onCapture} />
              {docError && !document ? (
                <p className="text-xs text-destructive" role="alert">
                  {t(lang, 'missingDoc')}
                </p>
              ) : null}
            </div>
          ) : null}
          <Button
            type="submit"
            className="w-full sm:w-auto"
            onClick={() => {
              if (!document) setDocError(true)
            }}
          >
            {t(lang, 'continue')}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
