"use client";

import * as React from "react";
import {
  Node,
  mergeAttributes,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Trash2 } from "lucide-react";

export type CtaButtonStyle = "primary" | "dark" | "outline";
export type CtaButtonAlign = "left" | "center";

export interface CtaButtonAttrs {
  label: string;
  url: string;
  style: CtaButtonStyle;
  align: CtaButtonAlign;
}

export interface CtaButtonEditPayload {
  pos: number;
  attrs: CtaButtonAttrs;
}

function CtaButtonNodeView({
  node,
  getPos,
  editor,
  deleteNode,
  extension,
}: NodeViewProps) {
  const attrs = node.attrs as CtaButtonAttrs;
  const pos = typeof getPos === "function" ? getPos() : undefined;

  const canMoveUp = React.useMemo(() => {
    if (pos === undefined) return false;
    const $pos = editor.state.doc.resolve(pos);
    return $pos.index($pos.depth) > 0;
  }, [editor.state.doc, pos]);

  const canMoveDown = React.useMemo(() => {
    if (pos === undefined) return false;
    const $pos = editor.state.doc.resolve(pos);
    const parent = $pos.parent;
    return $pos.index($pos.depth) < parent.childCount - 1;
  }, [editor.state.doc, pos]);

  const handleMove = (direction: "up" | "down") => {
    if (pos === undefined) return;
    const { state, view } = editor;
    const $pos = state.doc.resolve(pos);
    const index = $pos.index($pos.depth);
    const parent = $pos.parent;

    if (direction === "up" && index > 0) {
      const prevNode = parent.child(index - 1);
      const prevPos = pos - prevNode.nodeSize;
      const tr = state.tr;
      tr.delete(pos, pos + node.nodeSize);
      tr.insert(prevPos, node);
      view.dispatch(tr);
    } else if (direction === "down" && index < parent.childCount - 1) {
      const nextNode = parent.child(index + 1);
      const nextEnd = pos + node.nodeSize + nextNode.nodeSize;
      const tr = state.tr;
      tr.insert(nextEnd, node);
      tr.delete(pos, pos + node.nodeSize);
      view.dispatch(tr);
    }
  };

  const handleEdit = () => {
    if (pos === undefined) return;
    const onEditButton = extension.options.onEditButton as
      | ((payload: CtaButtonEditPayload) => void)
      | undefined;
    if (onEditButton) {
      onEditButton({ pos, attrs });
    }
  };

  const buttonClasses =
    attrs.style === "dark"
      ? "bg-slate-900 text-white border border-slate-700"
      : attrs.style === "outline"
      ? "bg-transparent text-foreground border-2 border-foreground/70"
      : "bg-blue-600 text-white border border-blue-500";

  return (
    <NodeViewWrapper
      as="div"
      className="my-3 rounded-xl border border-border/80 bg-muted/30 p-3 select-none group"
      contentEditable={false}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 pb-2 border-b border-border/60">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          CTA Button Block • {attrs.style} • {attrs.align}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!canMoveUp}
            onClick={() => handleMove("up")}
            title="Move Up"
            className="h-7 w-7 rounded-md border border-border bg-background flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-35 cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!canMoveDown}
            onClick={() => handleMove("down")}
            title="Move Down"
            className="h-7 w-7 rounded-md border border-border bg-background flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-35 cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleEdit}
            title="Edit Button"
            className="h-7 px-2 rounded-md border border-border bg-background flex items-center gap-1 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
          >
            <Pencil className="w-3 h-3" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => deleteNode()}
            title="Remove Button"
            className="h-7 w-7 rounded-md border border-border bg-background flex items-center justify-center text-destructive hover:bg-destructive/10 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div
        className={`flex flex-col ${
          attrs.align === "center" ? "items-center" : "items-start"
        }`}
      >
        <span
          className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-sm font-semibold shadow-sm ${buttonClasses}`}
        >
          {attrs.label || "Button Text"}
        </span>
        <span className="mt-1.5 text-[11px] text-muted-foreground flex items-center gap-1 max-w-full truncate">
          <ExternalLink className="w-3 h-3 shrink-0" />
          <span className="truncate">{attrs.url}</span>
        </span>
      </div>
    </NodeViewWrapper>
  );
}

export const CtaButtonExtension = Node.create<{
  onEditButton?: (payload: CtaButtonEditPayload) => void;
}>({
  name: "ctaButton",
  group: "block",
  atom: true,
  draggable: true,

  addOptions() {
    return {
      onEditButton: undefined,
    };
  },

  addAttributes() {
    return {
      label: {
        default: "Open Portal",
        parseHTML: (el) => el.getAttribute("data-label") || "Open Portal",
        renderHTML: (attrs) => ({ "data-label": attrs.label }),
      },
      url: {
        default: "https://lms.tradingedgefx.com",
        parseHTML: (el) =>
          el.getAttribute("data-url") || "https://lms.tradingedgefx.com",
        renderHTML: (attrs) => ({ "data-url": attrs.url }),
      },
      style: {
        default: "primary",
        parseHTML: (el) =>
          (el.getAttribute("data-style") as CtaButtonStyle) || "primary",
        renderHTML: (attrs) => ({ "data-style": attrs.style }),
      },
      align: {
        default: "center",
        parseHTML: (el) =>
          (el.getAttribute("data-align") as CtaButtonAlign) || "center",
        renderHTML: (attrs) => ({ "data-align": attrs.align }),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-cta-button="true"]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-cta-button": "true" }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(CtaButtonNodeView);
  },
});
