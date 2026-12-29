"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { deleteAccountAction } from "@/actions/accountActions";
import CurrentPasswordField from "@/components/auth/CurrentPasswordField";
import FormError from "@/components/auth/FormError";
import SubmitButton from "@/components/auth/SubmitButton";
import { callAction } from "@/lib/callAction";
import { parseCurrentPassword, parseDeleteAccountForm } from "@/lib/validation";

const CONNECTION_ERROR =
  "We don't know if your account was deleted. Check your connection and reload the page.";

export default function DeleteAccountForm({ email, needsPassword }) {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const formData = new FormData(e.target);
    const formError =
      (needsPassword ? parseCurrentPassword(formData).error : null) ??
      parseDeleteAccountForm(formData).error;
    if (formError) {
      setError(formError);
      return;
    }

    startTransition(async () => {
      const result = await callAction(
        () => deleteAccountAction(formData),
        CONNECTION_ERROR,
      );
      if (result?.error) setError(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      {needsPassword ? (
        <div className="flex flex-col gap-2">
          <CurrentPasswordField email={email} />
          <Link
            href="/forgot-password"
            className="self-start text-xs text-mv-accent underline underline-offset-2 hover:text-mv-text"
          >
            Forgot your password?
          </Link>
        </div>
      ) : (
        <input type="hidden" name="email" value={email} />
      )}

      <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-normal text-mv-muted">
        <input
          type="checkbox"
          name="understood"
          required
          className="mt-px size-3.75 shrink-0 cursor-pointer accent-mv-primary"
        />
        I understand that my account can&apos;t be brought back.
      </label>

      <FormError message={error} />
      <SubmitButton isPending={isPending} pendingLabel="Deleting..." isDangerous>
        Delete my account
      </SubmitButton>
    </form>
  );
}
