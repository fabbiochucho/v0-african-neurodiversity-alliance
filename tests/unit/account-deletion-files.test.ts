import { describe, expect, it } from "vitest"
import { learnerFilesToDelete } from "@/lib/account-deletion"

describe("learner files deleted with an account", () => {
  it("keeps files of a learner that was handed to someone else", () => {
    expect(learnerFilesToDelete(["me/l1/a.pdf", "me/l2/b.pdf"], ["me/l1/a.pdf"], ["me/l2/b.pdf"])).toEqual(["me/l1/a.pdf"])
  })
  it("takes files of a learner received from someone else", () => {
    expect(learnerFilesToDelete([], ["them/l3/c.pdf"], [])).toEqual(["them/l3/c.pdf"])
  })
  it("takes loose files in the account's own folder", () => {
    expect(learnerFilesToDelete(["me/loose.pdf"], [], [])).toEqual(["me/loose.pdf"])
  })
})
