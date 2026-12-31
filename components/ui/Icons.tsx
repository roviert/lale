import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function baseProps(props: IconProps): IconProps {
  return {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    ...props,
  };
}

export function TulipMark(props: IconProps) {
  return (
    <svg viewBox="0 0 32 34" fill="none" aria-hidden="true" {...props}>
      <path
        d="M16 27.5C9.4 24.6 5.4 18.3 5.6 8.2c4.2 1.3 8 4.4 10 9.2l.4 10.1Z"
        fill="currentColor"
      />
      <path
        d="M16 27.5c6.6-2.9 10.6-9.2 10.4-19.3-4.2 1.3-8 4.4-10 9.2l-.4 10.1Z"
        fill="currentColor"
        opacity="0.72"
      />
      <path
        d="M16 27.5c-3.7-5.2-3.8-13 0-20 3.8 7 3.7 14.8 0 20Z"
        fill="var(--accent)"
      />
      <path
        d="M16 27.5v4.2"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" />
    </svg>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M20.4 14.2A8.5 8.5 0 0 1 9.8 3.6a8.5 8.5 0 1 0 10.6 10.6Z" />
    </svg>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M4.5 12h15M13.5 6l6 6-6 6" />
    </svg>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M19.5 12h-15M10.5 6l-6 6 6 6" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="m5 12.5 4.4 4.4L19 6.8" />
    </svg>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function PlayIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M8.2 5.6a1 1 0 0 1 1.5-.86l9.3 5.54a1.4 1.4 0 0 1 0 2.4l-9.3 5.54a1 1 0 0 1-1.5-.86V5.6Z" />
    </svg>
  );
}

export function RotateCcwIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.7-6.2L3.5 8.3" />
      <path d="M3.5 4.2v4.1h4.1" />
    </svg>
  );
}

export function LayersIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <rect x="7.5" y="3.5" width="12" height="15" rx="2.4" />
      <path d="M15.5 20.5h-8a2.5 2.5 0 0 1-2.5-2.5V7" />
      <path d="M11.2 8.5h4.6M11.2 12h3.2" />
    </svg>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </svg>
  );
}

export function CompassIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.6 8.4-2.2 5-5 2.2 2.2-5 5-2.2Z" />
    </svg>
  );
}

export function SparkleIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M11 2.8c.3 4.8 2.2 7.4 8 8.7-5.8 1.3-7.7 3.9-8 8.7-.3-4.8-2.2-7.4-8-8.7 5.8-1.3 7.7-3.9 8-8.7Z" />
      <path
        d="M19.2 16.2c.1 1.7.8 2.6 2.8 3-2 .5-2.7 1.4-2.8 3-.1-1.6-.8-2.5-2.8-3 2-.4 2.7-1.3 2.8-3Z"
        opacity="0.7"
      />
    </svg>
  );
}

export function AlertIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M12 3.8 2.8 19.5h18.4L12 3.8Z" />
      <path d="M12 9.5v4.3M12 16.8v.1" />
    </svg>
  );
}

export function MailIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <rect x="3" y="5.2" width="18" height="13.6" rx="2.6" />
      <path d="m4 7.5 8 5.8 8-5.8" />
    </svg>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.2V12l3.2 2" />
    </svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function ShieldIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M12 3.2 5 6v5.4c0 4.3 2.8 7.6 7 9.4 4.2-1.8 7-5.1 7-9.4V6l-7-2.8Z" />
      <path d="m9 12.1 2.1 2.1 4-4.2" />
    </svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <circle cx="11" cy="11" r="6.6" />
      <path d="m15.9 15.9 4.4 4.4" />
    </svg>
  );
}

export function VolumeIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M4 9.5v5h3.3l4.7 3.9V5.6L7.3 9.5H4Z" />
      <path d="M15.2 9a4.3 4.3 0 0 1 0 6M17.9 6.4a8 8 0 0 1 0 11.2" />
    </svg>
  );
}

export function VolumeXIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M4 9.5v5h3.3l4.7 3.9V5.6L7.3 9.5H4Z" />
      <path d="m15.4 9.6 5 4.8M20.4 9.6l-5 4.8" />
    </svg>
  );
}

export function GridIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </svg>
  );
}

export function BookIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" />
      <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5v-16Z" />
    </svg>
  );
}

export function ListIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M8.5 6h11M8.5 12h11M8.5 18h11" />
      <circle cx="4.5" cy="6" r="1" fill="currentColor" />
      <circle cx="4.5" cy="12" r="1" fill="currentColor" />
      <circle cx="4.5" cy="18" r="1" fill="currentColor" />
    </svg>
  );
}

export function TypeIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M4 7V4h16v3M9 20h6M12 4v16" />
    </svg>
  );
}

export function CreditCardIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="M3 10h18M7 15h3" />
    </svg>
  );
}

export function UserIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  );
}

export function LogoutIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M14 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20H14" />
      <path d="m16.5 8 4 4-4 4M10 12h10.5" />
    </svg>
  );
}

export function StarIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="m12 3.5 2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.8l-5.3 2.8 1-5.8-4.2-4.1 5.9-.9L12 3.5Z" />
    </svg>
  );
}

export function FlameIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M12 3.5c.5 3-1 4.8-2.6 6.4-1.3 1.3-2.4 2.8-2.4 4.9a5 5 0 0 0 10 0c0-2.6-1.2-4.3-2.4-5.7.1 1.6-.6 2.5-1.5 2.9.4-2.9-.2-5.7-1.1-8.5Z" />
    </svg>
  );
}

export function CrownIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="m3 7.5 4.5 4L12 5l4.5 6.5L21 7.5l-2 11H5l-2-11Z" />
    </svg>
  );
}

export function EyeOffIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M3 3l18 18M10.6 6c.5-.1.9-.1 1.4-.1 6 0 9.5 6.1 9.5 6.1a16 16 0 0 1-3.2 3.7M6.2 7.2A15.6 15.6 0 0 0 2.5 12S6 18 12 18c1.5 0 2.9-.3 4.1-.8" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}

export function ShieldCheckIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M12 3 4.5 6v5.5c0 4.8 3.2 8 7.5 9.5 4.3-1.5 7.5-4.7 7.5-9.5V6L12 3Z" />
      <path d="m9 12 2.2 2.2L15.5 10" />
    </svg>
  );
}
