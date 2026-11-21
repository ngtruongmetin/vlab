import { LinkSimple, ListBullets, ListNumbers, TextB, TextItalic } from "@phosphor-icons/react"
import Link from "@tiptap/extension-link"
import StarterKit from "@tiptap/starter-kit"
import { EditorContent, useEditor } from "@tiptap/react"
import { useEffect, useState, type ReactNode } from "react"

export function RichTextEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const editor = useEditor({ extensions: [StarterKit, Link.configure({ openOnClick: false })], content: value, onUpdate: ({ editor: next }) => onChange(next.getHTML()) })
  const [linkEditorOpen, setLinkEditorOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState("")
  useEffect(() => { if (editor && value !== editor.getHTML()) editor.commands.setContent(value, { emitUpdate: false }) }, [editor, value])
  if (!editor) return <div className="editor-loading" />
  const button = (label: string, active: boolean, action: () => void, icon: ReactNode) => <button type="button" title={label} aria-label={label} className={`editor-button ${active ? "editor-button-active" : ""}`} onClick={action}>{icon}</button>
  const applyLink = () => { const href = linkUrl.trim(); if (!href) return; editor.chain().focus().setLink({ href }).run(); setLinkUrl(""); setLinkEditorOpen(false) }
  return <div className="editor-shell"><div className="editor-toolbar">{button("In đậm", editor.isActive("bold"), () => editor.chain().focus().toggleBold().run(), <TextB size={18} />)}{button("In nghiêng", editor.isActive("italic"), () => editor.chain().focus().toggleItalic().run(), <TextItalic size={18} />)}{button("Danh sách", editor.isActive("bulletList"), () => editor.chain().focus().toggleBulletList().run(), <ListBullets size={18} />)}{button("Danh sách số", editor.isActive("orderedList"), () => editor.chain().focus().toggleOrderedList().run(), <ListNumbers size={18} />)}{button("Thêm liên kết", editor.isActive("link"), () => setLinkEditorOpen((current) => !current), <LinkSimple size={18} />)}</div>{linkEditorOpen && <div className="editor-link-form"><input aria-label="Đường dẫn liên kết" value={linkUrl} onChange={(event) => setLinkUrl(event.target.value)} placeholder="https://..." /><button type="button" className="button-secondary" disabled={!linkUrl.trim()} onClick={applyLink}>Chèn liên kết</button></div>}<EditorContent editor={editor} /></div>
}
