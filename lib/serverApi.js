import "server-only";

export function getUpstreamApiUrl(path) {
  const apiUrl = process.env.API_URL?.trim();
  if (!apiUrl) {
    throw new Error("Missing required server environment variable API_URL.");
  }

  const baseUrl = apiUrl.endsWith("/") ? apiUrl : `${apiUrl}/`;
  return new URL(path.replace(/^\/+/, ""), baseUrl);
}

export function getUpstreamHeaders(token) {
  const workspaceId = process.env.WORKSPACE_ID?.trim();
  const integrationName = process.env.INTEGRATION_NAME?.trim();

  if (!workspaceId || !integrationName) {
    throw new Error(
      "Missing required server environment variables WORKSPACE_ID or INTEGRATION_NAME.",
    );
  }

  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    "Workspaces-Identifier": workspaceId,
    "X-Integration-Name": integrationName,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}
