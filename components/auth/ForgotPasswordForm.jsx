"use client";

import { useState, useTransition } from "react";
import { requestPasswordResetAction } from "@/actions/passwordActions";
import EmailField from "@/components/auth/EmailField";
import FormError from "@/components/auth/FormError";
import FormNotice from "@/components/auth/FormNotice";
import SubmitButton from "@/components/auth/SubmitButton";
import { parseEmailForm } from "@/lib/validation";

// The same words whether or not the account exists, so nobody can use this form
// to check who has one.
const SENT_MESSAGE =
  "If an account exists for this email, we've sent a link. Check your spam folder too.";

export default function ForgotPasswordForm({ initialError = "" }) {
  const [error, setError] = useState(initialError);
  const [isSent, setIsSent] = useState(false);
  const [isPending, startTransition] = useTransition();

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
      if (result.error) setError(result.error);
      else setIsSent(true);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      <EmailField autoFocus />
      <FormError message={error} />
      <FormNotice message={isSent ? SENT_MESSAGE : ""} />
      <SubmitButton isPending={isPending} pendingLabel="Sending...">
        Send reset link
      </SubmitButton>
    </form>
  );
}
