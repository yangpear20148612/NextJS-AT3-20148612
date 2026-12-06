import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "../../../../lib/authCookie";
import {
  getUpstreamApiUrl,
  getUpstreamHeaders,
} from "../../../../lib/serverApi";

const collectionMethods = {
  projects: ["GET", "POST"],
  tasks: ["GET", "POST"],
  "checklist-items": ["GET", "POST"],
  milestones: ["GET", "POST"],
  comments: ["GET", "POST"],
  users: ["GET"],
  people: ["GET"],
  library: ["GET"],
  attachments: ["GET", "POST"],
};

const itemResources = new Set(["projects", "tasks", "checklist-items"]);
const itemMethods = ["GET", "PUT", "PATCH", "DELETE"];

function isAllowedEndpoint(segments, method) {
  if (segments.length === 0) {
    return method === "GET";
  }

  if (
    segments.some(
      (segment) =>
        segment === "." ||
        segment === ".." ||
        !/^[A-Za-z0-9._~-]+$/.test(segment),
    )
  ) {
    return false;
  }

  if (segments.length === 1) {
    return (
      Object.prototype.hasOwnProperty.call(collectionMethods, segments[0]) &&
      collectionMethods[segments[0]].includes(method)
    );
  }

  if (segments.length === 2 && segments[0] === "milestones") {
    return method === "GET" || method === "DELETE";
  }

  if (segments.length === 2 && segments[0] === "attachments") {
    return method === "GET" || method === "PUT" || method === "DELETE";
  }

  if (segments.length === 2 && segments[0] === "comments") {
    return method === "GET" || method === "PUT" || method === "DELETE";
  }

  if (segments.length === 2 && itemResources.has(segments[0])) {
    return itemMethods.includes(method);
  }

  if (segments.length === 3 && segments[0] === "comments") {
    return (
      (segments[1] === "projects" || segments[1] === "tasks") &&
      method === "GET"
    );
  }

  return (
    segments.length === 3 &&
    (segments[0] === "tasks" || segments[0] === "milestones") &&
    segments[1] === "projects" &&
    method === "GET"
  );
}

async function proxyRequest(request, context) {
  const { path = [] } = await context.params;
  const method = request.method.toUpperCase();

  if (!isAllowedEndpoint(path, method)) {
    return NextResponse.json(
      { message: "This API endpoint or method is not available." },
      { status: 404 },
    );
  }

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const origin = request.headers.get("origin");
    if (origin && origin !== request.nextUrl.origin) {
      return NextResponse.json(
        { message: "Cross-origin requests are not allowed." },
        { status: 403 },
      );
    }
  }

  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json(
      { message: "Authentication is required." },
      { status: 401 },
    );
  }

  const encodedPath = path.map((segment) => encodeURIComponent(segment)).join("/");

  let body;
  if (["POST", "PUT", "PATCH"].includes(method)) {
    const contentType = request.headers.get("content-type") || "";
    if (contentType.split(";")[0].trim().toLowerCase() !== "application/json") {
      return NextResponse.json(
        { message: "Requests must use application/json." },
        { status: 415 },
      );
    }
    body = await request.text();
  }

  let upstreamUrl;
  let upstreamHeaders;
  try {
    upstreamUrl = getUpstreamApiUrl(encodedPath);
    upstreamUrl.search = request.nextUrl.search;
    upstreamHeaders = getUpstreamHeaders(token);
  } catch (error) {
    console.error("MyJamJar API configuration error.", error.message);
    return NextResponse.json(
      { message: "MyJamJar API configuration is incomplete." },
      { status: 500 },
    );
  }

  try {
    const upstreamResponse = await fetch(upstreamUrl, {
      method,
      headers: upstreamHeaders,
      body,
      cache: "no-store",
    });
    const responseHeaders = new Headers();
    const contentType = upstreamResponse.headers.get("content-type");
    if (contentType) {
      responseHeaders.set("content-type", contentType);
    }

    const response = new NextResponse(upstreamResponse.body, {
      status: upstreamResponse.status,
      headers: responseHeaders,
    });

    if (upstreamResponse.status === 401) {
      response.cookies.set(AUTH_COOKIE_NAME, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
    }

    return response;
  } catch (error) {
    console.error("MyJamJar API proxy request failed.", error);
    return NextResponse.json(
      { message: "Unable to reach the MyJamJar API." },
      { status: 502 },
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
