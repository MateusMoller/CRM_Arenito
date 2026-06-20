import { UserRound } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export function WhatsappContactAvatar({
  src,
  fallback,
  className,
}: {
  src?: string | null;
  fallback: string;
  className?: string;
}) {
  return (
    <Avatar className={cn("size-11 border border-background shadow-sm", className)}>
      {src && <AvatarImage src={src} alt={fallback} className="object-cover" />}
      <AvatarFallback className="bg-emerald-100 text-sm font-semibold text-emerald-900">
        {fallback ? fallback : <UserRound className="size-4" />}
      </AvatarFallback>
    </Avatar>
  );
}
