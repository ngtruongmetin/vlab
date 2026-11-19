import { LinkSimple, ListBullets, ListNumbers, TextB, TextItalic } from "@phosphor-icons/react"
import Link from "@tiptap/extension-link"
import StarterKit from "@tiptap/starter-kit"
import { EditorContent, useEditor } from "@tiptap/react"
import { useEffect, type ReactNode } from "react"

export function RichTextEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const editor = useEditor({ extensions: [StarterKit, Link.configure({ openOnClick: false })], content: value, onUpdate: ({ editor: next }) => onChange(next.getHTML()) })
  useEffect(() => { if (editor && value !== editor.getHTML()) editor.commands.setContent(value, { emitUpdate: false }) }, [editor, value])
  if (!editor) return <div className="editor-loading" />
  const button = (label: string, active: boolean, action: () => void, icon: ReactNode) => <button type="button" title={label} aria-label={label} className={`editor-button ${active ? "editor-button-active" : ""}`} onClick={action}>{icon}</button>
  return <div className="editor-shell"><div className="editor-toolbar">{button("In đậm", editor.isActive("bold"), () => editor.chain().focus().toggleBold().run(), <TextB size={18} />)}{button("In nghiêng", editor.isActive("italic"), () => editor.chain().focus().toggleItalic().run(), <TextItalic size={18} />)}{button("Danh sách", editor.isActive("bulletList"), () => editor.chain().focus().toggleBulletList().run(), <ListBullets size={18} />)}{button("Danh sách số", editor.isActive("orderedList"), () => editor.chain().focus().toggleOrderedList().run(), <ListNumbers size={18} />)}{button("Thêm liên kết", editor.isActive("link"), () => { const href = window.prompt("Dán đường dẫn liên kết")?.trim(); if (href) editor.chain().focus().setLink({ href }).run() }, <LinkSimple size={18} />)}</div><EditorContent editor={editor} /></div>
}
