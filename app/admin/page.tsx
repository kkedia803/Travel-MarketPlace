import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { Action } from "@/components/client/action"
import { INCLUSION_LABELS, Itinerary } from "@/components/trip"
import { Tag } from "@/components/ui"
import { discountedPrice, formatRupees } from "@/lib/money"
import { reviewQueue } from "@/lib/services/admin"
import { currentAccount } from "@/lib/session"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Admin", robots: { index: false } }

const list = { display: "grid", gap: 12 } as const

export default async function AdminPage() {
  const account = await currentAccount()
  if (!account) redirect("/sign-in?next=/admin")
  if (account.role !== "admin") notFound()
  const db = await createClient()
  const queue = await reviewQueue(db)
  const [{ data: live }, { data: reviews }, { data: operators }] = await Promise.all([
    db.from("trips").select("id, title, status, operator:operators(name)").in("status", ["approved", "paused", "suspended"]).order("updated_at", { ascending: false }).limit(100),
    db.from("reviews").select("id, rating, body, author_name, hidden, trip:trips(title)").order("created_at", { ascending: false }).limit(50),
    db.from("operators").select("id, name, status").neq("status", "pending").order("name").limit(200),
  ])

  return (
    <div className="ti-wrap" style={{ paddingTop: 24, paddingBottom: 48, display: "grid", gap: 28 }}>
      <h1 className="ti-staff-title">Admin dashboard</h1>
      <div className="ti-staff-stats">
        {[
          ["Operators waiting", queue.operators.length, "#operators"],
          ["Trips waiting", queue.trips.length, "#trips"],
          ["Changes waiting", queue.revisions.length, "#revisions"],
          ["Listed trips", (live ?? []).length, "#live"],
        ].map(([label, value, anchor]) => (
          <a key={label} href={anchor as string} className="ti-stat"><b>{value}</b><span>{label}</span></a>
        ))}
      </div>

      <section aria-labelledby="operators">
        <h2 id="operators">Operators waiting ({queue.operators.length})</h2>
        <ul style={list}>
          {queue.operators.map((o) => (
            <li key={o.id} className="ti-panel">
              <h3>{o.name}</h3>
              <p>{o.about}</p>
              <p>{o.support_phone} · {o.support_email}</p>
              <Action label="Verify" variant="primary" path={`/admin/operators/${o.id}/status`} body={{ status: "verified" }} />
              <Action label="Reject" path={`/admin/operators/${o.id}/status`} body={{ status: "rejected" }} reason="reason" />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="all-operators">
        <h2 id="all-operators">All operators</h2>
        <ul style={list}>
          {(operators ?? []).map((o) => (
            <li key={o.id} className="ti-panel">
              <b>{o.name}</b> <Tag tone={o.status === "verified" ? "leaf" : "danger"}>{o.status}</Tag>
              {o.status === "verified"
                ? <Action label="Suspend operator" variant="ghost" path={`/admin/operators/${o.id}/status`} body={{ status: "suspended" }} reason="reason" />
                : <Action label="Verify again" path={`/admin/operators/${o.id}/status`} body={{ status: "verified" }} />}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="trips">
        <h2 id="trips">Trips waiting ({queue.trips.length})</h2>
        <ul style={list}>
          {queue.trips.map((t) => (
            <li key={t.id} className="ti-panel" style={list}>
              <h3>{t.title}</h3>
              <p>{t.operator?.name} <Tag tone={t.operator?.status === "verified" ? "leaf" : "warn"}>{t.operator?.status}</Tag> · {t.destination?.name} · {t.category} · {t.effort} · {t.duration_days} days</p>
              <p>{t.description}</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {t.images.map((i) => (
                  // eslint-disable-next-line @next/next/no-img-element -- admin preview of the submitted file
                  <img key={i.url} src={i.url} alt={i.alt || "Submitted photo"} style={{ width: 160, height: 110, objectFit: "cover", borderRadius: 10 }} />
                ))}
              </div>
              <Itinerary days={t.days} />
              <p>{t.inclusions.map((i) => `${INCLUSION_LABELS[i.kind] ?? i.kind}: ${i.included ? "included" : "extra"}${i.detail ? ` (${i.detail})` : ""}`).join(" · ")}</p>
              <ul>
                {t.departures.map((d) => (
                  <li key={d.start_date + d.pickup_point}>{d.start_date}: {formatRupees(discountedPrice(d.price, d.discount_percent))}, {d.capacity} seats, pickup {d.pickup_point}</li>
                ))}
              </ul>
              <p><b>Cancellation:</b> {t.cancellation_policy}</p>
              <Action label="Approve trip" variant="primary" path={`/admin/trips/${t.id}/review`} body={{ approve: true }} />
              <Action label="Send back" path={`/admin/trips/${t.id}/review`} body={{ approve: false }} reason="note" />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="revisions">
        <h2 id="revisions">Changes waiting ({queue.revisions.length})</h2>
        <ul style={list}>
          {queue.revisions.map((r) => (
            <li key={r.trip_id} className="ti-panel" style={list}>
              <h3>{r.trip?.title}</h3>
              <dl>
                {Object.entries((r.pending_revision ?? {}) as Record<string, string>).map(([key, value]) => (
                  <div key={key}>
                    <dt><b>{key.replace("_", " ")}</b></dt>
                    <dd>Now: {String(r.trip?.[key as "title"] ?? "")}</dd>
                    <dd>Proposed: {value}</dd>
                  </div>
                ))}
              </dl>
              <Action label="Approve change" variant="primary" path={`/admin/trips/${r.trip_id}/revision`} body={{ approve: true, revisionId: r.revision_id }} />
              <Action label="Reject change" path={`/admin/trips/${r.trip_id}/revision`} body={{ approve: false, revisionId: r.revision_id }} reason="note" />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="live">
        <h2 id="live">Listed trips</h2>
        <ul style={list}>
          {(live ?? []).map((t) => (
            <li key={t.id} className="ti-panel">
              <b>{t.title}</b> · {t.operator?.name} <Tag>{t.status}</Tag>
              {t.status === "suspended"
                ? <Action label="Lift suspension" path={`/admin/trips/${t.id}/unsuspend`} />
                : <Action label="Suspend" variant="ghost" path={`/admin/trips/${t.id}/suspend`} reason="reason" />}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="reviews">
        <h2 id="reviews">Reviews</h2>
        <ul style={list}>
          {(reviews ?? []).map((r) => (
            <li key={r.id} className="ti-panel">
              <b>{r.trip?.title}</b> · {r.author_name}, {r.rating} of 5<p>{r.body}</p>
              <Action label={r.hidden ? "Show review" : "Hide review"} path={`/admin/reviews/${r.id}`} body={{ hidden: !r.hidden }} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="messages">
        <h2 id="messages">Contact messages</h2>
        <ul style={list}>
          {queue.messages.map((m) => (
            <li key={m.id} className="ti-panel"><b>{m.subject}</b> · {m.name} · <a href={`mailto:${m.email}`}>{m.email}</a><p>{m.message}</p></li>
          ))}
        </ul>
      </section>
    </div>
  )
}
