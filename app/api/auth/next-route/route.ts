import { NextResponse } from "next/server";
import { getUserContext, nextRouteForContext } from "@/lib/auth/get-user-context";

export async function GET() {
  const ctx = await getUserContext();
  if (!ctx) {
    return NextResponse.json({ nextRoute: "/auth/sign-in" });
  }
  return NextResponse.json({ nextRoute: nextRouteForContext(ctx) });
}
