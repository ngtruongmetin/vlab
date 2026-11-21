import { CaretDown } from "@phosphor-icons/react"

type Option = { value: string | number; label: string }
type SelectorProps = { label: string; value: string | number | ""; options: Option[]; onChange: (value: string) => void; placeholder?: string; disabled?: boolean; required?: boolean }

export function Selector({ label, value, options, onChange, placeholder = "Chọn một mục", disabled, required }: SelectorProps) {
  return <label>{label}<span className="field-select"><select value={value} required={required} disabled={disabled} onChange={(event) => onChange(event.target.value)}><option value="">{placeholder}</option>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select><CaretDown size={17} weight="bold" /></span></label>
}
