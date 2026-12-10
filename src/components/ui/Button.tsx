import { type ButtonHTMLAttributes, forwardRef } from "react";
import { ArrowRight } from "lucide-react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  iconRight?: React.ReactNode;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({
    className,
    variant = "primary",
    size = "md",
    iconRight,
    disabled,
    loading,
    children,
    ...props
  }, ref) => {
    const base = "inline-flex items-center justify-center rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none";
    const variants: Record<string, string> = {
      primary: "bg-brand-600 text-white hover:bg-brand-700 focus:ring-brand-500",
      outline: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus:ring-brand-500",
      ghost: "text-slate-600 hover:bg-slate-100 focus:ring-slate-400",
      danger: "bg-lost-600 text-white hover:bg-lost-700 focus:ring-lost-500",
    };
    const sizes: Record<string, string> = {
      sm: "px-3 py-1.5 text-xs",
      md: "px-4 py-2 text-sm",
      lg: "px-6 py-3 text-base",
    };

    return (
      <button
        ref={ref}
        className={`${base} ${variants[variant]} ${sizes[size]} ${className ?? ""}`}
        disabled={disabled || loading}
        {...props}
      >
        {children}
        {loading && (
          <span className="ml-2 h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
        )}
        {iconRight && <span className="ml-2 h-4 w-4 shrink-0">{iconRight}</span>}
      </button>
    );
  },
);

Button.displayName = "Button";

export function LinkButton({
  href,
  children,
  className,
  variant = "primary",
  size = "md",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  variant?: "primary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}) {
  const variants: Record<string, string> = {
    primary: "bg-brand-600 text-white hover:bg-brand-700",
    outline: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
    ghost: "text-slate-600 hover:bg-slate-100",
    danger: "bg-lost-600 text-white hover:bg-lost-700",
  };
  const sizes: Record<string, string> = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
    lg: "px-6 py-3 text-base",
  };

  return (
    <a
      href={href}
      className={`inline-flex items-center justify-center rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${variants[variant]} ${sizes[size]} ${className ?? ""}`}
    >
      {children}
    </a>
  );
}

export const ActionRow = ({ children }: { children: React.ReactNode }) => (
  <div className="flex flex-wrap gap-2">{children}</div>
);

export const PrimaryButton = Button;
export { ArrowRight };
