import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getCommentError,
  getLinkError,
  getNameError,
  getPostBodyError,
  isUuid,
  parseBanReason,
  parseChangePasswordForm,
  parseDeleteAccountForm,
  parseReportNote,
  parseSignupForm,
  parseUsernameForm,
} from "@/lib/validation";

function makeForm(fields) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return form;
}

const signup = {
  username: "rose_1",
  email: "rose@example.com",
  password: "long enough",
  confirm: "long enough",
  terms: "on",
};

test("a complete sign-up form is accepted", () => {
  assert.deepEqual(parseSignupForm(makeForm({ ...signup, username: " rose_1 " })), {
    values: { username: "rose_1", email: "rose@example.com", password: "long enough" },
    error: null,
  });
});

test("a sign-up form with a mistake says what is wrong", () => {
  const mistakes = [
    [{ username: "" }, /^Username is required/],
    [{ username: "ab" }, /^Username must be at least 3/],
    [{ email: "rose" }, /valid email/],
    [{ email: "rose @example.com" }, /valid email/],
    [{ password: "short", confirm: "short" }, /at least 8/],
    [{ confirm: "something else" }, /do not match/],
  ];

  for (const [change, message] of mistakes) {
    assert.match(parseSignupForm(makeForm({ ...signup, ...change })).error, message);
  }
  assert.match(parseSignupForm(makeForm({})).error, /^Username is required/);
});

test("nobody can sign up without agreeing to the terms", () => {
  const form = makeForm(signup);
  form.delete("terms");

  assert.match(parseSignupForm(form).error, /must agree/);
  assert.match(parseUsernameForm(makeForm({ username: "rose_1" })).error, /must agree/);
});

test("names have 3 to 30 letters, numbers and underscores", () => {
  for (const name of ["abc", "A_1", "a".repeat(30)]) assert.equal(getNameError(name), null);

  for (const name of ["ab", "a".repeat(31), "two words", "../admin", "a%2Fb", "<b>x</b>", "né_e"]) {
    assert.notEqual(getNameError(name), null, name);
  }
});

test("changing a password needs the current one and a good new one", () => {
  const passwords = { current: "old one", password: "long enough", confirm: "long enough" };

  assert.equal(parseChangePasswordForm(makeForm(passwords)).error, null);
  assert.match(parseChangePasswordForm(makeForm({ ...passwords, current: "" })).error, /current/);
  assert.match(parseChangePasswordForm(makeForm({ ...passwords, password: "x" })).error, /least 8/);
});

test("deleting an account needs the tick in the box", () => {
  assert.notEqual(parseDeleteAccountForm(makeForm({ email: "rose@example.com" })).error, null);
  assert.equal(
    parseDeleteAccountForm(makeForm({ email: "rose@example.com", understood: "on" })).error,
    null,
  );
});

test("a comment needs text", () => {
  assert.notEqual(getCommentError(""), null);
  assert.notEqual(getCommentError(" \n "), null);
  assert.equal(getCommentError("Hi"), null);
});

test("a post needs text, not only formatting", () => {
  for (const body of ["", "<p></p>", "<p>&nbsp;</p>", "<ul><li><p> </p></li></ul>"]) {
    assert.notEqual(getPostBodyError(body), null, body);
  }
  assert.equal(getPostBodyError("<p>Hi</p>"), null);
});

test("a link has to be complete", () => {
  for (const link of ["https://example.com", "http://example.com/a?b=c", "HTTPS://example.com"]) {
    assert.equal(getLinkError(link), null);
  }

  assert.match(getLinkError(""), /required/);
  for (const link of ["example.com", "www.example.com", "/feed", "javascript:alert(1)", "https://"]) {
    assert.match(getLinkError(link), /starting with https/, link);
  }
  assert.match(getLinkError(`https://a.b/${"c".repeat(2037)}`), /2,048 characters or less/);
});

test("a reason or note can be left out, but not be too long", () => {
  assert.deepEqual(parseBanReason("  "), { reason: null, error: null });
  assert.deepEqual(parseBanReason(undefined), { reason: null, error: null });
  assert.deepEqual(parseBanReason(" Spam "), { reason: "Spam", error: null });
  assert.notEqual(parseBanReason("a".repeat(301)).error, null);

  assert.equal(parseReportNote("a".repeat(500)).error, null);
  assert.notEqual(parseReportNote("a".repeat(501)).error, null);
});

test("only a real id counts as an id", () => {
  assert.equal(isUuid("3f2b1c4d-0000-4000-8000-00000000000a"), true);

  for (const value of ["", "1", "3f2b1c4d-0000-4000-8000-00000000000a'--", null, ["a"], {}]) {
    assert.equal(isUuid(value), false);
  }
});
