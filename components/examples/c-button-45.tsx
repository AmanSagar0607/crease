import type { ComponentProps } from "react"
import { Badge } from "@/components/reui/badge"

import { Button } from "@/components/ui/button"

type CountButtonProps = Omit<ComponentProps<typeof Button>, "variant"> & {
  count?: number
  variant?: "default" | "outline" | "secondary" | "destructive"
  countClassName?: string
}

export function CountBadge({ count, className }: { count: number; className?: string }) {
  return <Badge variant="destructive-outline" size="sm" className={className}>{count}</Badge>
}

export function CountButton({ children, count, countClassName, variant = "outline", ...props }: CountButtonProps) {
  return (
    <Button variant={variant} {...props}>
      {children}
      {count !== undefined && <CountBadge count={count} className={countClassName} />}
    </Button>
  )
}

export function Pattern() {
  return (
    <CountButton count={12} className="gap-2" aria-label="Messages (12)">
      Messages
    </CountButton>
  )
}
