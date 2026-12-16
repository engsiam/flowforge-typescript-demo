type IconProps = { className?: string };

function base(path: React.ReactNode) {
  return function Icon({ className = "h-[18px] w-[18px]" }: IconProps) {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {path}
      </svg>
    );
  };
}

export const IconDashboard = base(
  <>
    <rect x="3.5" y="3.5" width="7" height="9" rx="1" />
    <rect x="13.5" y="3.5" width="7" height="5" rx="1" />
    <rect x="13.5" y="11.5" width="7" height="9" rx="1" />
    <rect x="3.5" y="15.5" width="7" height="5" rx="1" />
  </>,
);

export const IconFolder = base(
  <path d="M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h8A1.5 1.5 0 0 1 20.5 9v8.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-11Z" />,
);

export const IconCheckSquare = base(
  <>
    <rect x="4" y="4" width="16" height="16" rx="2" />
    <path d="m8.5 12.5 2.5 2.5 4.5-5" />
  </>,
);

export const IconColumns = base(
  <>
    <rect x="3.5" y="4" width="17" height="16" rx="2" />
    <path d="M9.2 4v16M14.8 4v16" />
  </>,
);

export const IconActivity = base(<path d="M3.5 12h4l2.5-6 4 12 2.5-6h4" />);

export const IconPlus = base(<path d="M12 5v14M5 12h14" />);

export const IconSearch = base(
  <>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </>,
);

export const IconArrowRight = base(<path d="M4.5 12h15M14 6.5l5.5 5.5-5.5 5.5" />);

export const IconArrowLeft = base(<path d="M19.5 12h-15M10 6.5 4.5 12 10 17.5" />);

export const IconX = base(<path d="m6 6 12 12M18 6 6 18" />);

export const IconCheck = base(<path d="m4.5 12.5 5 5 10-11" />);

export const IconPencil = base(
  <path d="M16.8 4.2a2.1 2.1 0 0 1 3 3L8 19l-4 1 1-4L16.8 4.2Z" />,
);

export const IconTrash = base(
  <>
    <path d="M4.5 6.5h15M9.5 6V4.8A.8.8 0 0 1 10.3 4h3.4a.8.8 0 0 1 .8.8V6" />
    <path d="M6.5 6.5l1 13a1 1 0 0 0 1 .9h7a1 1 0 0 0 1-.9l1-13" />
  </>,
);

export const IconCalendar = base(
  <>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
    <path d="M3.5 9.5h17M8 3v4M16 3v4" />
  </>,
);

export const IconClock = base(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </>,
);

export const IconChevronsLeft = base(
  <path d="m11 6-6 6 6 6M18 6l-6 6 6 6" />,
);

export const IconChevronsRight = base(
  <path d="m13 6 6 6-6 6M6 6l6 6-6 6" />,
);

export const IconEnter = base(
  <path d="M20 5v6a2 2 0 0 1-2 2H6M10 9l-4 4 4 4" />,
);

export const IconLogout = base(
  <>
    <path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3" />
    <path d="m16 17 5-5-5-5M21 12H9" />
  </>,
);

export const IconSun = base(
  <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19" />
  </>,
);

export const IconMoon = base(<path d="M20 13.5A8 8 0 1 1 10.5 4a6.5 6.5 0 0 0 9.5 9.5Z" />);

export const IconDownload = base(
  <path d="M12 4v11M7.5 11.5 12 16l4.5-4.5M4.5 20h15" />,
);

export const IconMessage = base(
  <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H9l-5 4v-14.5Z" />,
);
