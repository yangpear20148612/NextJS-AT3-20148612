import api from "../../lib/api";

export default async function listAllTasks() {
  const response = await api.get("/tasks");
  const tasks = response.data;

  if (Array.isArray(tasks)) {
    return tasks;
  }

  if (Array.isArray(tasks?.data)) {
    return tasks.data;
  }

  throw new Error("The tasks endpoint returned an unexpected response format.");
}