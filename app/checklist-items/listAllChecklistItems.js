import api from "../../lib/api";

export default async function listAllChecklistItems() {
  const response = await api.get("/checklist-items");
  const items = response.data;

  if (Array.isArray(items)) {
    return items;
  }

  if (Array.isArray(items?.data)) {
    return items.data;
  }

  throw new Error(
    "The checklist items endpoint returned an unexpected response format.",
  );
}