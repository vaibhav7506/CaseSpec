import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import styled from 'styled-components';

export interface SplitPaneResizerProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (nextPct: number) => void;
  containerRef: { readonly current: HTMLDivElement | null };
}

const Handle = styled.div<{ $isDragging: boolean }>`
  position: relative;
  width: 10px;
  min-width: 10px;
  cursor: col-resize;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: ${(props) =>
    props.$isDragging ? 'var(--cs-accent-subtle)' : 'transparent'};
  outline: none;
  user-select: none;
  touch-action: none;

  &::before {
    content: '';
    width: ${(props) => (props.$isDragging ? '2px' : '1px')};
    height: 100%;
    background-color: ${(props) =>
      props.$isDragging ? 'var(--cs-accent)' : 'var(--cs-border)'};
    transition: background-color var(--cs-duration-fast) ease;
  }

  &:hover::before {
    width: 2px;
    background-color: var(--cs-accent);
  }

  &:focus-visible {
    outline: 2px solid var(--cs-focus-ring);
    outline-offset: -1px;
    border-radius: 2px;
  }

  @media (max-width: 1199.98px) {
    display: none;
  }
`;

const STEP_PCT = 4;

export function SplitPaneResizer({
  value,
  min = 30,
  max = 70,
  onChange,
  containerRef,
}: SplitPaneResizerProps) {
  const [isDragging, setIsDragging] = useState(false);
  const draggingRef = useRef(false);

  useEffect(() => {
    const handlePointerMove = (event: globalThis.PointerEvent) => {
      if (!draggingRef.current) return;
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawPct = ((event.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.max(min, Math.min(max, Math.round(rawPct)));
      onChange(clamped);
    };

    const handlePointerUp = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      setIsDragging(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [containerRef, max, min, onChange]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    draggingRef.current = true;
    setIsDragging(true);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      onChange(Math.max(min, value - STEP_PCT));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      onChange(Math.min(max, value + STEP_PCT));
    } else if (event.key === 'Home') {
      event.preventDefault();
      onChange(min);
    } else if (event.key === 'End') {
      event.preventDefault();
      onChange(max);
    }
  };

  return (
    <Handle
      role="separator"
      aria-label="Resize studio editor and preview panes"
      aria-orientation="vertical"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      tabIndex={0}
      $isDragging={isDragging}
      onPointerDown={handlePointerDown}
      onKeyDown={handleKeyDown}
      title="Drag or press Left/Right arrow keys to resize panes"
    />
  );
}
