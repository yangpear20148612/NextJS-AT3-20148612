import axios from "axios";

const api = axios.create({
  baseURL: "/api/proxy",
  withCredentials: true,
  headers: {
    Accept: "application/json",
  },
});

export default api;
