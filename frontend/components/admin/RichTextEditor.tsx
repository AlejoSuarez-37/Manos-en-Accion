"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface RichTextEditorProps {
  id: string;
  value: string;
  onChange: (html: string) => void;
  disabled?: boolean;
}

interface ToolbarAction {
  label: string;
  command: string;
  argument?: string;
  icon: ReactNode;
}

const actions: ToolbarAction[] = [
  {
    label: "Negrita",
    command: "bold",
    icon: <span className="font-serif text-sm font-bold">B</span>,
  },
  {
    label: "Cursiva",
    command: "italic",
    icon: <span className="font-serif text-sm italic">I</span>,
  },
  {
    label: "Subtítulo",
    command: "formatBlock",
    argument: "h3",
    icon: <span className="text-xs font-semibold">H3</span>,
  },
  {
    label: "Párrafo",
    command: "formatBlock",
    argument: "p",
    icon: <span className="text-xs font-semibold">P</span>,
  },
  {
    label: "Lista con viñetas",
    command: "insertUnorderedList",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="h-4 w-4"
      >
        <path d="M9 6h12M9 12h12M9 18h12" />
        <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
        <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
        <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: "Lista numerada",
    command: "insertOrderedList",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="h-4 w-4"
      >
        <path d="M10 6h11M10 12h11M10 18h11" />
        <path d="M4 6h1v2M4 12h1v4M4 18h1" />
      </svg>
    ),
  },
];

export default function RichTextEditor({
  id,
  value,
  onChange,
  disabled = false,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    if (editor.innerHTML !== value) {
      editor.innerHTML = value;
    }
  }, [value]);

  function emitChange() {
    const editor = editorRef.current;
    if (!editor) return;
    onChange(editor.innerHTML);
  }

  function runAction(action: ToolbarAction) {
    if (disabled) return;
    const editor = editorRef.current;
    if (!editor) return;

    editor.focus();
    document.execCommand(action.command, false, action.argument);
    emitChange();
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white">
      <div
        role="toolbar"
        aria-label="Formato del cuerpo"
        className="flex flex-wrap items-center gap-1 border-b border-line bg-tint/40 px-2 py-1.5"
      >
        {actions.map((action) => (
          <button
            key={action.label}
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runAction(action)}
            disabled={disabled}
            aria-label={action.label}
            title={action.label}
            className="inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-foreground transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {action.icon}
          </button>
        ))}
      </div>

      <div
        id={id}
        ref={editorRef}
        contentEditable={!disabled}
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Cuerpo de la noticia"
        onInput={emitChange}
        className="h-64 w-full overflow-y-auto px-4 py-3 text-sm leading-relaxed text-foreground outline-none [&_a]:text-brand-blue [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-line [&_blockquote]:pl-3 [&_h3]:mt-3 [&_h3]:font-serif [&_h3]:text-lg [&_h3]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ol_li]:list-decimal [&_p]:my-1"
      />
    </div>
  );
}
