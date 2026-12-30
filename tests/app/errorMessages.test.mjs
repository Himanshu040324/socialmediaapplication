import assert from "node:assert/strict";
import { test } from "node:test";
import { getBlockError } from "@/lib/blocks";
import { getDatabaseError } from "@/lib/databaseErrors";
import { getModeratorChangeError } from "@/lib/moderators";
import { getRateLimitError } from "@/lib/rateLimits";

const TECHNICAL = 'relation "secret_table" does not exist';

// Calls `getMessage` and returns the message, and what it wrote to the server's log.
function withLog(t, getMessage) {
  const log = t.mock.method(console, "error", () => {});
  return { message: getMessage(), logged: log.mock.calls.flatMap((call) => call.arguments) };
}

test("people never see the technical text of a database error", (t) => {
  const { message, logged } = withLog(t, () =>
    getDatabaseError({ code: "42P01", message: TECHNICAL }, "save the flair"),
  );

  assert.equal(message, "Could not save the change. Please try again.");
  assert.deepEqual(logged, ["Could not save the flair:", TECHNICAL]);
});

test("people are told when they aren't allowed to do something", (t) => {
  const { message } = withLog(t, () =>
    getDatabaseError({ code: "42501", message: TECHNICAL }, "save the flair"),
  );

  assert.match(message, /^You're not allowed to do this/);
});

test("someone who is too fast is told how long to wait", () => {
  const getMessage = (hint) => getRateLimitError({ code: "PT429", details: "comment", hint });

  assert.equal(getMessage("5"), "You're commenting too fast, try again in a minute.");
  assert.equal(getMessage("61"), "You're commenting too fast, try again in 2 minutes.");
  assert.equal(getMessage("3600"), "You're commenting too fast, try again in an hour.");
  assert.equal(getMessage("3700"), "You're commenting too fast, try again in 2 hours.");

  assert.equal(getRateLimitError({ code: "42501" }), null);
  assert.equal(getRateLimitError(undefined), null);
});

test("the other messages about limits use the same words", () => {
  const error = { code: "PT429", details: "block", hint: "60" };

  assert.equal(getDatabaseError(error, "block"), getRateLimitError(error));
  assert.equal(getBlockError(error), getRateLimitError(error));
  assert.equal(getModeratorChangeError(error, "rose"), getRateLimitError(error));
});

test("a refused moderator is explained, with the name", (t) => {
  const refused = { code: "PT409", details: "not_member", message: TECHNICAL };
  assert.equal(
    getModeratorChangeError(refused, "rose"),
    "u/rose has to join this community first.",
  );

  const { message } = withLog(t, () =>
    getModeratorChangeError({ code: "XX000", message: TECHNICAL }, "rose"),
  );
  assert.equal(message, "Could not change the moderators. Please try again.");
});
