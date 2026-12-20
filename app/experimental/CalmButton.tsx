"use client";

/* The one button family (his 2026-12-17 calm-chrome order): clear
   liquid glass, emphasis by size/weight only, no solid tinted
   button anywhere. The vendored GlassButton cannot be that button:
   it always swells, and a swelling glass host takes the engine's
   press flash (GLOW amount 3.55 in engine.ts) — on the midnight
   ground every press filled the pill solid periwinkle
   (measured 145,183,255 at press, still azure seconds after
   release), the exact solid tinted button he banned, in a colour
   off the azure palette. GlassButton exposes no optics/swell prop
   to calm it, and the vendored files stay untouched, so the button
   is built here on the exported GlassLayer instead: swell off, so
   a press takes only the soft surface light; hover/press feedback
   is a small CSS scale (.calm-btn in experimental.css). Same sizes,
   tint and fallback face as GlassButton's clear material, so rest
   state is unchanged. */
import {
  Children,
  cloneElement,
  type ButtonHTMLAttributes,
  type ReactElement,
  type ReactNode,
} from "react";
import { GlassLayer, GlassSwap } from "@/components/liquid-glass/glass-layer";

const sizes = {
  sm: "h-8 gap-1.5 px-4 text-[13px]",
  /* md is 44px, not 40: the shipped-app touch floor (mistake #30,
     second surface — the pill fix never reached the button family,
     so Resume/BibTeX/Index pills sat at 40px under a thumb). */
  md: "h-11 gap-2 px-5 text-sm",
  lg: "h-12 gap-2 px-6 text-[15px]",
} as const;

export type CalmButtonProps = {
  children?: ReactNode;
  size?: keyof typeof sizes;
  /** Clear glass: how much tint covers the backdrop (0–1). */
  tint?: number;
  /** Render the glass on the single child element (an <a>) instead of a <button>. */
  asChild?: boolean;
  className?: string;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className">;

export function CalmButton({
  children,
  size = "md",
  tint = 0.42,
  asChild = false,
  className = "",
  type = "button",
  ...rest
}: CalmButtonProps) {
  const classes =
    `calm-btn inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full ` +
    `font-semibold whitespace-nowrap select-none outline-none ` +
    `focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 ` +
    `disabled:cursor-not-allowed disabled:opacity-40 ${sizes[size]} ` +
    /* The look before the glass draws (first paint, and the permanent
       look without WebGL2): GlassButton's clear fallback face. */
    `border border-white/15 bg-white/10 text-white shadow-sm backdrop-blur-md ` +
    `data-[glass-tone=light]:text-neutral-900`;
  /* The glass layer must be the host's first child; the label keeps
     GlassSwap's letter-by-letter change (BibTeX → Copied, ☰ → ✕). */
  const content = (label: ReactNode) => (
    <>
      <GlassLayer
        tint={tint}
        swell={false}
        pull={false}
        optics={{ borderAlpha: 0.1, outlineAlpha: 0.04, refraction: 1.35 }}
      />
      <GlassSwap>{label}</GlassSwap>
    </>
  );
  if (asChild) {
    const child = Children.only(children) as ReactElement<{
      className?: string;
      children?: ReactNode;
    }>;
    return cloneElement(
      child,
      {
        "data-glass-host": "",
        className: `${classes} ${child.props.className ?? ""} ${className}`,
      } as Record<string, unknown>,
      content(child.props.children),
    );
  }
  return (
    <button
      data-glass-host=""
      type={type}
      className={`${classes} ${className}`}
      {...rest}
    >
      {content(children)}
    </button>
  );
}
