import { cn } from "cn"
import { LoaderIcon } from "lucide-react"

function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <LoaderIcon data-slot="spinner" role="status" aria-label="Loading" className={cn("inline-block size-4 shrink-0 animate-spin align-middle motion-reduce:animate-none", className)} {...props} />
  )
}

export { Spinner }
