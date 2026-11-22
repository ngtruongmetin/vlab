import { CaretDown, MagnifyingGlass } from "@phosphor-icons/react"
import { useEffect, useMemo, useRef, useState } from "react"

type Option = { value: string | number; label: string }
type SelectorProps = {
  label: string
  value: string | number | ""
  options: Option[]
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  required?: boolean
  searchable?: boolean
}

export function Selector({
  label,
  value,
  options,
  onChange,
  placeholder = "Chọn một mục",
  disabled,
  required,
  searchable,
}: SelectorProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const selected = options.find(
    (option) => String(option.value) === String(value)
  )
  const filtered = useMemo(() => {
    const keyword = query.trim().toLocaleLowerCase("vi")
    return keyword
      ? options.filter((option) =>
          option.label.toLocaleLowerCase("vi").includes(keyword)
        )
      : options
  }, [options, query])
  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", close)
    return () => document.removeEventListener("mousedown", close)
  }, [])
  useEffect(() => {
    if (!open) setQuery("")
    setActive(0)
  }, [open])
  const pick = (option: Option) => {
    onChange(String(option.value))
    setOpen(false)
  }
  const keyDown = (event: React.KeyboardEvent) => {
    if (!open && ["Enter", " ", "ArrowDown"].includes(event.key)) {
      event.preventDefault()
      setOpen(true)
      return
    }
    if (!open) return
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setActive((index) => Math.min(index + 1, filtered.length - 1))
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      setActive((index) => Math.max(index - 1, 0))
    } else if (event.key === "Enter") {
      event.preventDefault()
      if (filtered[active]) pick(filtered[active])
    } else if (event.key === "Escape") {
      event.preventDefault()
      setOpen(false)
    }
  }
  const useSearch = searchable ?? options.length > 8
  return (
    <label className="selector-label">
      {label}
      {required && <span aria-hidden="true"> *</span>}
      <div ref={root} className={"selector-root " + (open ? "open" : "")}>
        <button
          type="button"
          className="selector-trigger"
          aria-haspopup="listbox"
          aria-expanded={open}
          disabled={disabled}
          onClick={() => setOpen((current) => !current)}
          onKeyDown={keyDown}
        >
          <span className={selected ? "" : "selector-placeholder"}>
            {selected?.label || placeholder}
          </span>
          <CaretDown size={17} weight="bold" />
        </button>
        {open && (
          <div className="selector-popover" role="listbox">
            {useSearch && (
              <div className="selector-search">
                <MagnifyingGlass size={17} />
                <input
                  autoFocus
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value)
                    setActive(0)
                  }}
                  onKeyDown={keyDown}
                  placeholder="Tìm lựa chọn"
                />
              </div>
            )}
            <div className="selector-options">
              {filtered.length ? (
                filtered.map((option, index) => (
                  <button
                    type="button"
                    role="option"
                    aria-selected={String(option.value) === String(value)}
                    key={option.value}
                    className={index === active ? "active" : ""}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => pick(option)}
                  >
                    {option.label}
                  </button>
                ))
              ) : (
                <p>Không có lựa chọn phù hợp.</p>
              )}
            </div>
          </div>
        )}
      </div>
      {required && (
        <input
          className="sr-only"
          tabIndex={-1}
          required
          value={value}
          onChange={() => {}}
        />
      )}
    </label>
  )
}
