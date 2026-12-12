import {
  useFeatureFlags,
  type FeatureAudience,
  type FeatureName,
} from "../../../../contexts/FeatureFlagsContext";
import styles from "./FeatureFlagsPage.module.css";

interface AudienceOption {
  value: FeatureAudience;
  label: string;
}

const AUDIENCE_OPTIONS: AudienceOption[] = [
  { value: "off", label: "Off" },
  { value: "admins", label: "Admins only" },
  { value: "everyone", label: "Everyone" },
];

const EFFECT_LABEL: Record<FeatureAudience, string> = {
  off: "no one",
  admins: "admins only",
  everyone: "everyone",
};

export default function FeatureFlagsPage() {
  const { isAdmin, defs, getAudience, setAudience } = useFeatureFlags();
  const names = Object.keys(defs) as FeatureName[];

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <h1 className={styles.title}>Feature Flags</h1>
        <span className={styles.viewerBadge}>
          {isAdmin ? "Viewing as admin" : "Viewing as visitor"}
        </span>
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
            <section key={name} className={styles.card}>
              <div className={styles.cardHead}>
                <h2 className={styles.cardTitle}>{def.label}</h2>
                <span
                  className={`${styles.shipBadge} ${
                    def.shipped ? styles.shipBadgeOn : styles.shipBadgeOff
                  }`}
                >
                  {def.shipped ? "Shipped in this build" : "Not in this build"}
                </span>
              </div>

              <p className={styles.description}>{def.description}</p>

              {!def.shipped && (
                <p className={styles.notShippedNote}>
                  Code isn&rsquo;t shipped in this build — set{" "}
                  <code className={styles.code}>{envName}=true</code> to enable.
                </p>
              )}

              <div
                className={`${styles.segmented} ${
                  def.shipped ? "" : styles.segmentedDisabled
                }`}
                role="group"
                aria-label={`${def.label} audience`}
              >
                {AUDIENCE_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`${styles.segBtn} ${
                      audience === opt.value ? styles.segBtnActive : ""
                    }`}
                    aria-pressed={audience === opt.value}
                    disabled={!def.shipped}
                    onClick={() => setAudience(name, opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <p className={styles.effect}>
                Right now: visible to{" "}
                <strong>{def.shipped ? EFFECT_LABEL[audience] : "no one"}</strong>
                .
              </p>
            </section>
          );
        })}
      </div>
    </div>
  );
}
