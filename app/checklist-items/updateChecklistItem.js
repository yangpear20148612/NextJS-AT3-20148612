import api from "../../lib/api";

export default async function updateChecklistItem(item, completed) {
  if (!item?.id || !item?.task_id || typeof item.label !== "string") {
    throw new Error("Cannot update a checklist item with incomplete details.");
  }

  const payload = {
    task_id: item.task_id,
    label: item.label,
    completed: Boolean(completed),
  };

  return api.put(
    `/checklist-items/${encodeURIComponent(item.id)}`,
    payload,
  );
}