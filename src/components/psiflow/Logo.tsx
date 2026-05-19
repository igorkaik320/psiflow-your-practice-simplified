import { Brain } from "lucide-react";

export function Logo({ size = 28, withText = true }: { size?: number; withText?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className="bg-gradient-primary rounded-xl flex items-center justify-center shadow-elegant"
        style={{ width: size + 8, height: size + 8 }}
      >
        <Brain size={size - 4} className="text-primary-foreground" strokeWidth={2.2} />
      </div>
      {withText && (
        <span className="font-bold text-xl tracking-tight bg-gradient-primary bg-clip-text text-transparent">
          PsiFlow
        </span>
      )}
    </div>
  );
}
