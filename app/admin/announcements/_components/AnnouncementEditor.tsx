"use client";

import * as React from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Bold,
  Heading3,
  Highlighter,
  Italic,
  Link2,
  List,
  ListOrdered,
  Mail,
  MousePointerClick,
  UserPlus,
} from "lucide-react";
import {
  CtaButtonExtension,
  type CtaButtonAlign,
  type CtaButtonEditPayload,
  type CtaButtonStyle,
} from "./CtaButtonExtension";

interface AnnouncementEditorProps {
  value: string;
  onChange: (html: string) => void;
}

export function AnnouncementEditor({
  value,
  onChange,
}: AnnouncementEditorProps) {
  const isInternalUpdate = React.useRef(false);

  // Inline Button Builder modal state
  const [btnModalOpen, setBtnModalOpen] = React.useState(false);
  const [editingPos, setEditingPos] = React.useState<number | null>(null);
  const [btnLabel, setBtnLabel] = React.useState("");
  const [btnUrl, setBtnUrl] = React.useState("https://lms.tradingedgefx.com");
  const [btnStyle, setBtnStyle] = React.useState<CtaButtonStyle>("primary");
  const [btnAlign, setBtnAlign] = React.useState<CtaButtonAlign>("center");

  const handleOpenEditButton = React.useCallback(
    (payload: CtaButtonEditPayload) => {
      setEditingPos(payload.pos);
      setBtnLabel(payload.attrs.label);
      setBtnUrl(payload.attrs.url);
      setBtnStyle(payload.attrs.style);
      setBtnAlign(payload.attrs.align);
      setBtnModalOpen(true);
    },
    []
  );

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      CtaButtonExtension.configure({
        onEditButton: handleOpenEditButton,
      }),
    ],
    immediatelyRender: false,
    content: value || "<p></p>",
    editorProps: {
      attributes: {
        class:
          "min-h-[260px] p-4 focus:outline-none prose prose-sm dark:prose-invert max-w-none text-sm leading-relaxed",
      },
    },
    onUpdate: ({ editor }) => {
      isInternalUpdate.current = true;
      onChange(editor.getHTML());
    },
  });

  // Sync external changes into editor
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
      <div className="min-h-[300px] rounded-lg border border-border bg-muted/20 animate-pulse" />
    );
  }

  const handleInsertLink = () => {
    const url = window.prompt("Enter URL (e.g. https://tradingedgefx.com):");
    if (!url || !url.trim()) return;
    const trimmedUrl = url.trim();
    const { from, to } = editor.state.selection;
    const selectedText = editor.state.doc.textBetween(from, to, " ");
    const label =
      selectedText ||
      window.prompt("Enter link text:", trimmedUrl) ||
      trimmedUrl;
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
    editor.chain().focus().insertContent(`<mark>${text}</mark> `).run();
  };

  const handleInsertVariable = (tag: string) => {
    editor.chain().focus().insertContent(tag).run();
  };

  const handleOpenAddButton = () => {
    setEditingPos(null);
    setBtnLabel("");
    setBtnUrl("https://lms.tradingedgefx.com");
    setBtnStyle("primary");
    setBtnAlign("center");
    setBtnModalOpen(true);
  };

  const handleSaveButtonBlock = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = btnLabel.trim();
    const cleanUrl = btnUrl.trim();

    if (!cleanLabel) {
      toast.error("Please enter Button Text");
      return;
    }

    if (!/^https?:\/\//i.test(cleanUrl)) {
      toast.error("Button URL must start with https:// or http://");
      return;
    }

    if (editingPos !== null) {
      const { state, view } = editor;
      const tr = state.tr.setNodeMarkup(editingPos, undefined, {
        label: cleanLabel,
        url: cleanUrl,
        style: btnStyle,
        align: btnAlign,
      });
      view.dispatch(tr);
      toast.success("Button updated");
    } else {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "ctaButton",
          attrs: {
            label: cleanLabel,
            url: cleanUrl,
            style: btnStyle,
            align: btnAlign,
          },
        })
        .run();
    }

    setBtnModalOpen(false);
    setEditingPos(null);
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
        {/* Formatting Toolbar + Add Button */}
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

          <div className="ml-auto">
            <Button
              type="button"
              size="sm"
              variant="default"
              onClick={handleOpenAddButton}
              className="h-8 px-3 text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <MousePointerClick className="w-3.5 h-3.5" />
              + Add Button
            </Button>
          </div>
        </div>

        {/* Editor Content */}
        <EditorContent editor={editor} />
      </div>

      {/* Inline Button Builder Modal */}
      <Dialog open={btnModalOpen} onOpenChange={setBtnModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingPos !== null ? "Edit CTA Button" : "Add CTA Button"}
            </DialogTitle>
            <DialogDescription>
              Configure your email button. You can move, edit, or delete it
              anytime inside the message body.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveButtonBlock} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label htmlFor="cta-btn-label">Button Text</Label>
              <Input
                id="cta-btn-label"
                placeholder="e.g. Join Live Session"
                value={btnLabel}
                onChange={(e) => setBtnLabel(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cta-btn-url">Button URL</Label>
              <Input
                id="cta-btn-url"
                type="url"
                placeholder="https://lms.tradingedgefx.com/..."
                value={btnUrl}
                onChange={(e) => setBtnUrl(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Button Style</Label>
                <Select
                  value={btnStyle}
                  onValueChange={(val) => setBtnStyle(val as CtaButtonStyle)}
                >
                  <SelectTrigger className="cursor-pointer">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="primary" className="cursor-pointer">
                      Primary Brand
                    </SelectItem>
                    <SelectItem value="dark" className="cursor-pointer">
                      Dark
                    </SelectItem>
                    <SelectItem value="outline" className="cursor-pointer">
                      Outline
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Alignment</Label>
                <Select
                  value={btnAlign}
                  onValueChange={(val) => setBtnAlign(val as CtaButtonAlign)}
                >
                  <SelectTrigger className="cursor-pointer">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="left" className="cursor-pointer">
                      Left
                    </SelectItem>
                    <SelectItem value="center" className="cursor-pointer">
                      Center
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setBtnModalOpen(false)}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button type="submit" className="cursor-pointer">
                {editingPos !== null ? "Update Button" : "Insert Button"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
