import { createClient } from "@/lib/supabase/server"
import { dbErrorLocalized } from "@/lib/api-error"
import { NextResponse } from "next/server"
import { te } from "@/lib/i18n/api-text"
import { logAudit, learnerIdForGoal } from "@/lib/audit"

export async function POST(request: Request) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: await te("Please sign in again.") }, { status: 401 })
    }

    const { goal_id, rating, notes } = await request.json()

    if (!goal_id || !rating || rating < 1 || rating > 5) {
      return NextResponse.json({ error: await te("Invalid input") }, { status: 400 })
    }

    const { data, error } = await supabase
      .from("progress_logs")
      .insert({
        goal_id,
        logged_by: user.id,
        rating,
        notes,
        logged_date: new Date().toISOString().split("T")[0],
      })
      .select()
      .single()

    if (error) {
      return dbErrorLocalized(error)
    }

    await logAudit({ actorId: user.id, action: "change", resource: "progress check-in added", learnerId: await learnerIdForGoal(goal_id) })
    return NextResponse.json(data, { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: await te("Something didn't save. Your information is still here. Try again.") }, { status: 500 })
  }
}
