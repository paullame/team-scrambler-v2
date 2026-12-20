import { X } from "lucide-react";

interface Props {
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
}

export function UndoToast({ message, onUndo, onDismiss }: Props) {
  return (
    <div className="undo-toast" role="status">
      <span className="undo-toast__message">{message}</span>
      <button type="button" className="btn btn-sm btn-primary" onClick={onUndo}>
        Undo
      </button>
      <button type="button" className="undo-toast__dismiss" aria-label="Dismiss undo offer" onClick={onDismiss}>
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
