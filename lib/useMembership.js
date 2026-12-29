"use client";

import { useEffect, useState, useTransition } from "react";
import { joinCommunity, leaveCommunity } from "@/actions/membershipActions";
import { callAction } from "@/lib/callAction";
import {
  applyLaterChanges,
  changeMembership,
  noteArrival,
  rememberMembership,
} from "@/lib/membershipChanges";

// A request also ends this way when the user has been signed out in the meantime, and
// then reloading takes them to the login page.
const CONNECTION_ERROR =
  "Could not save the change. Check your connection, reload the page and try again.";

// Whether the user is a member of a community, and how many members it has. `loaded`
// is an object with both that came with the page. Joining or leaving shows at once
// and is undone with a message when it can't be saved.
export function useMembership(communityId, loaded) {
  const [membership, setMembership] = useState(() =>
    applyLaterChanges(communityId, loaded),
  );
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  // Every sort tab and flair filter comes with its own one.
  useEffect(() => noteArrival(loaded), [loaded]);

  function toggleMembership() {
    const isMember = !membership.isMember;
    const saveMembership = isMember ? joinCommunity : leaveCommunity;

    setError("");
    setMembership(changeMembership(membership, isMember));

    startTransition(async () => {
      const result = await callAction(
        () => saveMembership(communityId),
        CONNECTION_ERROR,
      );
      if (result.error) {
        setMembership(membership);
        setError(result.error);
      } else {
        rememberMembership(communityId, isMember);
      }
    });
  }

  return {
    ...membership,
    isPending,
    toggleMembership,
    error,
    clearError: () => setError(""),
  };
}
