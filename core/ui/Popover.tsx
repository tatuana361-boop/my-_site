"use client";

import { ReactNode, useEffect, useId, useRef, useState } from "react";

type PopoverProps = {
  trigger: ReactNode;
  label?: string;
  hover?: boolean;
  disabled?: boolean;
  className?: string;
  buttonClassName: string;
  panelClassName: string;
  children: (close: () => void) => ReactNode;
};

const focusable = 'button:not([tabindex="-1"]), a[href], input:not([tabindex="-1"]), select, textarea';
const hoverCloseDelay = 250;
const exitDuration = 200;
const motion =
  "transition-[opacity,translate] duration-200 ease-out starting:translate-y-1.5 starting:opacity-0 data-[state=closed]:pointer-events-none data-[state=closed]:translate-y-1.5 data-[state=closed]:opacity-0 motion-reduce:transition-none";

/**
 * Немодальное всплывающее окно у кнопки: страница остаётся доступной, окно закрывается
 * кликом мимо или Escape. Escape помечается обработанным (defaultPrevented), чтобы внешние
 * обработчики — например, закрытие чата — его пропустили.
 *
 * hover: окно открывается наведением мыши и закрывается, когда курсор уходит, — если только
 * по кнопке не кликнули и фокус не внутри окна (человек заполняет поля).
 */
export function Popover({
  trigger,
  label,
  hover = false,
  disabled,
  className = "",
  buttonClassName,
  panelClassName,
  children,
}: PopoverProps) {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const openedByKeyboard = useRef(false);
  const pinned = useRef(false);
  const closeTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  useEffect(() => {
    if (open) return;
    const timer = window.setTimeout(() => setLeaving(false), exitDuration);
    return () => window.clearTimeout(timer);
  }, [open]);

  function show(value: boolean) {
    if (!value && open) setLeaving(true);
    setOpen(value);
  }

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) show(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      show(false);
      buttonRef.current?.focus();
    }
    if (openedByKeyboard.current) panelRef.current?.querySelector<HTMLElement>(focusable)?.focus();
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className={`relative ${className}`}
      onPointerEnter={(event) => {
        if (!hover || disabled || event.pointerType !== "mouse") return;
        window.clearTimeout(closeTimer.current);
        if (!open) {
          openedByKeyboard.current = false;
          pinned.current = false;
          setOpen(true);
        }
      }}
      onPointerLeave={(event) => {
        if (!hover || event.pointerType !== "mouse" || pinned.current) return;
        closeTimer.current = window.setTimeout(() => {
          if (!rootRef.current?.contains(document.activeElement)) show(false);
        }, hoverCloseDelay);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className={buttonClassName}
        aria-label={label}
        title={label}
        aria-expanded={open && !disabled}
        aria-controls={open && !disabled ? panelId : undefined}
        disabled={disabled}
        onClick={(event) => {
          openedByKeyboard.current = event.detail === 0;
          if (hover && open && !pinned.current) {
            pinned.current = true;
            return;
          }
          pinned.current = !open;
          show(!open);
        }}
      >
        {trigger}
      </button>
      {(open || leaving) && !disabled ? (
        <div
          ref={panelRef}
          id={panelId}
          data-state={open ? "open" : "closed"}
          inert={!open}
          className={`${panelClassName} ${motion}`}
        >
          {children(() => show(false))}
        </div>
      ) : null}
    </div>
  );
}
