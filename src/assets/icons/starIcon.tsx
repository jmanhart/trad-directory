import type React from "react";

interface StarIconProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
  /** Filled (saved) vs outline (not saved). */
  filled?: boolean;
}

const StarIcon: React.FC<StarIconProps> = ({
  className,
  filled = false,
  ...props
}) => (
  <svg
    viewBox="0 0 24 24"
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    {...props}
  >
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </svg>
);

export default StarIcon;
