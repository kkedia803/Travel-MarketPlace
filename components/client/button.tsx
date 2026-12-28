"use client"

import { useSyncExternalStore, type ComponentProps } from "react"
import { Button as BaseButton } from "@/components/ui"

const subscribe = () => () => {}

/** False in the server-rendered page, true once the page can respond to clicks. */
export function useReady() {
  return useSyncExternalStore(subscribe, () => true, () => false)
}

/** A button that does nothing without scripts stays disabled until they have loaded. */
export function Button({ disabled, ...props }: ComponentProps<typeof BaseButton>) {
  const ready = useReady()
  return <BaseButton {...props} disabled={disabled || !ready} data-waiting={!ready && !disabled ? "" : undefined} />
}
