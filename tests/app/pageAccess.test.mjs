import assert from "node:assert/strict";
import { globSync } from "node:fs";
import { test } from "node:test";
import { unstable_doesMiddlewareMatch as runsFor } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { config, proxy } from "@/proxy";

const SITE = "https://sma.invalid";
const ID = "3f2b1c4d-0000-4000-8000-00000000000a";

// The address of every page of the app, for example "/post/3f2b...". A folder in round
// brackets isn't part of the address, and one in square brackets stands for any value.
const addresses = globSync("app/**/page.{js,jsx}")
  .map((file) =>
    file
      .replaceAll("\\", "/")
      .replace(/^app|\/page\.jsx?$/g, "")
      .replace(/\/\(\w+\)/g, "")
      .replace(/\[\w+\]/g, ID),
  )
  .map((path) => path || "/")
  .sort();

function open(path, headers) {
  return proxy(new NextRequest(new URL(path, SITE), { headers }));
}

const getRedirect = (response) => response.headers.get("location");

// A session like the one Supabase keeps in a cookie.
function makeSessionCookie() {
  const session = {
    access_token: "header.payload.signature",
    refresh_token: "refresh",
    token_type: "bearer",
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: { id: ID },
  };
  const value = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `sb-project-auth-token=base64-${value}`;
}

// Stands in for Supabase, which says whether a session is real.
function answerWith(t, status, body) {
  t.mock.method(globalThis, "fetch", async () => Response.json(body, { status }));
}

test("visitors without an account can only open these pages", async () => {
  const openPages = [];
  for (const path of addresses) {
    if (!getRedirect(await open(path))) openPages.push(path);
  }

  // When you add a page that everyone may see, add it here and in proxy.js.
  assert.deepEqual(openPages, [
    "/",
    "/forgot-password",
    "/login",
    "/privacy",
    "/reset-password",
    "/signup",
    "/terms",
  ]);
  assert.ok(addresses.length > 20);
});

test("no page is left out of this check", () => {
  for (const url of addresses) assert.ok(runsFor({ config, nextConfig: {}, url }), url);
});

test("all other pages send them to the login page", async () => {
  for (const path of ["/feed", `/post/${ID}`, "/admin/dashboard", "/settings", "/nothing"]) {
    assert.equal(getRedirect(await open(path)), `${SITE}/login`);
  }
});

test("someone who is signed in can open the pages", async (t) => {
  answerWith(t, 200, { id: ID });

  assert.equal(getRedirect(await open("/feed", { cookie: makeSessionCookie() })), null);
});

test("a made-up session doesn't open any page", async (t) => {
  answerWith(t, 403, { code: "bad_jwt", message: "invalid JWT" });

  const response = await open("/feed", { cookie: makeSessionCookie() });
  assert.equal(getRedirect(response), `${SITE}/login`);
});

test("the link to a post is remembered until after signing in, and nothing else is", async () => {
  const getRemembered = async (path) =>
    (await open(path)).cookies.get("post_after_sign_in")?.value;

  assert.equal(await getRemembered(`/post/${ID}`), ID);
  assert.equal(await getRemembered("/post/https:%2F%2Fexample.com"), undefined);
  assert.equal(await getRemembered("/feed"), undefined);
});
