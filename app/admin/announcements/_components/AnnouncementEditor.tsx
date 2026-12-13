"use client";

import * as React from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { Button } from "@/components/ui/button";
import {
  Bold,
  Heading3,
  Highlighter,
  Italic,
  Link2,
  List,
  ListOrdered,
  Mail,
  UserPlus,
} from "lucide-react";

interface AnnouncementEditorProps {
  value: string;
  onChange: (html: string) => void;
}

export function AnnouncementEditor({
  value,
  onChange,
}: AnnouncementEditorProps) {
  const isInternalUpdate = React.useRef(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    immediatelyRender: false,
    content: value || "<p></p>",
    editorProps: {
      attributes: {
        class:
          "min-h-[240px] p-4 focus:outline-none prose prose-sm dark:prose-invert max-w-none text-sm leading-relaxed",
      },
    },
    onUpdate: ({ editor }) => {
      isInternalUpdate.current = true;
      onChange(editor.getHTML());
    },
  });

  // Sync external preset changes into editor
  React.useEffect(() => {
    if (!editor) return;
    if (isInternalUpdate.current) {
      isInternalUpdate.current = false;
      return;
    }
    const currentHtml = editor.getHTML();
    if (value !== currentHtml) {
      editor.commands.setContent(value || "<p></p>");
    }
  }, [value, editor]);

  if (!editor) {
    return (
      <div className="min-h-[280px] rounded-lg border border-border bg-muted/20 animate-pulse" />
    );
  }

  const handleInsertLink = () => {
    const url = window.prompt("Enter URL (e.g. https://tradingedgefx.com):");
    if (!url || !url.trim()) return;
    const trimmedUrl = url.trim();
    const { from, to } = editor.state.selection;
    const selectedText = editor.state.doc.textBetween(from, to, " ");
    const label = selectedText || window.prompt("Enter link text:", trimmedUrl) || trimmedUrl;
    editor
      .chain()
      .focus()
      .insertContent(`<a href="${trimmedUrl}">${label}</a> `)
      .run();
  };

  const handleInsertHighlight = () => {
    const { from, to } = editor.state.selection;
    const selectedText = editor.state.doc.textBetween(from, to, " ");
    const text =
      selectedText || window.prompt("Enter text to highlight:") || "";
    if (!text.trim()) return;
    editor
      .chain()
      .focus()
      .insertContent(`<mark>${text}</mark> `)
      .run();
  };

  const handleInsertVariable = (tag: string) => {
    editor.chain().focus().insertContent(tag).run();
  };

  return (
    <div className="space-y-2">
      {/* Click-to-Insert Variable Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/25 px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => handleInsertVariable("{{name}}")}
            className="h-7 px-2.5 text-xs font-medium gap-1.5 cursor-pointer bg-primary/15 text-primary hover:bg-primary/25 border border-primary/25"
          >
            <UserPlus className="w-3.5 h-3.5" />+ Student Name
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => handleInsertVariable("{{email}}")}
            className="h-7 px-2.5 text-xs font-medium gap-1.5 cursor-pointer bg-primary/15 text-primary hover:bg-primary/25 border border-primary/25"
          >
            <Mail className="w-3.5 h-3.5" />+ Student Email
          </Button>
        </div>
        <span className="text-[11px] text-muted-foreground">
          Click a tag to insert each student&apos;s real details automatically.
        </span>
      </div>

      <div className="w-full rounded-lg border border-border overflow-hidden bg-background">
        {/* Formatting Toolbar */}
        <div className="flex flex-wrap items-center gap-1 p-2 border-b border-border bg-muted/40">
        <Button
          type="button"
          size="sm"
          variant={editor.isActive("bold") ? "default" : "ghost"}
          onClick={() => editor.chain().focus().toggleBold().run()}
          className="h-8 w-8 p-0 cursor-pointer"
          title="Bold"
        >
          <Bold className="w-4 h-4" />
        </Button>

        <Button
          type="button"
          size="sm"
          variant={editor.isActive("italic") ? "default" : "ghost"}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className="h-8 w-8 p-0 cursor-pointer"
          title="Italic"
        >
          <Italic className="w-4 h-4" />
        </Button>

        <Button
          type="button"
          size="sm"
          variant={
            editor.isActive("heading", { level: 3 }) ? "default" : "ghost"
          }
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 3 }).run()
          }
          className="h-8 w-8 p-0 cursor-pointer"
          title="Heading"
        >
          <Heading3 className="w-4 h-4" />
        </Button>

        <div className="w-px h-5 bg-border mx-1" />

        <Button
          type="button"
          size="sm"
          variant={editor.isActive("bulletList") ? "default" : "ghost"}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className="h-8 w-8 p-0 cursor-pointer"
          title="Bullet List"
        >
          <List className="w-4 h-4" />
        </Button>

        <Button
          type="button"
          size="sm"
          variant={editor.isActive("orderedList") ? "default" : "ghost"}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className="h-8 w-8 p-0 cursor-pointer"
          title="Numbered List"
        >
          <ListOrdered className="w-4 h-4" />
        </Button>

        <div className="w-px h-5 bg-border mx-1" />

        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={handleInsertLink}
          className="h-8 w-8 p-0 cursor-pointer"
          title="Insert Link"
        >
          <Link2 className="w-4 h-4" />
        </Button>

        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={handleInsertHighlight}
          className="h-8 w-8 p-0 cursor-pointer"
          title="Highlight Text"
        >
          <Highlighter className="w-4 h-4" />
        </Button>
      </div>

      {/* Editor Content */}
      <EditorContent editor={editor} />
      </div>
    </div>
  );
}
