import React from 'react';
import type { Level } from '../../shared/contracts/accessScope.ts';

interface IconProps {
  size?: number;
}

export function ModeGridIcon({ size = 15 }: IconProps): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="2" width="4.8" height="4.8" rx="1.2" />
      <rect x="9.2" y="2" width="4.8" height="4.8" rx="1.2" />
      <rect x="2" y="9.2" width="4.8" height="4.8" rx="1.2" />
      <rect x="9.2" y="9.2" width="4.8" height="4.8" rx="1.2" />
    </svg>
  );
}

export function ChevronDownIcon({ size = 12 }: IconProps): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

export function AgentOrbitIcon({ size = 16 }: IconProps): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="8" cy="8" r="5.5" />
      <circle cx="8" cy="8" r="2" fill="currentColor" />
      <circle cx="12" cy="4" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function LevelIcon({ level, size = 15 }: { level: Level; size?: number }): React.JSX.Element {
  switch (level) {
    case 'Absolute':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <circle cx="8" cy="8" r="5.5" />
          <path d="M8 2.5a5.5 5.5 0 0 0 0 11Z" fill="currentColor" />
        </svg>
      );
    case 'L1':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <circle cx="8" cy="8" r="5" />
          <path d="M4 12L12 4" />
        </svg>
      );
    case 'L2':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <circle cx="8" cy="8" r="5.5" />
          <circle cx="8" cy="8" r="2.2" />
        </svg>
      );
    case 'L3':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d="M8 8a1.5 1.5 0 1 1 1.5-1.5A3 3 0 0 1 6.5 10a4.5 4.5 0 0 1-3.5-5" />
          <circle cx="8" cy="8" r="0.8" fill="currentColor" stroke="none" />
          <path d="M12.5 10A4.5 4.5 0 0 1 7 13" />
        </svg>
      );
    case 'L4':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d="M3 11.5C3.5 6.5 7 3.5 13 3" />
          <circle cx="11.5" cy="8.5" r="1.4" fill="currentColor" stroke="none" />
          <circle cx="6.5" cy="11.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'L5':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 2.2l1.7 3.6 3.9.5-2.9 2.7.7 3.9L8 11l-3.4 1.9.7-3.9-2.9-2.7 3.9-.5L8 2.2z" />
        </svg>
      );
    case 'L6':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <circle cx="8" cy="8" r="5.5" />
          <ellipse cx="8" cy="8" rx="2.4" ry="5.5" />
          <path d="M2.5 8h11" />
        </svg>
      );
    case 'L7':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <circle cx="8" cy="8" r="3.5" />
          <path d="M8 2v2.2M8 11.8V14M2 8h2.2M11.8 8H14" />
        </svg>
      );
    case 'L8':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <circle cx="8" cy="5.5" r="2.5" />
          <path d="M3.2 13a4.8 4.8 0 0 1 9.6 0" />
        </svg>
      );
    case 'L9':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
          <rect x="2.5" y="3" width="11" height="10" rx="2" />
          <path d="M2.5 6.5h11" />
        </svg>
      );
    case 'L10':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
          <rect x="2.5" y="3" width="11" height="10" rx="2" />
          <path d="M8 3v10" />
        </svg>
      );
  }
}
