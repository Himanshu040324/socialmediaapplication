"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { confirmEmailAction } from "@/actions/emailActions";
import FormError from "@/components/auth/FormError";
import FormNotice from "@/components/auth/FormNotice";
import SubmitButton from "@/components/auth/SubmitButton";
import { callAction } from "@/lib/callAction";

const CONNECTION_ERROR = "Could not confirm it. Check your connection and try again.";
const ONE_LEFT_MESSAGE =
  "Thank you. Now open the link in the email to your other address too. Your address changes after that.";

// `tokenHash` is the one-time code from the link in the email.
export default function ConfirmEmailForm({ tokenHash }) {
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e) {
    e.preventDefault();
    setError("");

    startTransition(async () => {
      const result = await callAction(() => confirmEmailAction(tokenHash), CONNECTION_ERROR);
      if (result.error) setError(result.error);
      else setNotice(result.isDone ? "Your email address is changed." : ONE_LEFT_MESSAGE);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="form">
      <FormError message={error} />
      <FormNotice message={notice} />
      {!notice && (
        <SubmitButton isPending={isPending} pendingLabel="Confirming...">
          Confirm
        </SubmitButton>
      )}
      <Link href="/settings" className="signup-link text-center text-[13px]">
        Go to the settings
      </Link>
    </form>
  );
}
