import type { Instrumentation } from "next"

/**
 * One line of JSON per server error, without request headers or bodies, so that
 * the hosting logs (or a monitoring service added later) can alert on them.
 */
export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  console.error(JSON.stringify({
    level: "error",
    at: new Date().toISOString(),
    method: request.method,
    route: context.routePath,
    message: error instanceof Error ? error.message : String(error),
    digest: (error as { digest?: string }).digest,
  }))
}
