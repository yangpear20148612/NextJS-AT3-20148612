import api from "../../lib/api";

export default async function deleteChecklistItem(itemId) {
  if (!itemId) {
    throw new Error("Cannot delete a checklist item without its ID.");
  }

  return api.delete(`/checklist-items/${encodeURIComponent(itemId)}`);
}