import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Portal } from './Portal.tsx';
import {
  computeClampedPopoverRect,
  createDoubleToggleGuard,
  getNextOptionIndex,
  type ClampedPopoverRect,
} from './portalLogic.ts';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface SelectMenuProps<T extends string> {
  value: T;
  options: ReadonlyArray<SelectOption<T>>;
  onChange: (next: T) => void;
  align?: 'start' | 'end';
  ariaLabel?: string;
}

function readNativeInlineEndPx(): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 0;
  const raw = window.getComputedStyle(document.documentElement).getPropertyValue('--native-inline-end');
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function Select<T extends string>({
  value,
  options,
  onChange,
  align = 'start',
  ariaLabel,
}: SelectMenuProps<T>) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() => options.findIndex((o) => o.value === value));
  const [position, setPosition] = useState<ClampedPopoverRect>({ top: 0, left: 0, placement: 'bottom' });
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLUListElement | null>(null);
  const toggleGuardRef = useRef(createDoubleToggleGuard());

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    const menu = menuRef.current;
    if (!trigger || !menu) return;
    const rect = trigger.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    const next = computeClampedPopoverRect(
      rect,
      { width: menuRect.width || 180, height: menuRect.height || 160 },
      {
        width: window.innerWidth,
        height: window.innerHeight,
        nativeInlineEndPx: readNativeInlineEndPx(),
      },
      align,
    );
    setPosition(next);
  }, [align]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const selected = options.find((opt) => opt.value === value);

  function handlePointerDown() {
    toggleGuardRef.current.onPointerDown();
    setOpen((prev) => !prev);
  }

  function handleClick() {
    if (!toggleGuardRef.current.shouldToggleOnClick()) return;
    setOpen((prev) => !prev);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      const nextIdx = getNextOptionIndex(options, activeIndex, delta);
      if (nextIdx >= 0) setActiveIndex(nextIdx);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      if (open && activeIndex >= 0 && !options[activeIndex]?.disabled) {
        event.preventDefault();
        onChange(options[activeIndex].value);
        setOpen(false);
      }
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className="cosmos-select-trigger"
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
      >
        <span>{selected?.label ?? value}</span>
      </button>
      {open ? (
        <Portal anchorEl={triggerRef.current}>
          <ul
            ref={menuRef}
            role="listbox"
            data-placement={position.placement}
            className="cosmos-select-menu"
            style={{ top: `${position.top}px`, left: `${position.left}px` }}
          >
            {options.map((opt, idx) => (
              <li
                key={opt.value}
                role="option"
                aria-selected={opt.value === value}
                aria-disabled={opt.disabled || undefined}
                data-active={idx === activeIndex || undefined}
                className="cosmos-select-option"
                onClick={() => {
                  if (opt.disabled) return;
                  onChange(opt.value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                {opt.label}
              </li>
            ))}
          </ul>
        </Portal>
      ) : null}
    </>
  );
}
