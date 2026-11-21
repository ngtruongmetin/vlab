import { FileArrowUp, FileText } from "@phosphor-icons/react"

type FilePickerProps = {
  accept: string
  file: File | null
  onChange: (file: File | null) => void
  label: string
  hint: string
}

export function FilePicker({ accept, file, onChange, label, hint }: FilePickerProps) {
  const inputId = `file-picker-${label.replace(/[^a-z0-9]/gi, "-").toLowerCase()}`
  return <div className="file-picker">
    <input id={inputId} type="file" accept={accept} onChange={(event) => onChange(event.target.files?.[0] || null)} />
    <div className="flex items-start gap-3"><FileText className="mt-0.5 shrink-0 text-moss" size={22} /><span className="grid gap-1"><strong className="text-sm text-ink">{file ? file.name : "Chưa chọn tệp"}</strong><small>{hint}</small></span></div>
    <label htmlFor={inputId} className="button-secondary w-fit cursor-pointer"><FileArrowUp size={18} />{label}</label>
  </div>
}
