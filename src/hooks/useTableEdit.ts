import { useState } from "react";
import type { Participant } from "../types.ts";

/**
 * Manages inline edit state for the people table.
 * Calls `onChange` with the updated full list whenever a commit or delete
 * operation succeeds. New participants come from the quick-add bar above
 * the table, not from this hook.
 */
export function useTableEdit(people: Participant[], onChange: (people: Participant[]) => void) {
  const [editId, setEditId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Participant | null>(null);

  // ── Edit ──────────────────────────────────────────────────────────────

  function startEdit(person: Participant) {
    setEditId(person.id);
    setEditDraft(structuredClone(person));
  }

  function cancelEdit() {
    setEditId(null);
    setEditDraft(null);
  }

  function commitEdit() {
    if (!editDraft) return;
    onChange(people.map((p) => (p.id === editDraft.id ? editDraft : p)));
    cancelEdit();
  }

  function setDraftField(key: string, value: string) {
    setEditDraft((d) => (d ? (key === "displayName" ? { ...d, displayName: value } : { ...d, criteria: { ...d.criteria, [key]: value } }) : d));
  }

  // ── Delete ────────────────────────────────────────────────────────────

  function deletePerson(id: string) {
    if (editId === id) cancelEdit();
    onChange(people.filter((p) => p.id !== id));
  }

  return {
    editId,
    editDraft,
    startEdit,
    cancelEdit,
    commitEdit,
    setDraftField,
    deletePerson,
  };
}
