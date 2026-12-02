import { createClient } from "@/lib/supabase/server"
import { dbErrorLocalized } from "@/lib/api-error"
import { NextResponse } from "next/server"
import { te } from "@/lib/i18n/api-text"

export async function GET(request: Request, props: { params: Promise<{ reportId: string }> }) {
  const params = await props.params;
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: await te("Please sign in again.") }, { status: 401 })
    }

    const { data, error } = await supabase.from("reports").select("*").eq("id", params.reportId).single()

    if (error) {
      return dbErrorLocalized(error)
    }

    // Check if user has access to this report
    const { data: learner } = await supabase
      .from("learner_profiles")
      .select("user_id")
      .eq("id", data.learner_id)
      .single()

    if (!learner || (learner.user_id !== user.id && data.generated_by !== user.id)) {
      return NextResponse.json({ error: await te("Forbidden") }, { status: 403 })
    }

    return NextResponse.json(data)
  } catch (err) {
    return NextResponse.json({ error: await te("Something didn't save. Your information is still here. Try again.") }, { status: 500 })
  }
}
