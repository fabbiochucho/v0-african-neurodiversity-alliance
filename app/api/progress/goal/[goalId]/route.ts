import { createClient } from "@/lib/supabase/server"
import { dbErrorLocalized } from "@/lib/api-error"
import { NextResponse } from "next/server"
import { te } from "@/lib/i18n/api-text"

export async function GET(request: Request, props: { params: Promise<{ goalId: string }> }) {
  const params = await props.params;
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: await te("Please sign in again.") }, { status: 401 })
    }

    const { data, error } = await supabase
      .from("progress_logs")
      .select("*")
      .eq("goal_id", params.goalId)
      .order("logged_date", { ascending: false })

    if (error) {
      return dbErrorLocalized(error)
    }

    // Calculate progress metrics
    const ratings = data?.map((log) => log.rating) || []
    const averageRating = ratings.length > 0 ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0
    const trend = ratings.length >= 2 ? ratings[0] - ratings[ratings.length - 1] : 0

    return NextResponse.json({
      logs: data,
      metrics: {
        totalLogs: ratings.length,
        averageRating: Number.parseFloat(averageRating.toFixed(2)),
        trend: trend > 0 ? "improving" : trend < 0 ? "declining" : "stable",
        latestRating: ratings[0] || null,
      },
    })
  } catch (err) {
    return NextResponse.json({ error: await te("Something didn't save. Your information is still here. Try again.") }, { status: 500 })
  }
}
