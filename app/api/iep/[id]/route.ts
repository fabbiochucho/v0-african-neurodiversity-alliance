import { createClient } from "@/lib/supabase/server"
import { dbErrorLocalized } from "@/lib/api-error"
import { NextResponse } from "next/server"
import { te } from "@/lib/i18n/api-text"

export async function GET(request: Request, props: { params: Promise<{ id: string }> }) {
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
      .from("ieps")
      .select("*, learner_profiles(*), iep_goals(*)")
      .eq("id", params.id)
      .single()

    if (error) {
      return dbErrorLocalized(error)
    }

    if (data.created_by !== user.id) {
      return NextResponse.json({ error: await te("Forbidden") }, { status: 403 })
    }

    return NextResponse.json(data)
  } catch (err) {
    return NextResponse.json({ error: await te("Something didn't save. Your information is still here. Try again.") }, { status: 500 })
  }
}

export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: await te("Please sign in again.") }, { status: 401 })
    }

    // Only these fields may change here; in particular never learner_id or created_by.
    const body = await request.json().catch(() => null)
    const updateData = Object.fromEntries(
      ["title", "description", "status"].filter((k) => typeof body?.[k] === "string").map((k) => [k, body[k]]),
    )
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "Nothing to update." }, { status: 400 })
    }

    const { data, error } = await supabase
      .from("ieps")
      .update(updateData)
      .eq("id", params.id)
      .eq("created_by", user.id)
      .select()
      .single()

    if (error) {
      return dbErrorLocalized(error)
    }

    return NextResponse.json(data)
  } catch (err) {
    return NextResponse.json({ error: await te("Something didn't save. Your information is still here. Try again.") }, { status: 500 })
  }
}

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: await te("Please sign in again.") }, { status: 401 })
    }

    const { error } = await supabase.from("ieps").delete().eq("id", params.id).eq("created_by", user.id)

    if (error) {
      return dbErrorLocalized(error)
    }

    return NextResponse.json({ message: "IEP deleted successfully" })
  } catch (err) {
    return NextResponse.json({ error: await te("Something didn't save. Your information is still here. Try again.") }, { status: 500 })
  }
}
