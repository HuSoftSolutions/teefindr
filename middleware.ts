import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return { url, key };
}

export async function middleware(request: NextRequest) {
  const { url, key } = getSupabaseEnv();
  if (!url || !key) {
    return NextResponse.next();
  }

  const response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const { error } = await supabase.auth.getUser();

  // If refresh token rotation has invalidated the stored cookie session,
  // clear auth cookies so the user can sign in normally without manual cache clearing.
  if (error && (error as unknown as { code?: string }).code === "refresh_token_already_used") {
    const cookieNames = request.cookies
      .getAll()
      .map((c) => c.name)
      .filter((name) => name.includes("auth-token") || name.startsWith("sb-"));

    cookieNames.forEach((name) => {
      response.cookies.delete(name);
    });
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
