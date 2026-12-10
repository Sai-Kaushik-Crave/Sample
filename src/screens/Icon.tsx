import type { ReactNode } from 'react';
import type { Role } from '../game/types';

const PATHS = {
  fingerprint: <path d="M4 11a8 8 0 0 1 16 0M7 12a5 5 0 0 1 10 0c0 4-1 6-3 9M10 12a2 2 0 0 1 4 0c0 4-1 6-3 8M4 15v3M7 15c0 3-1 4-2 5M10 15c0 3-1 5-2 6M20 15c0 2-1 4-2 5" />,
  back: <path d="M15 18l-6-6 6-6" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  up: <path d="M18 15l-6-6-6 6" />,
  down: <path d="M6 9l6 6 6-6" />,
  close: <path d="M18 6L6 18M6 6l12 12" />,
  check: <path d="M20 6L9 17l-5-5" />,
  home: (
    <>
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5.5 9v11.5h13V9" />
      <path d="M10 20.5v-6h4v6" />
    </>
  ),
  sound: (
    <>
      <path d="M11 5L6.5 9H3.5v6h3l4.5 4V5z" />
      <path d="M15.5 8.5a5 5 0 010 7" />
      <path d="M18.5 5.5a9 9 0 010 13" />
    </>
  ),
  mute: (
    <>
      <path d="M11 5L6.5 9H3.5v6h3l4.5 4V5z" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </>
  ),
  timer: (
    <>
      <circle cx="12" cy="13.5" r="7.5" />
      <path d="M12 10v3.5l2.5 1.5M9.5 2.5h5M12 2.5v3.5" />
    </>
  ),
  pause: <path d="M9 5.5v13M15 5.5v13" />,
  play: <path d="M7.5 5l11 7-11 7z" />,
  replay: (
    <>
      <path d="M3.5 12a8.5 8.5 0 102.5-6" />
      <path d="M3.5 4v4.5H8" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.7-3.6 3.3-5.6 6.5-5.6s5.8 2 6.5 5.6" />
      <path d="M15.5 4.6a3.5 3.5 0 010 6.8M18 14.6c2 .7 3.2 2.5 3.6 5.4" />
    </>
  ),
  book: (
    <>
      <path d="M12 6.5C10.5 5 8 4.5 4 4.5v14c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-14c-4 0-6.5.5-8 2z" />
      <path d="M12 6.5v14" />
    </>
  ),
  cards: (
    <>
      <rect x="8" y="3" width="12" height="16" rx="2" />
      <path d="M5.5 6.2l-.9.3a2 2 0 00-1.3 2.5l3.2 10a2 2 0 002.5 1.3l3.5-1.1" />
    </>
  ),
  vote: (
    <>
      <path d="M4 13.5h16V20a1 1 0 01-1 1H5a1 1 0 01-1-1z" />
      <path d="M7 13.5v-9a1 1 0 011-1h8a1 1 0 011 1v9" />
      <path d="M9.5 8.5l2 2 3.5-3.5" />
    </>
  ),
  chat: <path d="M20.5 12a8 8 0 01-11.7 7.1L4 20.5l1.4-4.4A8 8 0 1120.5 12z" />,
  eye: (
    <>
      <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  crown: (
    <>
      <path d="M3.5 8l4.3 3.8L12 5l4.2 6.8L20.5 8l-1.8 10H5.3z" />
      <path d="M5.5 21h13" />
    </>
  ),
  hat: (
    <>
      <path d="M7.5 16V5.3c0-.7.6-1.3 1.3-1.3h6.4c.7 0 1.3.6 1.3 1.3V16" />
      <path d="M7.5 12.5h9" />
      <ellipse cx="12" cy="17.2" rx="9" ry="2.3" />
    </>
  ),
  mask: (
    <>
      <path d="M2.5 9.5c0-1.4 1.2-2.5 2.6-2.4 2.4.2 4.4 1 6.9 1s4.5-.8 6.9-1c1.4-.1 2.6 1 2.6 2.4 0 4-2.4 7-5.4 7-1.9 0-3-1.3-4.1-2.6-1.1 1.3-2.2 2.6-4.1 2.6-3 0-5.4-3-5.4-7z" />
      <path d="M6.3 11.3c.9-.8 2.4-.8 3.2 0M14.5 11.3c.9-.8 2.4-.8 3.2 0" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c1-4.2 4-6.5 7.5-6.5s6.5 2.3 7.5 6.5" />
    </>
  ),
  sparkle: <path d="M12 3l1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6z" />,
  scales: (
    <>
      <path d="M12 3.5v17M8 20.5h8M4.5 6.5h15" />
      <path d="M4.5 6.5L2 13M4.5 6.5L7 13M2 13a2.5 2.5 0 005 0z" />
      <path d="M19.5 6.5L17 13M19.5 6.5L22 13M17 13a2.5 2.5 0 005 0z" />
    </>
  ),
  pencil: (
    <>
      <path d="M4 20l1.2-4.4L16.6 4.2a2.1 2.1 0 013 3L8.2 18.6z" />
      <path d="M14.6 6.2l3.2 3.2M5.2 15.6l3 3" />
    </>
  ),
  magnifier: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M15 15l5.5 5.5" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5v-3a4 4 0 018 0v3" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;

export const ROLE_ICONS: Record<Role, IconName> = {
  civilian: 'person',
  undercover: 'mask',
  mrwhite: 'hat',
};

interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
}

export function Icon({ name, size = 20, className = '' }: IconProps) {
  return (
    <svg
      className={`icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}
