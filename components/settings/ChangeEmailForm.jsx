"use client";

import { useState, useTransition } from "react";
import { changeEmailAction } from "@/actions/emailActions";
import CurrentPasswordField from "@/components/auth/CurrentPasswordField";
import EmailField from "@/components/auth/EmailField";
import FormError from "@/components/auth/FormError";
import FormNotice from "@/components/auth/FormNotice";
import SubmitButton from "@/components/auth/SubmitButton";
import { callAction } from "@/lib/callAction";
import { parseChangeEmailForm } from "@/lib/validation";

const CONNECTION_ERROR = "Could not send the links. Check your connection and try again.";

// `newEmail` is the address that still has to be confirmed, if there is one.
export default function ChangeEmailForm({ email, newEmail }) {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const formData = new FormData(e.target);
    const { error: formError } = parseChangeEmailForm(formData);
    if (formError) {
      setError(formError);
      return;
    }

    startTransition(async () => {
      const result = await callAction(() => changeEmailAction(formData), CONNECTION_ERROR);
      if (result.error) setError(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      <FormNotice
        message={
          newEmail &&
          `We've sent a link to ${email} and one to ${newEmail}. Open both. Until then, your address stays the same.`
        }
      />
      <div key={newEmail} className="flex flex-col gap-4">
        <EmailField id="new-email" name="newEmail" label="New email address" />
        <EmailField id="repeated-email" name="repeatedEmail" label="New email address again" />
        <CurrentPasswordField id="email-current" email={email} />
      </div>
      <FormError message={error} />
      <SubmitButton isPending={isPending} pendingLabel="Sending...">
        Change email address
      </SubmitButton>
    </form>
  );
}
