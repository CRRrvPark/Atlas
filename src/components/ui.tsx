import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { forwardRef } from "react";

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function Card({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div
      className={cx("rounded-3xl border border-rule/80 bg-card shadow-[var(--shadow)]", className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function Button({
  children,
  tone = "sage",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "sage" | "ghost" | "clay" | "paper" }) {
  const tones = {
    sage: "bg-sage text-[#f7f2e8] hover:bg-[#32453a]",
    ghost: "bg-transparent text-ink hover:bg-paper-deep/70",
    clay: "bg-clay text-[#f7f2e8] hover:bg-[#74362c]",
    paper: "bg-paper-deep text-ink hover:bg-[#ddd4c3]",
  };
  return (
    <button
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-[15px] transition disabled:opacity-40",
        tones[tone],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[12px] uppercase tracking-[0.16em] text-ink-faint">{label}</span>
      {children}
    </label>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(props, ref) {
  return (
    <input
      ref={ref}
      {...props}
      className={cx(
        "w-full rounded-2xl border border-rule bg-paper px-3.5 py-2.5 text-[16px] outline-none ring-sage/20 focus:ring-4",
        props.className,
      )}
    />
  );
});

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cx(
        "w-full resize-y rounded-2xl border border-rule bg-paper px-3.5 py-2.5 text-[16px] outline-none ring-sage/20 focus:ring-4",
        props.className,
      )}
    />
  );
}

export function Empty({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="px-2 py-8 text-center">
      <p className="serif text-2xl text-ink">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-[15px] leading-6 text-ink-soft">{detail}</p>
    </div>
  );
}

export function PriorityMark({ priority }: { priority: string }) {
  const color =
    priority === "urgent" ? "bg-clay" : priority === "high" ? "bg-brass" : priority === "low" ? "bg-rule" : "bg-sage/40";
  return <span className={cx("mt-2 inline-block h-2 w-2 shrink-0 rounded-full", color)} title={priority} />;
}
