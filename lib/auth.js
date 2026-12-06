import axios from "axios";

export const AUTH_SESSION_KEY = "workspace_logged_in";

export async function login(email, password) {
  const response = await axios.post("/api/auth/login", { email, password });
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(AUTH_SESSION_KEY, "true");
  }
  return response.data;
}

export async function logout() {
  const response = await axios.post("/api/auth/logout");
  if (typeof window !== "undefined") {
    window.sessionStorage.removeItem(AUTH_SESSION_KEY);
  }
  return response.data;
}
