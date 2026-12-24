import { useMemo, useState } from 'react'
import { t } from '@/config/i18n'
import { filterCountries } from '@/config/countries'
import { Input } from '@/components/ui/input'
import type { Lang } from '@/types/kyc'

export function SearchList({
  id,
  lang,
  value,
  onChange,
  invalid,
}: {
  id: string
  lang: Lang
  value: string
  onChange: (value: string) => void
  invalid?: boolean
}) {
  const [query, setQuery] = useState(value)
  const [open, setOpen] = useState(false)
  const matches = useMemo(() => filterCountries(query).slice(0, 8), [query])

  return (
    <div className="relative">
      <Input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-invalid={invalid}
        autoComplete="off"
        value={query}
        onChange={(event) => {
          const next = event.target.value
          setQuery(next)
          setOpen(true)
          onChange(next)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
      />
      {open ? (
        <ul
          id={`${id}-list`}
          role="listbox"
          className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-lg border bg-popover p-1 shadow-md"
        >
          {matches.length === 0 ? (
            <li className="px-2 py-1.5 text-xs text-muted-foreground">{t(lang, 'noMatches')}</li>
          ) : (
            matches.map((name) => (
              <li key={name} role="option" aria-selected={name === value}>
                <button
                  type="button"
                  className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setQuery(name)
                    onChange(name)
                    setOpen(false)
                  }}
                >
                  {name}
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  )
}
