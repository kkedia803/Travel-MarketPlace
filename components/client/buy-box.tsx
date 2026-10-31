"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { Icon } from "@/components/icon"
import { Button, useReady } from "@/components/client/button"
import { Field } from "@/components/ui"
import { formatPlainDate, type PlainDate } from "@/lib/dates"
import { discountedPrice, formatRupees } from "@/lib/money"

export type Departure = { id: string; date: PlainDate; city: string; price: number; discount: number; seatsLeft: number; pickup: string }
export type Room = { id: string; name: string; extra: number }

export function BuyBox({ departures, rooms, operator, phone }: { departures: Departure[]; rooms: Room[]; operator: string; phone: string }) {
  const [departureId, setDepartureId] = useState(departures[0]?.id ?? "")
  const [seats, setSeats] = useState(1)
  const [roomId, setRoomId] = useState("")
  const router = useRouter()
  const ready = useReady()
  const departure = departures.find((d) => d.id === departureId)
  const room = rooms.find((r) => r.id === roomId)
  const whatsapp = `https://wa.me/${phone.replace(/\D/g, "").replace(/^(\d{10})$/, "91$1")}`

  if (!departure) {
    return <div className="ti-buy"><p>No open dates right now.</p></div>
  }
  const count = Math.min(seats, departure.seatsLeft)
  const total = (discountedPrice(departure.price, departure.discount) + (room?.extra ?? 0)) * count

  return (
    <div className="ti-buy">
      <p className="ti-muted">Total for {count} {count === 1 ? "traveller" : "travellers"}</p>
      <p className="ti-total" data-testid="total">{formatRupees(total)}</p>
      <Field label="Departure" as="select" value={departureId} onChange={(e) => setDepartureId(e.target.value)}>
        {departures.map((d) => (
          <option key={d.id} value={d.id}>{formatPlainDate(d.date)} · from {d.city} · {formatRupees(discountedPrice(d.price, d.discount))}</option>
        ))}
      </Field>
      <p className="ti-muted">Pickup: {departure.pickup}</p>
      {rooms.length > 0 && (
        <Field label="Room" as="select" value={roomId} onChange={(e) => setRoomId(e.target.value)}>
          <option value="">Standard sharing</option>
          {rooms.map((r) => <option key={r.id} value={r.id}>{r.name} (+{formatRupees(r.extra)})</option>)}
        </Field>
      )}
      <div className="ti-qty">
        <button type="button" aria-label="Remove one traveller" disabled={!ready || count <= 1} onClick={() => setSeats(count - 1)}>−</button>
        <b aria-live="polite">{count} {count === 1 ? "traveller" : "travellers"}</b>
        <button type="button" aria-label="Add one traveller" disabled={!ready || count >= Math.min(20, departure.seatsLeft)}
          onClick={() => setSeats(count + 1)}>+</button>
      </div>
      <Button size="lg" block iconRight="arrow"
        onClick={() => router.push(`/checkout/${departure.id}?seats=${count}${roomId ? `&room=${roomId}` : ""}`)}>
        Request to book
      </Button>
      <a className="ti-btn ti-btn--secondary ti-btn--block" href={whatsapp} target="_blank" rel="noreferrer">
        <Icon name="chat" size={17} />Ask on WhatsApp
      </a>
      <p className="ti-li"><Icon name="check" size={15} stroke={3} /><span><b>Nothing to pay now.</b> Pay {operator} after they accept.</span></p>
    </div>
  )
}
