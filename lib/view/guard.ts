import "server-only"
import { redirect } from "next/navigation"
import { currentAccount } from "@/lib/session"

export const DASHBOARD = { admin: "/admin", operator: "/operator" } as const

/** Admin and operator accounts have their own workspace and never see the traveller pages. */
export async function keepStaffOnDashboard() {
  const account = await currentAccount()
  if (account && account.role !== "traveller") redirect(DASHBOARD[account.role])
}
