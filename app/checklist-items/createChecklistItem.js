import api from "../../lib/api";

export default async function createChecklistItem(taskId, label) {
  if (!taskId) {
    throw new Error("Cannot create a checklist item without a task ID.");
  }

  if (typeof label !== "string" || !label.trim()) {
    throw new Error("Please enter a checklist item label.");
  }

  return api.post("/checklist-items", {
    task_id: String(taskId),
    label: label.trim(),
    completed: false,
  });
}