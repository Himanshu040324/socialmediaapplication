"use client";

import { useState, useTransition } from "react";
import { requestPasswordResetAction } from "@/actions/passwordActions";
import EmailField from "@/components/auth/EmailField";
import FormError from "@/components/auth/FormError";
import FormNotice from "@/components/auth/FormNotice";
import SubmitButton from "@/components/auth/SubmitButton";
import { useCountdown } from "@/lib/useCountdown";
import { parseEmailForm } from "@/lib/validation";

// The same words whether or not the account exists, so nobody can use this form
// to check who has one.
const SENT_MESSAGE =
  "If an account exists for this email, we've sent a link. Check your spam folder too.";

// `initialWait` is how many seconds are left if a link was asked for just before
// this page was opened.
export default function ForgotPasswordForm({ initialError = "", initialWait = 0 }) {
  const [error, setError] = useState(initialError);
  const [isSent, setIsSent] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [waitSeconds, startWait] = useCountdown(initialWait);

  function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setIsSent(false);

    const formData = new FormData(e.target);
    const { error: formError } = parseEmailForm(formData);
    if (formError) {
      setError(formError);
      return;
    }

    startTransition(async () => {
      const result = await requestPasswordResetAction(formData);
      startWait(result.waitSeconds);
      if (result.error) setError(result.error);
      else setIsSent(true);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      <EmailField autoFocus />
      <FormError message={error} />
      <FormNotice message={isSent ? SENT_MESSAGE : ""} />
      <SubmitButton
        isPending={isPending}
        pendingLabel="Sending..."
        disabled={waitSeconds > 0}
      >
        {waitSeconds > 0 ? `Send again in ${waitSeconds}s` : "Send reset link"}
      </SubmitButton>
    </form>
  );
}
