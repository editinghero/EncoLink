interface IconProps {
  className?: string;
}

export function PadlockShieldIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M7.5 10V7.25C7.5 4.62665 9.51472 2.5 12 2.5C14.4853 2.5 16.5 4.62665 16.5 7.25V10"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <rect
        x="4.25"
        y="9.75"
        width="15.5"
        height="11.75"
        rx="4.25"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="2.1"
      />
      <path
        d="M9.8 15.6L11.1 14.3C11.88 13.52 13.15 13.52 13.93 14.3C14.71 15.08 14.71 16.35 13.93 17.13L12.63 18.43"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
      />
      <path
        d="M14.2 15.6L12.9 16.9C12.12 17.68 10.85 17.68 10.07 16.9C9.29 16.12 9.29 14.85 10.07 14.07L11.37 12.77"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BrandLinkMark({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M9.8 14.2L14.2 9.8"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M10.5 7.8L12.5 5.8C14.433 3.867 17.567 3.867 19.5 5.8C21.433 7.733 21.433 10.867 19.5 12.8L17.5 14.8"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M13.5 16.2L11.5 18.2C9.567 20.133 6.433 20.133 4.5 18.2C2.567 16.267 2.567 13.133 4.5 11.2L6.5 9.2"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
