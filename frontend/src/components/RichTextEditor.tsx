import { RichTextEditor as MantineEditor } from "@mantine/tiptap"
import Color from "@tiptap/extension-color"
import Link from "@tiptap/extension-link"
import TextAlign from "@tiptap/extension-text-align"
import { TextStyle } from "@tiptap/extension-text-style"
import Underline from "@tiptap/extension-underline"
import StarterKit from "@tiptap/starter-kit"
import { useEditor } from "@tiptap/react"
import { useEffect } from "react"

export function RichTextEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const editor = useEditor({ extensions: [StarterKit, Underline, TextStyle, Color, Link.configure({ openOnClick: false }), TextAlign.configure({ types: ["heading", "paragraph"] })], content: value, onUpdate: ({ editor: next }) => onChange(next.getHTML()) })
  useEffect(() => { if (editor && value !== editor.getHTML()) editor.commands.setContent(value, { emitUpdate: false }) }, [editor, value])
  if (!editor) return <div className="editor-loading" />
  return <MantineEditor editor={editor} className="lesson-rich-editor" labels={{ boldControlLabel: "In đậm", italicControlLabel: "In nghiêng", underlineControlLabel: "Gạch chân", linkControlLabel: "Liên kết", undoControlLabel: "Hoàn tác", redoControlLabel: "Làm lại" }}>
    <MantineEditor.Toolbar sticky stickyOffset={12}>
      <MantineEditor.ControlsGroup><MantineEditor.H2 /><MantineEditor.H3 /></MantineEditor.ControlsGroup>
      <MantineEditor.ControlsGroup><MantineEditor.Bold /><MantineEditor.Italic /><MantineEditor.Underline /><MantineEditor.Strikethrough /><MantineEditor.ClearFormatting /></MantineEditor.ControlsGroup>
      <MantineEditor.ControlsGroup><MantineEditor.BulletList /><MantineEditor.OrderedList /><MantineEditor.Blockquote /></MantineEditor.ControlsGroup>
      <MantineEditor.ControlsGroup><MantineEditor.Link /><MantineEditor.Unlink /></MantineEditor.ControlsGroup>
      <MantineEditor.ControlsGroup><MantineEditor.AlignLeft /><MantineEditor.AlignCenter /><MantineEditor.AlignRight /></MantineEditor.ControlsGroup>
      <MantineEditor.ControlsGroup><MantineEditor.Undo /><MantineEditor.Redo /></MantineEditor.ControlsGroup>
    </MantineEditor.Toolbar>
    <MantineEditor.Content />
  </MantineEditor>
}
