"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { changePasswordAction } from "@/actions/passwordActions";
import CurrentPasswordField from "@/components/auth/CurrentPasswordField";
import FormError from "@/components/auth/FormError";
import FormNotice from "@/components/auth/FormNotice";
import NewPasswordFields from "@/components/auth/NewPasswordFields";
import SubmitButton from "@/components/auth/SubmitButton";
import { callAction } from "@/lib/callAction";
import { parseChangePasswordForm } from "@/lib/validation";

const CONNECTION_ERROR =
  "We don't know if your password was changed. Check your connection and try again.";
const SAVED_MESSAGE = "Your password is changed. Your other devices are signed out.";

export default function ChangePasswordForm({ email }) {
  const [error, setError] = useState("");
  // Counts the saved changes, so that each one empties the fields.
  const [savedCount, setSavedCount] = useState(0);
  const [showSaved, setShowSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setShowSaved(false);

    const formData = new FormData(e.target);
    const { error: formError } = parseChangePasswordForm(formData);
    if (formError) {
      setError(formError);
      return;
    }

    startTransition(async () => {
      const result = await callAction(
        () => changePasswordAction(formData),
        CONNECTION_ERROR,
      );
      if (result.error) {
        setError(result.error);
        return;
      }
      setSavedCount((count) => count + 1);
      setShowSaved(true);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="form" noValidate>
      <div key={savedCount} className="flex flex-col gap-4">
        <CurrentPasswordField email={email} />
        <NewPasswordFields label="New password" />
      </div>
      <p className="field-hint">
        Changing it signs you out on your other devices.{" "}
        <Link
          href="/forgot-password"
          className="text-mv-accent underline underline-offset-2 hover:text-mv-text"
        >
          Forgot your password?
        </Link>
      </p>
      <FormError message={error} />
      <FormNotice message={showSaved ? SAVED_MESSAGE : ""} />
      <SubmitButton isPending={isPending} pendingLabel="Saving...">
        Change password
      </SubmitButton>
    </form>
  );
}
