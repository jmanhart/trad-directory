import type { CSSProperties } from "react";
import { Card, Pill, SegmentedControl } from "manhart-ui";
import {
  useFeatureFlags,
  type FeatureAudience,
  type FeatureName,
} from "../../../../contexts/FeatureFlagsContext";
import styles from "./FeatureFlagsPage.module.css";
import segmented from "../ui/segmented.module.css";

const AUDIENCE_OPTIONS: { value: FeatureAudience; label: string }[] = [
  { value: "off", label: "Off" },
  { value: "admins", label: "Admins only" },
  { value: "everyone", label: "Everyone" },
];

const EFFECT_LABEL: Record<FeatureAudience, string> = {
  off: "no one",
  admins: "admins only",
  everyone: "everyone",
};

// Card's default fill (--surface200) is the blush tint in the trad theme;
// admin cards sit on white like the rest of the admin surfaces.
const CARD_STYLE = { "--card-bg": "var(--surface000)" } as CSSProperties;

// Pill text colour comes from --text-secondary; trad red for "shipped".
const SHIPPED_PILL_STYLE = {
  "--text-secondary": "var(--accent)",
} as CSSProperties;

export default function FeatureFlagsPage() {
  const { isAdmin, defs, getAudience, setAudience } = useFeatureFlags();
  const names = Object.keys(defs) as FeatureName[];

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <h1 className={styles.title}>Feature Flags</h1>
        <Pill variant="default" size="medium" interactive={false}>
          {isAdmin ? "Viewing as admin" : "Viewing as visitor"}
        </Pill>
      </div>

      <p className={styles.explainer}>
        Control who sees in-progress features. &lsquo;Admins only&rsquo; = this
        admin session; &lsquo;Everyone&rsquo; = all visitors.
      </p>

      <div className={styles.cards}>
        {names.map(name => {
          const def = defs[name];
          const audience = getAudience(name);
          const envName = `VITE_FEATURE_${name.toUpperCase()}`;

          return (
            <Card key={name} style={CARD_STYLE}>
              <section aria-labelledby={`flag-${name}`}>
                <div className={styles.cardHead}>
                  <h2 id={`flag-${name}`} className={styles.cardTitle}>
                    {def.label}
                  </h2>
                  {def.shipped ? (
                    <Pill
                      variant="default"
                      size="medium"
                      interactive={false}
                      style={SHIPPED_PILL_STYLE}
                    >
                      Shipped in this build
                    </Pill>
                  ) : (
                    <Pill variant="tertiary" size="medium" interactive={false}>
                      Not in this build
                    </Pill>
                  )}
                </div>

                <p className={styles.description}>{def.description}</p>

                {!def.shipped && (
                  <p className={styles.notShippedNote}>
                    Code isn&rsquo;t shipped in this build — set{" "}
                    <code className={styles.code}>{envName}=true</code> to
                    enable.
                  </p>
                )}

                {/* SegmentedControl has no `disabled` prop; a disabled
                    fieldset natively disables every segment button. */}
                <fieldset className={styles.audience} disabled={!def.shipped}>
                  <SegmentedControl<FeatureAudience>
                    className={segmented.segmented}
                    aria-label={`${def.label} audience`}
                    options={AUDIENCE_OPTIONS}
                    value={audience}
                    onChange={value => setAudience(name, value)}
                  />
                </fieldset>

                <p className={styles.effect}>
                  Right now: visible to{" "}
                  <strong>
                    {def.shipped ? EFFECT_LABEL[audience] : "no one"}
                  </strong>
                  .
                </p>
              </section>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
