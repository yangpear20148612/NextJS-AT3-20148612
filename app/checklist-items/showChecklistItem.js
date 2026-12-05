import api from "../../lib/api";

export default async function showChecklistItem(itemId) {
  if (!itemId) {
    throw new Error("A checklist item ID is required.");
  }

  const response = await api.get(
    `/checklist-items/${encodeURIComponent(itemId)}`,
  );
  const item = response.data?.data ?? response.data;

  if (!item || typeof item !== "object" || Array.isArray(item)) {
    throw new Error(
      "The checklist item endpoint returned an unexpected response format.",
    );
  }

  return item;
}