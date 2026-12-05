import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "../../../../lib/authCookie";
import {
  getUpstreamApiUrl,
  getUpstreamHeaders,
} from "../../../../lib/serverApi";

export async function POST(request) {
  let credentials;
  try {
    credentials = await request.json();
  } catch {
    return NextResponse.json(
      { message: "A valid JSON request body is required." },
      { status: 400 },
    );
  }

  if (
    typeof credentials?.email !== "string" ||
    !credentials.email.trim() ||
    typeof credentials?.password !== "string" ||
    !credentials.password
  ) {
    return NextResponse.json(
      { message: "Email and password are required." },
      { status: 400 },
    );
  }

  let upstreamUrl;
  let upstreamHeaders;
  try {
    upstreamUrl = getUpstreamApiUrl("/auth/login");
    upstreamHeaders = getUpstreamHeaders();
  } catch (error) {
    console.error("MyJamJar API configuration error.", error.message);
    return NextResponse.json(
      { message: "MyJamJar API configuration is incomplete." },
      { status: 500 },
    );
  }

  try {
    const upstreamResponse = await fetch(upstreamUrl, {
      method: "POST",
      headers: upstreamHeaders,
      body: JSON.stringify({
        email: credentials.email.trim(),
        password: credentials.password,
        workspace_type: "project_management",
      }),
      cache: "no-store",
    });

    let payload;
    try {
      payload = await upstreamResponse.json();
    } catch {
      return NextResponse.json(
        { message: "The login service returned an invalid response." },
        { status: 502 },
      );
    }

    if (!upstreamResponse.ok) {
      return NextResponse.json(
        { message: payload?.message || "Unable to sign in." },
        { status: upstreamResponse.status },
      );
    }

    if (typeof payload?.token !== "string" || !payload.token) {
      return NextResponse.json(
        { message: "The login service did not return an authentication token." },
        { status: 502 },
      );
    }

    const response = NextResponse.json({
      message: payload.message || "Signed in.",
    });
    response.cookies.set(AUTH_COOKIE_NAME, payload.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });
    return response;
  } catch (error) {
    console.error("MyJamJar login request failed.", error);
    return NextResponse.json(
      { message: "Unable to reach the login service." },
      { status: 502 },
    );
  }
}
