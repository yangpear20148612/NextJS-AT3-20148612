import api from "../../lib/api";

export default async function listAllAttachments() {
  const response = await api.get("/attachments");
  const attachments = response.data;

  if (Array.isArray(attachments)) {
    return attachments;
  }

  if (Array.isArray(attachments?.data)) {
    return attachments.data;
  }

  if (Array.isArray(attachments?.attachments)) {
    return attachments.attachments;
  }

  throw new Error(
    "The attachments endpoint returned an unexpected response format.",
  );
}