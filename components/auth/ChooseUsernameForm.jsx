"use client";

import { useState, useTransition } from "react";
import { chooseUsernameAction } from "@/actions/profileActions";
import FormError from "@/components/auth/FormError";
import SubmitButton from "@/components/auth/SubmitButton";
import TermsCheckbox from "@/components/auth/TermsCheckbox";
import UsernameField from "@/components/auth/UsernameField";
import { parseUsernameForm } from "@/lib/validation";

export default function ChooseUsernameForm() {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const formData = new FormData(e.target);
    const { error: formError } = parseUsernameForm(formData);
    if (formError) {
      setError(formError);
      return;
    }

    startTransition(async () => {
      const result = await chooseUsernameAction(formData);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      <UsernameField
        hint="Letters, numbers, and underscores only. Cannot be changed later."
        autoComplete="off"
        autoFocus
      />
      <TermsCheckbox />
      <FormError message={error} />
      <SubmitButton isPending={isPending} pendingLabel="Saving...">
        Continue
      </SubmitButton>
    </form>
  );
}
