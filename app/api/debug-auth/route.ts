import { NextResponse } from "next/server";
import { getUserContext } from "@/lib/auth/get-user-context";

export async function GET() {
  const ctx = await getUserContext();
  return NextResponse.json({ ctx });
}
