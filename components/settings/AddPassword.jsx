"use client";

import { useState, useTransition } from "react";
import { requestFirstPasswordAction } from "@/actions/passwordActions";
import FormError from "@/components/auth/FormError";
import FormNotice from "@/components/auth/FormNotice";
import SubmitButton from "@/components/auth/SubmitButton";
import { callAction } from "@/lib/callAction";
import { useCountdown } from "@/lib/useCountdown";

const CONNECTION_ERROR = "Could not send the link. Check your connection and try again.";

// For accounts made with Google or GitHub. The link goes to the page that is also used
// for a forgotten password. `initialWait` is how many seconds are left if a link was
// asked for just before this page was opened.
export default function AddPassword({ email, initialWait }) {
  const [error, setError] = useState("");
  const [isSent, setIsSent] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [waitSeconds, startWait] = useCountdown(initialWait);

  function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setIsSent(false);

    startTransition(async () => {
      const result = await callAction(requestFirstPasswordAction, CONNECTION_ERROR);
      if (result.waitSeconds) startWait(result.waitSeconds);
      if (result.error) setError(result.error);
      else setIsSent(true);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="form">
      <p className="text-sm text-mv-muted">
        Your account doesn&apos;t have a password, because you sign in with Google or
        GitHub. If you add one, you can also sign in with your email address. We&apos;ll
        email you a link to a page where you choose it.
      </p>
      <FormError message={error} />
      <FormNotice
        message={isSent ? `We've sent a link to ${email}. Check your spam folder too.` : ""}
      />
      <SubmitButton
        isPending={isPending}
        pendingLabel="Sending..."
        disabled={waitSeconds > 0}
      >
        {waitSeconds > 0 ? `Send again in ${waitSeconds}s` : "Email me a link"}
      </SubmitButton>
    </form>
  );
}
