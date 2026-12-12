import AccountIcon from "../../assets/icons/accountIcon";
import CloseIcon from "../../assets/icons/closeIcon";
import styles from "./AccountButton.module.css";

interface AccountButtonProps {
  /** Display name of the signed-in user; falsy → signed-out "Sign in". */
  name?: string | null;
  /** Whether the account panel this button toggles is currently open. */
  isOpen?: boolean;
  onClick: () => void;
  /** Positioning hook for the parent (e.g. absolute placement on the map). */
  className?: string;
}

export default function AccountButton({
  name,
  isOpen = false,
  onClick,
  className,
}: AccountButtonProps) {
  const label = name || "Sign in";
  const ariaLabel = isOpen
    ? "Close account panel"
    : name
      ? "Open account panel"
      : "Sign in";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-expanded={isOpen}
      className={`${styles.button}${isOpen ? ` ${styles.open}` : ""}${
        className ? ` ${className}` : ""
      }`}
    >
      {isOpen ? (
        <CloseIcon className={styles.icon} aria-hidden="true" />
      ) : (
        <AccountIcon className={styles.icon} aria-hidden="true" />
      )}
      <span className={styles.label}>{label}</span>
    </button>
  );
}
