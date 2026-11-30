import { NextResponse, type NextRequest } from "next/server"
import { sql } from "drizzle-orm"
import { db } from "@/db"
import { env } from "@/env.config"
import { createAdminClient } from "@/utils/supabase/admin"

// Free-plan Supabase projects pause after ~7 days without activity, which
// takes the whole app down. A Vercel Cron (see vercel.json) calls this once
// a day so the project always has recent database and API traffic.
//
// When CRON_SECRET is set in Vercel, Vercel sends it as a Bearer token and
// any other caller is rejected.
export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  if (
    env.CRON_SECRET &&
    request.headers.get("authorization") !== `Bearer ${env.CRON_SECRET}`
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // One query straight to Postgres, one through the Supabase REST API.
  const [database, api] = await Promise.allSettled([
    db.execute(sql`select 1`),
    createAdminClient()
      .from("products")
      .select("id", { head: true, count: "exact" })
      .throwOnError()
  ])

  const ok = database.status === "fulfilled" && api.status === "fulfilled"

  if (!ok) {
    console.error("[keep-alive]", { database, api })
  }

  return NextResponse.json(
    { ok, database: database.status, api: api.status },
    { status: ok ? 200 : 500 }
  )
}
