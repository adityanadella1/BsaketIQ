import React, { useMemo, useState } from "react";
import "./BasketIQMainPage.css";

const seedItems = [
  { name: "Milk 1L", qty: 1, price: 62 },
  { name: "Basmati Rice 5kg", qty: 1, price: 420 },
  { name: "Tomatoes", qty: 1, price: 54 }
];

function normalizeName(value) {
  return String(value || "").trim().toLowerCase();
}

function toTitle(value) {
  return String(value || "")
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function currency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount || 0);
}

export default function BasketIQMainPage() {
  const [items, setItems] = useState(seedItems);
  const [nameInput, setNameInput] = useState("");
  const [qtyInput, setQtyInput] = useState(1);

  const estimatedTotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.qty, 0),
    [items]
  );

  const addItem = () => {
    const clean = normalizeName(nameInput);
    const qty = Math.max(1, Number(qtyInput) || 1);
    if (!clean) return;

    setItems((prev) => {
      const idx = prev.findIndex((item) => normalizeName(item.name) === clean);
      const smartUnit = Math.max(18, 22 + clean.length * 4);

      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + qty };
        return next;
      }

      return [...prev, { name: clean, qty, price: smartUnit }];
    });

    setNameInput("");
    setQtyInput(1);
  };

  const removeItem = (index) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const onNameKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addItem();
    }
  };

  return (
    <section className="biq-main-bg">
      <div className="biq-kitchen-overlay" />

      <main className="biq-shell">
        <header className="biq-topbar biq-glass">
          <div className="biq-brand">
            <span className="biq-brand-dot">BIQ</span>
            <div>
              <p className="biq-eyebrow">Smart Grocery Engine</p>
              <h2>BasketIQ</h2>
            </div>
          </div>
          <p className="biq-muted">Delivering to: Your saved address</p>
        </header>

        <section className="biq-content biq-glass">
          <div className="biq-heading-wrap">
            <h1>Build your grocery list</h1>
            <p className="biq-muted">We found a better deal for you starts here.</p>
          </div>

          <div className="biq-grid-2">
            <article className="biq-card">
              <label htmlFor="biq-item-name">Enter items (e.g., milk 2L, rice 5kg)</label>

              <div className="biq-input-row">
                <input
                  id="biq-item-name"
                  type="text"
                  placeholder="Type item name"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onKeyDown={onNameKeyDown}
                />
                <input
                  className="biq-qty"
                  type="number"
                  min={1}
                  value={qtyInput}
                  onChange={(e) => setQtyInput(e.target.value)}
                />
                <button type="button" className="biq-btn biq-btn-solid" onClick={addItem}>
                  Add
                </button>
              </div>

              <div className="biq-list-head">
                <h3>Your list</h3>
                <span className="biq-muted">{items.length} items</span>
              </div>

              <div className="biq-list">
                {items.length === 0 ? (
                  <p className="biq-muted">No items yet. Start typing above.</p>
                ) : (
                  items.map((item, idx) => (
                    <div key={`${item.name}-${idx}`} className="biq-item-row">
                      <span>{toTitle(item.name)} x{item.qty}</span>
                      <button
                        type="button"
                        className="biq-btn-remove"
                        onClick={() => removeItem(idx)}
                      >
                        Remove
                      </button>
                    </div>
                  ))
                )}
              </div>
            </article>

            <article className="biq-card">
              <div className="biq-list-head">
                <h3>Live cart preview</h3>
                <span className="biq-total-chip">{currency(estimatedTotal)}</span>
              </div>

              <div className="biq-preview-list">
                {items.length === 0 ? (
                  <p className="biq-muted">Live preview appears here.</p>
                ) : (
                  items.map((item, idx) => (
                    <div key={`preview-${item.name}-${idx}`} className="biq-preview-row">
                      <span>{toTitle(item.name)} x{item.qty}</span>
                      <strong>{currency(item.price * item.qty)}</strong>
                    </div>
                  ))
                )}
              </div>

              <div className="biq-action-row">
                <button type="button" className="biq-btn biq-btn-outline">Compare Prices</button>
                <button type="button" className="biq-btn biq-btn-solid">Find Best Price</button>
              </div>
            </article>
          </div>
        </section>
      </main>
    </section>
  );
}
