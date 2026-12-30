"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getRateLimitError } from "@/lib/rateLimits";
import { isReportReason } from "@/lib/reportReasons";
import { isUuid, parseReportNote } from "@/lib/validation";
import { createClient } from "@/utils/supabase/server";

const REPORT_ERROR = "Could not send your report. Please try again.";
const CLOSE_ERROR = "Could not close the reports. Please try again.";

function isReportTarget({ type, id }) {
  return (type === "post" || type === "comment") && isUuid(id);
}

function getReportError(error) {
  const limitError = getRateLimitError(error);
  if (limitError) return limitError;
  if (error.code === "23505") return "You've already reported this.";
  if (error.code === "PT404") return "This has already been removed.";

  console.error("Could not save the report:", error.message);
  return REPORT_ERROR;
}

// Sends a report about a post or comment to its community's moderators and to admins.
export async function reportContent({ type, id }, { reason, note }) {
  await requireUser();

  if (!isReportTarget({ type, id })) return { error: REPORT_ERROR };
  if (!isReportReason(reason)) return { error: "Choose a reason." };

  const { note: reportNote, error: noteError } = parseReportNote(note);
  if (noteError) return { error: noteError };

  const supabase = await createClient();
  const { error } = await supabase.rpc("report_content", {
    target_type: type,
    target_id: id,
    report_reason: reason,
    report_note: reportNote,
  });
  if (error) return { error: getReportError(error) };

  return { success: true };
}

// Removes the reported item or keeps it, and closes every open report on it. The
// database checks that the user may review these reports.
export async function closeReports({ type, id }, { remove }) {
  await requireUser();

  if (!isReportTarget({ type, id }) || typeof remove !== "boolean") {
    return { error: CLOSE_ERROR };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("close_reports", {
    target_type: type,
    target_id: id,
    remove_item: remove,
  });

  if (error?.code === "PT404") {
    return { error: "These reports are already closed. Reload the page to update the list." };
  }
  if (error) {
    console.error("Could not close the reports:", error.message);
    return { error: CLOSE_ERROR };
  }

  // Loads the list again.
  refresh();
  return { success: true };
}
