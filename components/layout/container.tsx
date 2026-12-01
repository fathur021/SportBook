import { cn } from "@/lib/common/utils";

export function Container({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto w-full max-w-page px-4 sm:px-6", className)}
      {...props}
    />
  );
}
