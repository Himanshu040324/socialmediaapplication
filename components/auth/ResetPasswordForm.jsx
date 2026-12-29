"use client";

import { useState, useTransition } from "react";
import { resetPasswordAction } from "@/actions/passwordActions";
import FormError from "@/components/auth/FormError";
import NewPasswordFields from "@/components/auth/NewPasswordFields";
import SubmitButton from "@/components/auth/SubmitButton";
import { parseNewPasswordForm } from "@/lib/validation";

// `tokenHash` is the one-time code from the link in the reset email.
export default function ResetPasswordForm({ tokenHash }) {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const formData = new FormData(e.target);
    const { error: formError } = parseNewPasswordForm(formData);
    if (formError) {
      setError(formError);
      return;
    }

    startTransition(async () => {
      const result = await resetPasswordAction(tokenHash, formData);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      <NewPasswordFields label="New password" />
      <FormError message={error} />
      <SubmitButton isPending={isPending} pendingLabel="Saving...">
        Save password
      </SubmitButton>
    </form>
  );
}
