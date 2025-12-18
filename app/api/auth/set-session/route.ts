import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const access_token = body?.access_token as string | undefined;
    const refresh_token = body?.refresh_token as string | undefined;

    if (!access_token || !refresh_token) {
      return NextResponse.json({ error: "Missing tokens" }, { status: 400 });
    }

    const supabase = await createServerSupabaseClient();
    const { error: setSessionError } = await supabase.auth.setSession({
      access_token,
      refresh_token,
    });

    if (setSessionError) {
      const code = (setSessionError as unknown as { code?: string }).code;
      // In dev (React StrictMode) the invite callback can be hit twice; refresh tokens are single-use.
      if (code === "refresh_token_already_used") {
        return NextResponse.json({ ok: true, deduped: true });
      }
      return NextResponse.json({ error: setSessionError.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
