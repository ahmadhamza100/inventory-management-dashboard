import { NextResponse, type NextRequest } from "next/server"
import type { EmailOtpType } from "@supabase/supabase-js"
import { createClient } from "@/utils/supabase/server"
import { ROUTES } from "@/utils/routes"

/**
 * Landing point for Supabase email links (password recovery).
 *
 * Supabase redirects here with either:
 * - `?code=…` (PKCE flow, the default for `resetPasswordForEmail` from the browser), or
 * - `?token_hash=…&type=recovery` (if the email template is customised to use it), or
 * - `?error=…&error_description=…` when the link is expired or already used.
 *
 * On success the user has a session and is sent to `next`; on failure they go
 * back to the "forgot password" page with the reason shown.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const next = safeNext(searchParams.get("next"))

  const fail = (message: string) => {
    const url = new URL(ROUTES.resetPassword, origin)
    url.searchParams.set("error", message)
    return NextResponse.redirect(url)
  }

  const errorDescription = searchParams.get("error_description")
  if (errorDescription) {
    return fail(errorDescription)
  }

  const supabase = await createClient()
  const code = searchParams.get("code")
  const tokenHash = searchParams.get("token_hash")
  const type = searchParams.get("type") as EmailOtpType | null

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) {
      return fail(
        "This reset link is invalid or has expired. Open the newest link in the same browser you requested it from, or request a new one."
      )
    }
    return NextResponse.redirect(new URL(next, origin))
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type
    })
    if (error) {
      return fail(
        "This reset link is invalid or has expired. Request a new one."
      )
    }
    return NextResponse.redirect(new URL(next, origin))
  }

  return fail("Invalid reset link. Request a new one.")
}

// Only allow same-origin relative paths, to avoid an open redirect.
function safeNext(next: string | null) {
  if (next && next.startsWith("/") && !next.startsWith("//")) {
    return next
  }
  return ROUTES.dashboard
}
