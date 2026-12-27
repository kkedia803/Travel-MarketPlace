import Link from "next/link"
import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react"
import { Icon, type IconName } from "@/components/icon"

export type Variant = "primary" | "secondary" | "dark" | "sun" | "ghost" | "danger"
type Look = { variant?: Variant; size?: "sm" | "lg"; block?: boolean; icon?: IconName; iconRight?: IconName }

const buttonClass = ({ variant = "primary", size, block }: Look) =>
  ["ti-btn", `ti-btn--${variant}`, size && `ti-btn--${size}`, block && "ti-btn--block"].filter(Boolean).join(" ")

function ButtonBody({ icon, iconRight, size, children }: Look & { children: ReactNode }) {
  const px = size === "sm" ? 14 : 17
  return (
    <>
      {icon && <Icon name={icon} size={px} />}
      {children}
      {iconRight && <Icon name={iconRight} size={px} stroke={2.6} />}
    </>
  )
}

export function Button({ variant, size, block, icon, iconRight, loading, children, type = "button", disabled, ...rest }:
  Look & ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  return (
    <button {...rest} type={type} className={`${buttonClass({ variant, size, block })}${loading ? " is-loading" : ""}`}
      disabled={disabled || loading} aria-busy={loading || undefined}>
      {loading && <span className="ti-spin" />}
      <ButtonBody icon={loading ? undefined : icon} iconRight={iconRight} size={size}>{children}</ButtonBody>
    </button>
  )
}

export function ButtonLink({ href, variant, size, block, icon, iconRight, children }: Look & { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={buttonClass({ variant, size, block })}>
      <ButtonBody icon={icon} iconRight={iconRight} size={size}>{children}</ButtonBody>
    </Link>
  )
}

export function Chip({ href, selected, icon, children }: { href: string; selected?: boolean; icon?: IconName; children: ReactNode }) {
  return (
    <Link href={href} className={`ti-chip${selected ? " is-on" : ""}`} aria-current={selected ? "true" : undefined}>
      {icon && <Icon name={icon} size={15} />}
      {children}
    </Link>
  )
}

export type Tone = "neutral" | "info" | "leaf" | "warn" | "danger" | "offer"
export function Tag({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`ti-tag ti-tag--${tone}`}>{children}</span>
}

export function DateTag({ date, large }: { date: string; large?: boolean }) {
  const value = new Date(`${date}T00:00:00Z`)
  const part = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", ...options }).format(value)
  return (
    <span className={`ti-date${large ? " ti-date--lg" : ""}`}>
      <em>{part({ month: "short" })}</em>
      <b>{part({ day: "numeric" })}</b>
      <s>{part({ weekday: "short" })}</s>
    </span>
  )
}

type FieldBase = { label: string; hint?: string; error?: string; icon?: IconName }
type FieldProps = FieldBase &
  (
    | ({ as?: "input" } & InputHTMLAttributes<HTMLInputElement>)
    | ({ as: "textarea" } & TextareaHTMLAttributes<HTMLTextAreaElement>)
    | ({ as: "select"; children: ReactNode } & SelectHTMLAttributes<HTMLSelectElement>)
  )

export function Field(props: FieldProps) {
  const generated = useId()
  const { label, hint, error, icon, ...rest } = props
  const id = rest.id ?? generated
  const shared = { id, "aria-invalid": error ? true : undefined, "aria-describedby": error || hint ? `${id}-d` : undefined }
  let control: ReactNode
  if (rest.as === "textarea") {
    const { as: _as, ...attributes } = rest
    control = <textarea rows={3} {...attributes} {...shared} />
  } else if (rest.as === "select") {
    const { as: _as, children, ...attributes } = rest
    control = <select {...attributes} {...shared}>{children}</select>
  } else {
    const { as: _as, ...attributes } = rest
    control = <input {...attributes} {...shared} />
  }
  return (
    <div className={`ti-field${error ? " has-error" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <div className="ti-field-box">
        {icon && <Icon name={icon} size={17} />}
        {control}
      </div>
      {error ? (
        <p className="ti-field-msg" id={`${id}-d`} role="alert"><Icon name="alert" size={14} />{error}</p>
      ) : hint ? (
        <p className="ti-field-hint" id={`${id}-d`}>{hint}</p>
      ) : null}
    </div>
  )
}

export function Check({ label, hint, card, ...input }:
  { label: ReactNode; hint?: string; card?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  const radio = input.type === "radio"
  return (
    <label className={["ti-check", radio && "ti-check--radio", card && "ti-check--card"].filter(Boolean).join(" ")}>
      <input type="checkbox" {...input} />
      <span className="ti-box">{!radio && <Icon name="check" size={12} stroke={3.5} />}</span>
      <span className="ti-check-text">
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </span>
    </label>
  )
}

const TONE_ICON = { info: "info", warn: "clock", success: "check", danger: "alert" } as const
export function Banner({ tone = "info", title, children, compact }:
  { tone?: keyof typeof TONE_ICON; title: string; children?: ReactNode; compact?: boolean }) {
  return (
    <div className={`ti-banner ti-banner--${tone}${compact ? " ti-banner--compact" : ""}`} role={tone === "danger" ? "alert" : "status"}>
      <span className="ti-banner-ic"><Icon name={TONE_ICON[tone]} size={compact ? 20 : 32} stroke={2.8} /></span>
      <div>
        <h2>{title}</h2>
        {children && <p>{children}</p>}
      </div>
    </div>
  )
}

export function EmptyState({ title, text, error, action }: { title: string; text: string; error?: boolean; action?: ReactNode }) {
  return (
    <div className={`ti-empty${error ? " ti-empty--error" : ""}`} role={error ? "alert" : undefined}>
      <span><Icon name={error ? "alert" : "compass"} size={28} /></span>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  )
}

export function SkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div className="ti-skwrap ti-grid ti-grid--4" role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, index) => (
        <div className="ti-sk" key={index}>
          <i className="ph" /><i style={{ width: "40%" }} /><i /><i style={{ width: "70%" }} /><i className="btn" />
        </div>
      ))}
    </div>
  )
}
