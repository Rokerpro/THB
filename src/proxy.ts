import { NextResponse } from "next/server";

// Task 0.4: refresh the Supabase session here.
export function proxy() {
  return NextResponse.next();
}
