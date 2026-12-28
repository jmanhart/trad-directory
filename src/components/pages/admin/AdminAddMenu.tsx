import { Link } from "react-router-dom";
import { Button, Popover, SidebarItem } from "manhart-ui";
import styles from "./AdminAddMenu.module.css";

const ITEMS: { label: string; path: string }[] = [
  { label: "Artist", path: "/admin/add-artist" },
  { label: "Country", path: "/admin/add-country" },
  { label: "City", path: "/admin/add-city" },
  { label: "Tattoo Shop", path: "/admin/add-shop" },
];

const plusIcon = (
  <svg
    width="14"
    height="14"
    viewBox="0 0 14 14"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <line x1="7" y1="2" x2="7" y2="12" />
    <line x1="2" y1="7" x2="12" y2="7" />
  </svg>
);

interface AdminAddMenuProps {
  /** Icon-only button for the collapsed sidebar rail. */
  collapsed?: boolean;
}

/**
 * "+ Add Item" menu at the foot of the admin sidebar. A Popover, not a
 * Dropdown: it opens upward from the bottom of the viewport (portalled, so
 * the shell's overflow can't clip it) and its trigger is a real accent Button.
 */
export default function AdminAddMenu({ collapsed = false }: AdminAddMenuProps) {
  return (
    <Popover
      aria-label="Add item"
      placement="top"
      width={190}
      className={styles.menu}
      content={({ close }) => (
        <div className={styles.items}>
          {ITEMS.map(item => (
            <SidebarItem
              key={item.path}
              as={Link}
              to={item.path}
              onClick={close}
              className={styles.item}
            >
              {item.label}
            </SidebarItem>
          ))}
        </div>
      )}
    >
      <Button
        type="button"
        variant="accent"
        size="small"
        iconLeft={plusIcon}
        aria-label={collapsed ? "Add item" : undefined}
        title="Add item"
      >
        {collapsed ? null : "Add Item"}
      </Button>
    </Popover>
  );
}
