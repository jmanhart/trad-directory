import type { CSSProperties, ReactNode } from "react";
import {
  Alert,
  Button,
  Checkbox,
  FormGroup,
  Label as KitLabel,
  type CheckboxProps,
  type LabelProps,
} from "manhart-ui";
import styles from "./AdminForm.module.css";

/*
  Admin form pieces built on manhart-ui. Fields (FormGroup, Input, Select,
  Combobox, Button) come straight from the kit; this file only adds the trad
  admin look the kit has no prop for: red field labels.
*/

// The admin's field titles are trad red. Kit Label/Checkbox text reads
// --text-secondary / --text-primary, so re-point those tokens locally.
const RED_LABEL = {
  "--text-secondary": "var(--color-primary)",
} as CSSProperties;
const RED_CHECKBOX_LABEL = {
  "--text-primary": "var(--color-primary)",
} as CSSProperties;

export function Label({ style, ...props }: LabelProps) {
  return <KitLabel style={{ ...RED_LABEL, ...style }} {...props} />;
}

/** A kit Checkbox row with the trad red label, spaced like a FormGroup. */
export function CheckboxField(props: CheckboxProps) {
  return (
    <FormGroup style={RED_CHECKBOX_LABEL}>
      <Checkbox {...props} />
    </FormGroup>
  );
}

interface FormAlertProps {
  tone: "success" | "error";
  children: ReactNode;
  /** Shows a Retry button (error tone only). */
  onRetry?: () => void;
  retryLoading?: boolean;
}

/** Form-level result message: kit Alert, with an optional Retry. */
export function FormAlert({
  tone,
  children,
  onRetry,
  retryLoading = false,
}: FormAlertProps) {
  return (
    <Alert tone={tone} style={{ marginBottom: "var(--space-4)" }}>
      {tone === "error" && onRetry ? (
        <span className={styles.alertWithAction}>
          <span>{children}</span>
          <Button
            type="button"
            variant="secondary"
            size="small"
            onClick={onRetry}
            loading={retryLoading}
          >
            Retry
          </Button>
        </span>
      ) : (
        children
      )}
    </Alert>
  );
}
