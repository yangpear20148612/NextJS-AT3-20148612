import api from "../../lib/api";

export default async function showComment(commentId) {
  if (!commentId) {
    throw new Error("A comment ID is required.");
  }

  const response = await api.get(
    `/comments/${encodeURIComponent(commentId)}`,
  );
  const comment = response.data?.data ?? response.data;

  if (!comment || typeof comment !== "object" || Array.isArray(comment)) {
    throw new Error("The comment endpoint returned an unexpected response format.");
  }

  return comment;
}