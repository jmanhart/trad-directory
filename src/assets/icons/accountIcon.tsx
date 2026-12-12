import type React from "react";

interface IconProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
}

const AccountIcon: React.FC<IconProps> = ({ className, ...props }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    {...props}
  >
    {/* Head */}
    <circle cx="12" cy="8" r="4" />
    {/* Shoulders */}
    <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" />
  </svg>
);

export default AccountIcon;
