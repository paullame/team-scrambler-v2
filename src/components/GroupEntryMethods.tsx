import { useRef, useState } from "react";
import { ClipboardPaste, Keyboard, Plus, UploadCloud } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { CsvDropZone } from "./CsvDropZone.tsx";

type EntryMethod = "type" | "paste" | "import";

interface Props {
  /** Adds participants by name; returns how many were added and which were skipped as duplicates. */
  onAdd: (names: string[]) => { added: number; skipped: string[] };
  /** Called with the raw CSV text once a file is successfully read. */
  onLoadCsv: (csvText: string, fileName: string) => void;
  disabled?: boolean;
}

const methods: { id: EntryMethod; label: string; icon: LucideIcon }[] = [
  { id: "type", label: "Type", icon: Keyboard },
  { id: "paste", label: "Paste", icon: ClipboardPaste },
  { id: "import", label: "Import CSV", icon: UploadCloud },
];

function describeResult(result: { added: number; skipped: string[] }): string | undefined {
  if (result.skipped.length === 0) return result.added > 1 ? `Added ${result.added} people.` : undefined;
  const noun = result.skipped.length === 1 ? "duplicate" : "duplicates";
  return `Added ${result.added} · skipped ${result.skipped.length} ${noun}: ${result.skipped.join(", ")}`;
}

export function GroupEntryMethods({ onAdd, onLoadCsv, disabled = false }: Props) {
  const [method, setMethod] = useState<EntryMethod>("type");
  const [name, setName] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [feedback, setFeedback] = useState<string>();
  const inputRef = useRef<HTMLInputElement>(null);

  function submitName() {
    const trimmed = name.trim();
    if (!trimmed) return;
    const result = onAdd([trimmed]);
    setName("");
    setFeedback(describeResult(result));
    inputRef.current?.focus();
  }

  function submitPaste() {
    const names = pasteText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    if (names.length === 0) return;
    const result = onAdd(names);
    setPasteText("");
    setFeedback(describeResult(result));
  }

  return (
    <fieldset className="entry-methods" disabled={disabled}>
      <legend className="sr-only">Add people to your group</legend>
      <div className="entry-methods__segments">
        {methods.map(({ id, label, icon: Icon }) => (
          <label key={id} className="entry-method" data-selected={method === id}>
            <input className="entry-method__input" type="radio" name="entry-method" value={id} checked={method === id} onChange={() => setMethod(id)} />
            <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
            <span className="entry-method__label">{label}</span>
          </label>
        ))}
      </div>

      {/* Panels stay mounted so switching methods preserves draft input and never steals focus. */}
      <div id="entry-panel-type" hidden={method !== "type"}>
        <form
          className="quick-add__form"
          onSubmit={(event) => {
            event.preventDefault();
            submitName();
          }}
        >
          <label className="sr-only" htmlFor="quick-add-name">
            Add a person by name
          </label>
          <input
            id="quick-add-name"
            ref={inputRef}
            type="text"
            className="input input-bordered w-full"
            placeholder="Type a name and press Enter"
            autoComplete="off"
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={!name.trim()}>
            <Plus className="size-4" aria-hidden="true" /> Add
          </button>
        </form>
      </div>

      <div id="entry-panel-paste" hidden={method !== "paste"}>
        <div className="quick-add__paste">
          <label className="field-description" htmlFor="quick-add-paste-text">
            One name per line — empty lines are ignored.
          </label>
          <textarea
            id="quick-add-paste-text"
            className="textarea textarea-bordered w-full"
            rows={5}
            placeholder={"Alice\nBob\nCharlie"}
            value={pasteText}
            onChange={(event) => setPasteText(event.target.value)}
          />
          <div className="quick-add__paste-actions">
            <button type="button" className="btn btn-sm btn-primary" onClick={submitPaste} disabled={!pasteText.trim()}>
              Add names
            </button>
          </div>
        </div>
      </div>

      <div id="entry-panel-import" hidden={method !== "import"}>
        <CsvDropZone compact onLoad={onLoadCsv} />
      </div>

      {feedback && (
        <p className="field-description" role="status">
          {feedback}
        </p>
      )}
    </fieldset>
  );
}
