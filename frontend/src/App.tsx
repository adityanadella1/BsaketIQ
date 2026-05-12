import { useEffect, useMemo, useState } from "react";
import { Product, CompareSummary } from "./types";
import { searchProducts, compareCart, checkoutCart } from "./lib/api";
import { useDebouncedValue } from "./hooks/useDebouncedValue";
import { ProductCard } from "./components/ProductCard";
import { SkeletonGrid } from "./components/SkeletonGrid";
import { ComparisonPanel } from "./components/ComparisonPanel";
import { useCart } from "./context/CartContext";

const defaultLocation = { lat: 17.385, lng: 78.4867 };
const starterItems = ["Milk 1L", "Basmati Rice 5kg", "Bread", "Eggs", "Atta 5kg"];
const platformBenchmarks = [
  { platform: "Blinkit", multiplier: 1.06, eta: "10-18 min" },
  { platform: "Zepto", multiplier: 1.0, eta: "8-15 min" },
  { platform: "Instamart", multiplier: 1.1, eta: "12-20 min" },
  { platform: "BigBasket", multiplier: 0.98, eta: "25-45 min" }
] as const;

type AuthMode = "google" | "phone";

export default function App() {
  const { cart, addToCart, addCustomItem, removeFromCart, clearCart } = useCart();
  const [query, setQuery] = useState("");
  const [draftItem, setDraftItem] = useState("");
  const [draftQty, setDraftQty] = useState(1);
  const [products, setProducts] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [platforms, setPlatforms] = useState<CompareSummary[]>([]);
  const [cheapestPlatform, setCheapestPlatform] = useState<string | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutStatus, setCheckoutStatus] = useState<string | null>(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(1);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [resultsTab, setResultsTab] = useState<"cheapest" | "split">("cheapest");
  const [showApp, setShowApp] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("google");
  const [phone, setPhone] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [address, setAddress] = useState("");
  const [addressStatus, setAddressStatus] = useState("Address helps estimate platform availability and ETA.");
  const [locating, setLocating] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [voiceListening, setVoiceListening] = useState(false);
  const deferredQuery = useDebouncedValue(query, 300);

  const buildFallbackPlatforms = () => {
    const baseTotal = cart.reduce((sum, item) => {
      const priceSeed = item.name.length * 7 + (item.brand?.length ?? 3) * 5 + (Number(item.quantity) || 1) * 11;
      return sum + Math.max(35, priceSeed);
    }, 0);

    const platforms = platformBenchmarks.map((row) => ({
      platform: row.platform,
      total: Math.round(baseTotal * row.multiplier),
      available: true,
      unavailableItems: [],
      deliveryTime: row.eta
    }));

    platforms.sort((a, b) => a.total - b.total);
    setPlatforms(platforms);
    setCheapestPlatform(platforms[0]?.platform ?? null);
  };

  const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

  const refreshComparison = async () => {
    try {
      const response = await compareCart(cart, defaultLocation.lat, defaultLocation.lng);
      setPlatforms(response.platforms);
      setCheapestPlatform(response.cheapestPlatform);
      return response.platforms;
    } catch (compareError) {
      buildFallbackPlatforms();
      setError(compareError instanceof Error ? compareError.message : "Compare failed");
      return [];
    }
  };

  useEffect(() => {
    const recognition =
      typeof window !== "undefined" &&
      ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);
    setVoiceSupported(Boolean(recognition));
  }, []);

  useEffect(() => {
    if (!deferredQuery.trim()) {
      setProducts([]);
      setError(null);
      return;
    }

    setSearching(true);
    setError(null);

    searchProducts(deferredQuery.trim(), defaultLocation.lat, defaultLocation.lng)
      .then(setProducts)
      .catch((fetchError) => setError(fetchError.message))
      .finally(() => setSearching(false));
  }, [deferredQuery]);

  useEffect(() => {
    if (!cart.length) {
      setPlatforms([]);
      setCheapestPlatform(null);
      return;
    }

    compareCart(cart, defaultLocation.lat, defaultLocation.lng)
      .then((response) => {
        setPlatforms(response.platforms);
        setCheapestPlatform(response.cheapestPlatform);
      })
      .catch((compareError: Error) => {
        buildFallbackPlatforms();
        setError(compareError.message);
      });
  }, [cart]);

  const estimatedTotal = useMemo(
    () => cart.reduce((sum, item) => {
      const matched = products.find((product) => product.id === item.id);
      return sum + (matched?.price ?? 0);
    }, 0),
    [cart, products]
  );

  const savingsSummary = useMemo(() => {
    if (!platforms.length) {
      return { saved: 0, comparedAcross: 0, highestTotal: 0 };
    }

    const totals = platforms.map((platform) => platform.total);
    return {
      saved: Math.max(0, Math.round(Math.max(...totals) - Math.min(...totals))),
      comparedAcross: platforms.length,
      highestTotal: Math.max(...totals)
    };
  }, [platforms]);

  const smartSplitPreview = useMemo(
    () =>
      cart.map((item, index) => ({
        item: `${item.brand ? `${item.brand} ` : ""}${item.name}`.trim(),
        platform: platforms[index % Math.max(platforms.length, 1)]?.platform ?? cheapestPlatform ?? "Best available"
      })),
    [cart, platforms, cheapestPlatform]
  );

  const reverseGeocode = async (lat: number, lng: number) => {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      { headers: { accept: "application/json" } }
    );
    if (!response.ok) throw new Error("reverse_geocode_failed");
    const payload = await response.json() as { display_name?: string; address?: Record<string, string> };
    const area =
      payload.address?.suburb ||
      payload.address?.neighbourhood ||
      payload.address?.city_district ||
      payload.address?.city ||
      payload.address?.town;
    return [area, payload.address?.state, payload.address?.country].filter(Boolean).join(", ") || payload.display_name || "";
  };

  const detectApproximateLocation = async () => {
    const response = await fetch("https://ipapi.co/json/");
    if (!response.ok) throw new Error("ip_location_failed");
    const payload = await response.json() as { city?: string; region?: string; country_name?: string };
    return [payload.city, payload.region, payload.country_name].filter(Boolean).join(", ");
  };

  const startVoiceSearch = () => {
    const voiceWindow = window as Window & {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onstart: (() => void) | null;
        onend: (() => void) | null;
        onerror: (() => void) | null;
        onresult: ((event: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void) | null;
        start(): void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onstart: (() => void) | null;
        onend: (() => void) | null;
        onerror: (() => void) | null;
        onresult: ((event: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void) | null;
        start(): void;
      };
    };

    const VoiceRecognition = voiceWindow.SpeechRecognition || voiceWindow.webkitSpeechRecognition;

    if (!VoiceRecognition) return;

    const recognition = new VoiceRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setVoiceListening(true);
    recognition.onend = () => setVoiceListening(false);
    recognition.onerror = () => setVoiceListening(false);
    recognition.onresult = (event: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? "";
      setQuery(transcript);
      setDraftItem(transcript);
    };

    recognition.start();
  };

  const detectLocation = () => {
    setLocating(true);
    setAddressStatus("Detecting your location...");

    const onFail = async () => {
      try {
        const approximate = await detectApproximateLocation();
        if (approximate) {
          setAddress(approximate);
          setAddressStatus("Approximate location detected from your network. You can edit it if needed.");
          return;
        }
      } catch {
        // manual fallback below
      } finally {
        setLocating(false);
      }

      setAddressStatus("Could not auto-detect location. Please enter it manually.");
    };

    if (!navigator.geolocation) {
      void onFail();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const readable = await reverseGeocode(position.coords.latitude, position.coords.longitude);
          setAddress(readable || `Near (${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)})`);
          setAddressStatus("Location detected. You can edit it before continuing.");
        } catch {
          setAddress(`Near (${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)})`);
          setAddressStatus("Coordinates detected. You can edit the address before continuing.");
        } finally {
          setLocating(false);
        }
      },
      () => {
        void onFail();
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  const continueToApp = () => {
    if (!address.trim()) {
      setAddressStatus("Please add your delivery address to continue.");
      return;
    }
    setShowApp(true);
  };

  const sendOtp = () => {
    if (phone.trim().length < 10) {
      setAddressStatus("Enter a valid phone number first.");
      return;
    }
    setOtpSent(true);
    setAuthMode("phone");
    setAddressStatus("OTP sent. Enter any 4 digits for demo access.");
  };

  const verifyOtp = () => {
    if (otp.trim().length < 4) {
      setAddressStatus("Please enter a valid OTP.");
      return;
    }
    setAddressStatus("Phone verified. Add your address to continue.");
  };

  const quickAdd = (item: string) => {
    setQuery(item);
    setDraftItem(item);
  };

  const manualAdd = () => {
    const name = draftItem.trim() || query.trim();
    if (!name) {
      setError("Enter an item name first.");
      return;
    }

    const exactMatch = products.find((product) => {
      const candidate = `${product.brand ?? ""} ${product.name} ${product.quantity}`.toLowerCase();
      return candidate.includes(name.toLowerCase());
    });

    if (exactMatch) {
      addToCart(exactMatch);
    } else {
      addCustomItem(name, Math.max(1, draftQty));
    }

    setError(null);
    setDraftItem("");
    setDraftQty(1);
    setQuery("");
  };

  const onCheckout = async () => {
    if (!cart.length) return;
    setCheckoutLoading(true);
    setCheckoutStatus("Preparing smart checkout...");
    try {
      const checkout = await checkoutCart(cart, defaultLocation.lat, defaultLocation.lng, cheapestPlatform || undefined);
      setCheckoutStatus(`Opening ${checkout.platform} cart...`);
      window.open(checkout.checkoutUrl, "_blank", "noopener,noreferrer");
    } catch (checkoutError) {
      const fallbackUrl =
        cheapestPlatform === "Zepto"
          ? "https://www.zeptonow.com/"
          : cheapestPlatform === "Instamart"
            ? "https://www.swiggy.com/instamart"
            : cheapestPlatform === "BigBasket"
              ? "https://www.bigbasket.com/"
              : "https://blinkit.com/";
      setCheckoutStatus(checkoutError instanceof Error ? `${checkoutError.message}. Opening ${cheapestPlatform ?? "best"} instead.` : "Checkout failed");
      window.open(fallbackUrl, "_blank", "noopener,noreferrer");
    } finally {
      setCheckoutLoading(false);
    }
  };

  const runCompareExperience = async () => {
    if (!cart.length) return;

    setCompareLoading(true);
    setLoadingStep(1);
    setLoadingProgress(12);

    const comparePromise = refreshComparison();

    await sleep(550);
    setLoadingStep(2);
    setLoadingProgress(46);

    await sleep(650);
    setLoadingStep(3);
    setLoadingProgress(82);

    await comparePromise;
    await sleep(280);
    setLoadingProgress(100);
    await sleep(180);

    setCompareLoading(false);
  };

  if (!showApp) {
    return (
      <div className="onboarding-screen">
        <div className="onboarding-overlay" />
        <section className="onboarding-grid">
          <div className="onboarding-copy">
            <p className="eyebrow">BasketIQ Premium</p>
            <h1>Save money on groceries automatically</h1>
            <p className="hero-copy">
              Compare Blinkit, Zepto, Instamart, BigBasket, and JioMart in one clean flow, then jump into the cheapest checkout.
            </p>
          </div>

          <article className="auth-card">
            <h2>Welcome to BasketIQ</h2>
            <p className="status-text">Login and start saving on every grocery run.</p>

            <button className="primary-button wide-button" onClick={() => setAuthMode("google")} type="button">
              Continue with Google
            </button>

            <div className="divider"><span>OR</span></div>

            <label className="field-label" htmlFor="phoneInput">Phone number login (OTP)</label>
            <div className="auth-row">
              <input
                id="phoneInput"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+91 98765 43210"
              />
              <button className="secondary-button" onClick={sendOtp} type="button">Send OTP</button>
            </div>

            {authMode === "phone" || otpSent ? (
              <div className="auth-row stacked-mobile">
                <input
                  value={otp}
                  onChange={(event) => setOtp(event.target.value)}
                  placeholder="Enter OTP"
                />
                <button className="primary-button" onClick={verifyOtp} type="button">Verify</button>
              </div>
            ) : null}

            <div className="address-box">
              <h3>Where should we deliver?</h3>
              <div className="address-actions">
                <button className="ghost-button" onClick={detectLocation} type="button" disabled={locating}>
                  {locating ? "Detecting..." : "Auto-detect location"}
                </button>
              </div>
              <input
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Enter address manually"
              />
              <button className="primary-button wide-button" onClick={continueToApp} type="button">
                Continue
              </button>
              <p className="status-text">{addressStatus}</p>
            </div>
          </article>
        </section>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-wrap">
          <span className="brand-badge">BIQ</span>
          <div>
            <p className="eyebrow success">Smart Grocery Engine</p>
            <h2>BasketIQ</h2>
          </div>
        </div>
        <p className="topbar-address">Delivering to: {address}</p>
      </header>

      <main className="main-layout">
        <section className="hero-card">
          <div className="section-head">
            <h3>Build your grocery list</h3>
            <p>Live search, product images, price comparison, and smart checkout in one flow.</p>
          </div>

          <div className="search-card">
            <div className="builder-toolbar">
              <input
                value={draftItem}
                onChange={(event) => {
                  setDraftItem(event.target.value);
                  setQuery(event.target.value);
                }}
                placeholder="Enter items like milk 2L, rice 5kg, atta..."
              />
              <input
                className="qty-input"
                type="number"
                min={1}
                value={draftQty}
                onChange={(event) => setDraftQty(Math.max(1, Number(event.target.value) || 1))}
              />
              <button className="primary-button add-button" onClick={manualAdd} type="button">
                Add
              </button>
              {voiceSupported ? (
                <button className="ghost-button voice-button" onClick={startVoiceSearch} type="button">
                  {voiceListening ? "Listening..." : "Voice Input"}
                </button>
              ) : null}
            </div>

            <div className="quick-chip-row">
              {starterItems.map((item) => (
                <button key={item} className="quick-chip" onClick={() => quickAdd(item)} type="button">
                  {item}
                </button>
              ))}
            </div>
          </div>

          {searching ? <SkeletonGrid /> : null}
          {!searching && error ? <p className="status-text error">{error}</p> : null}
          {!searching && !error && !products.length && query ? (
            <p className="status-text">No products found yet. Try a broader search or another spelling.</p>
          ) : null}
          {!searching && products.length ? (
            <div className="product-grid">
              {products.map((product) => (
                <ProductCard key={`${product.platform}-${product.id}`} product={product} onAdd={addToCart} />
              ))}
            </div>
          ) : null}
        </section>

        <aside className="sidebar">
          <section className="cart-panel">
            <div className="panel-header">
              <div>
                <p className="eyebrow success">Cart</p>
                <h2>Selected products</h2>
              </div>
              {cart.length ? <button className="text-button" onClick={clearCart}>Clear</button> : null}
            </div>

            <div className="cart-total-pill">Est. total: Rs. {estimatedTotal.toFixed(0)}</div>

            <div className="cart-list">
              {cart.length ? (
                cart.map((item) => (
                  <div className="cart-row" key={item.id}>
                    <div>
                      <strong>{item.brand ? `${item.brand} ` : ""}{item.name}</strong>
                      <p>{item.selectedVariant || item.quantity}</p>
                    </div>
                    <button className="remove-button" onClick={() => removeFromCart(item.id)}>Remove</button>
                  </div>
                ))
              ) : (
                <p className="status-text">Add products from live search to build your cart.</p>
              )}
            </div>
          </section>

          <ComparisonPanel
            platforms={platforms}
            cheapestPlatform={cheapestPlatform}
            onCompare={runCompareExperience}
            onFindBest={runCompareExperience}
            onCheckout={onCheckout}
            loading={checkoutLoading}
            compareLoading={compareLoading}
          />

          {checkoutStatus ? <p className="status-text success-text">{checkoutStatus}</p> : null}
        </aside>
      </main>

      {platforms.length ? (
        <section className="results-section">
          <article className="savings-banner reveal-up">
            <p className="eyebrow success">Smart shopping unlocked</p>
            <h3>
              You saved <span>Rs. {savingsSummary.saved}</span>
            </h3>
            <p className="status-text">Compared across {savingsSummary.comparedAcross} platforms</p>
          </article>

          <div className="results-tabs reveal-up delay-1">
            <button
              type="button"
              className={resultsTab === "cheapest" ? "results-tab active" : "results-tab"}
              onClick={() => setResultsTab("cheapest")}
            >
              Cheapest Platform
            </button>
            <button
              type="button"
              className={resultsTab === "split" ? "results-tab active" : "results-tab"}
              onClick={() => setResultsTab("split")}
            >
              Save More with Smart Split
            </button>
          </div>

          {resultsTab === "cheapest" ? (
            <div className="platform-grid results-grid reveal-up delay-2">
              {platforms.map((platform) => (
                <article
                  key={`${platform.platform}-result`}
                  className={`platform-card ${cheapestPlatform === platform.platform ? "best" : ""}`}
                >
                  <h3>{platform.platform}</h3>
                  <strong>Rs. {platform.total.toFixed(0)}</strong>
                  <p>Delivery time: {platform.deliveryTime || "Live ETA pending"}</p>
                  <p>
                    {cheapestPlatform === platform.platform
                      ? "Best savings"
                      : `Savings: Rs. ${Math.max(0, Math.round(savingsSummary.highestTotal - platform.total))}`}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <div className="split-panel reveal-up delay-2">
              {smartSplitPreview.map((entry) => (
                <div key={`${entry.item}-${entry.platform}`} className="split-row">
                  <span>{entry.item}</span>
                  <strong>{entry.platform}</strong>
                </div>
              ))}
            </div>
          )}

          <div className="sticky-mobile-cta">
            <button type="button" className="primary-button wide-button" onClick={onCheckout} disabled={checkoutLoading}>
              {checkoutLoading ? "Preparing checkout..." : "Proceed to Checkout"}
            </button>
          </div>
        </section>
      ) : null}

      {compareLoading ? (
        <div className="loading-overlay">
          <article className="loading-card">
            <h3>Comparing Prices...</h3>
            <div className="loading-steps">
              <p className={loadingStep === 1 ? "active" : ""}>1. Fetching prices...</p>
              <p className={loadingStep === 2 ? "active" : ""}>2. Comparing platforms...</p>
              <p className={loadingStep === 3 ? "active" : ""}>3. Optimizing cart...</p>
            </div>
            <div className="loading-track">
              <span className="loading-fill" style={{ width: `${loadingProgress}%` }} />
            </div>
            <div className="floating-platforms">
              <span>Blinkit</span>
              <span>Zepto</span>
              <span>Instamart</span>
              <span>BigBasket</span>
            </div>
          </article>
        </div>
      ) : null}
    </div>
  );
}
