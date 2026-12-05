// Phone notifications for the IMOYE app (scripts/072), sent through Expo's push
// service, which hands them to Google for Android phones. Like the email, the
// message says only that there is something new: no learner, no sender, no content.

export const PUSH_MESSAGE = { title: "ÌMÒYE", body: "There is an update for you. Open the app to read it.", channelId: "updates" }

type Ticket = { status?: string; details?: { error?: string } }

// Expo answers with one ticket per message, in the order sent. A phone that has
// removed the app or turned notifications off comes back as DeviceNotRegistered.
export function deadTokens(tokens: string[], tickets: Ticket[]): string[] {
  return tokens.filter((_, i) => tickets[i]?.details?.error === "DeviceNotRegistered")
}

/** Sends the fixed message to each address. Never throws: a failed push must not fail the request. */
export async function sendPush(tokens: string[]): Promise<{ sent: number; dead: string[] }> {
  // ponytail: one request of up to 100 phones (Expo's limit per request); batch if a team ever has more.
  const to = tokens.slice(0, 100)
  if (!to.length) return { sent: 0, dead: [] }
  try {
    const res = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify(to.map((token) => ({ to: token, ...PUSH_MESSAGE }))),
    })
    const tickets: Ticket[] = (await res.json())?.data
    if (!Array.isArray(tickets)) return { sent: 0, dead: [] }
    return { sent: tickets.filter((t) => t?.status === "ok").length, dead: deadTokens(to, tickets) }
  } catch {
    return { sent: 0, dead: [] }
  }
}
