import { CaretDown, MagnifyingGlass } from "@phosphor-icons/react"
import { useEffect, useMemo, useRef, useState } from "react"

type Option = { value: number; label: string }

export function MultiSelector({ label, values, options, onChange, placeholder }: {
  label: string
  values: number[]
  options: Option[]
  onChange: (values: number[]) => void
  placeholder: string
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const root = useRef<HTMLDivElement>(null)
  const selected = useMemo(() => options.filter((option) => values.includes(option.value)), [options, values])
  const filtered = useMemo(() => {
    const search = query.trim().toLocaleLowerCase("vi")
    return search ? options.filter((option) => option.label.toLocaleLowerCase("vi").includes(search)) : options
  }, [options, query])

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", close)
    return () => document.removeEventListener("mousedown", close)
  }, [])

  const toggle = (id: number) => onChange(values.includes(id) ? values.filter((value) => value !== id) : [...values, id])

  return <div className="multi-selector">
    <span className="multi-selector-label">{label}</span>
    <div className="multi-selector-root" ref={root}>
      <button type="button" className="selector-trigger" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span className={selected.length ? "multi-selector-value" : "selector-placeholder"}>
          {selected.length ? selected.map((option) => option.label).join(", ") : placeholder}
        </span>
        <CaretDown size={17} weight="bold" />
      </button>
      {open && <div className="multi-selector-popover">
        <label className="multi-selector-search"><MagnifyingGlass size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm danh mục" /></label>
        <div className="multi-selector-options" role="group" aria-label={label}>
          {filtered.length ? filtered.map((option) => <label className="multi-selector-option" key={option.value}>
            <input type="checkbox" checked={values.includes(option.value)} onChange={() => toggle(option.value)} />
            <span>{option.label}</span>
          </label>) : <p>Không có danh mục phù hợp.</p>}
        </div>
      </div>}
    </div>
  </div>
}
