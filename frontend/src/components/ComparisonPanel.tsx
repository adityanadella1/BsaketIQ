import { CompareSummary } from "../types";

export function ComparisonPanel({
  platforms,
  cheapestPlatform,
  onCompare,
  onFindBest,
  onCheckout,
  loading,
  compareLoading
}: {
  platforms: CompareSummary[];
  cheapestPlatform: string | null;
  onCompare: () => void;
  onFindBest: () => void;
  onCheckout: () => void;
  loading: boolean;
  compareLoading: boolean;
}) {
  return (
    <section className="compare-panel">
      <div className="compare-header">
        <div>
          <p className="eyebrow">Comparison</p>
          <h2>Platform totals</h2>
        </div>
        <button onClick={onCheckout} disabled={!platforms.length || loading || compareLoading}>
          {loading ? "Preparing checkout..." : "Proceed to Checkout"}
        </button>
      </div>
      <div className="compare-action-row">
        <button className="ghost-button" onClick={onCompare} disabled={!platforms.length || compareLoading || loading}>
          {compareLoading ? "Comparing..." : "Compare Prices"}
        </button>
        <button className="primary-button" onClick={onFindBest} disabled={!platforms.length || compareLoading || loading}>
          {compareLoading ? "Finding Best Price..." : "Find Best Price"}
        </button>
      </div>
      <div className="platform-grid">
        {platforms.map((platform) => (
          <article
            key={platform.platform}
            className={`platform-card ${cheapestPlatform === platform.platform ? "best" : ""}`}
          >
            <h3>{platform.platform}</h3>
            <strong>Rs. {platform.total.toFixed(0)}</strong>
            <p>Delivery: {platform.deliveryTime || "Live ETA pending"}</p>
            <p>
              {cheapestPlatform === platform.platform
                ? "Best value"
                : `Save Rs. ${(platform.total - (platforms[0]?.total ?? platform.total)).toFixed(0)}`}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
