export const TASK_STATUS_OPTIONS = [
  { value: "todo", label: "To do" },
  { value: "in_progress", label: "In progress" },
  { value: "done", label: "Done" },
];

export function normalizeTaskStatus(taskOrStatus) {
  const isTask =
    taskOrStatus !== null &&
    typeof taskOrStatus === "object" &&
    !Array.isArray(taskOrStatus);

  if (isTask && (taskOrStatus.completed === true || taskOrStatus.is_completed === true)) {
    return "done";
  }

  const rawStatus = isTask
    ? taskOrStatus.status || taskOrStatus.state
    : taskOrStatus;
  const status = String(rawStatus || "todo")
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, "_");

  if (["done", "completed", "complete", "closed"].includes(status)) {
    return "done";
  }

  if (
    ["in_progress", "inprogress", "doing", "active", "started"].includes(status)
  ) {
    return "in_progress";
  }

  return "todo";
}
