import type { Report } from "@/components/ReportButton";
import { createClient } from "./supabase/client";

const ALREADY_REPORTED = "23505"; // Postgres: the row breaks a unique rule.

export const sendReport: Report = async (about, note) => {
  const { error } = await createClient().from("reports").insert({ ...about, note });
  if (!error || error.code === ALREADY_REPORTED) return true;
  console.error("Could not send the report", error);
  return false;
};
