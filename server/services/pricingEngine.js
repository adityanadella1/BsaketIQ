const config = require("../config");

const platforms = [
  {
    id: "blinkit",
    name: "Blinkit",
    multiplier: 1.0,
    varianceSeed: 7,
    freeDeliveryAbove: 899,
    deliveryFee: 38,
    serviceFee: 7,
    discountThreshold: 1500,
    discountRate: 0.04,
    eta: "10-18 min"
  },
  {
    id: "zepto",
    name: "Zepto",
    multiplier: 0.97,
    varianceSeed: 13,
    freeDeliveryAbove: 799,
    deliveryFee: 35,
    serviceFee: 6,
    discountThreshold: 1400,
    discountRate: 0.05,
    eta: "8-15 min"
  },
  {
    id: "instamart",
    name: "Instamart",
    multiplier: 1.03,
    varianceSeed: 19,
    freeDeliveryAbove: 999,
    deliveryFee: 42,
    serviceFee: 9,
    discountThreshold: 1600,
    discountRate: 0.035,
    eta: "12-20 min"
  },
  {
    id: "bigbasket",
    name: "BigBasket",
    multiplier: 0.99,
    varianceSeed: 23,
    freeDeliveryAbove: 1200,
    deliveryFee: 28,
    serviceFee: 5,
    discountThreshold: 1800,
    discountRate: 0.06,
    eta: "25-45 min"
  }
];

const catalog = {
  milk: 62,
  "milk 1l": 62,
  eggs: 78,
  bread: 45,
  banana: 52,
  tomatoes: 36,
  potato: 34,
  onions: 39,
  "basmati rice": 420,
  "basmati rice 5kg": 420,
  atta: 240,
  "toor dal": 168,
  "moong dal": 176,
  paneer: 96,
  curd: 44,
  butter: 58,
  sugar: 52,
  salt: 28,
  "olive oil": 560,
  "cooking oil": 182,
  apple: 158,
  orange: 112,
  "green tea": 190,
  coffee: 290,
  tea: 140,
  "chicken breast": 290,
  fish: 240,
  detergent: 210,
  shampoo: 295,
  soap: 45,
  "toilet paper": 210,
  "dishwash liquid": 125,
  spinach: 35,
  cucumber: 31,
  ginger: 44,
  garlic: 52,
  cheese: 135,
  "brown bread": 52
};

function hashString(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) % 2147483647;
  }
  return Math.abs(hash);
}

function getBasePrice(itemName) {
  const clean = itemName.trim().toLowerCase();
  if (catalog[clean]) return catalog[clean];

  const tokens = clean.split(" ");
  for (const size of [4, 3, 2]) {
    if (tokens.length >= size) {
      const maybe = tokens.slice(0, size).join(" ");
      if (catalog[maybe]) return catalog[maybe];
    }
  }

  return 35 + (hashString(clean) % 520);
}

function parseItems(text) {
  return String(text || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const qtyMatch = line.match(/(?:x|qty\s*)(\d+(?:\.\d+)?)/i);
      const qty = qtyMatch ? Number(qtyMatch[1]) : 1;
      const itemName = line
        .replace(/(?:x|qty\s*)\d+(?:\.\d+)?/gi, "")
        .replace(/[,-]+$/g, "")
        .trim()
        .toLowerCase();
      return {
        raw: line,
        name: itemName || line.toLowerCase(),
        quantity: Number.isFinite(qty) && qty > 0 ? qty : 1
      };
    });
}

function availabilityFor(item, platform) {
  const known = catalog[item.name] || catalog[item.name.split(" ").slice(0, 2).join(" ")];
  if (known) return true;
  const score = hashString(`${item.name}-${platform.id}-${platform.varianceSeed}`) % 100;
  return score > 14;
}

function unitPriceFor(item, platform) {
  const base = getBasePrice(item.name);
  const jitter = (hashString(`${item.name}-${platform.id}`) % 11) / 100;
  const direction = hashString(`${platform.id}-${item.name}`) % 2 === 0 ? 1 : -1;
  const priced = base * platform.multiplier * (1 + direction * jitter);
  return Number(Math.max(9, priced).toFixed(2));
}

function computePlatformCharges(subtotal, platform, liveFees) {
  if (liveFees && typeof liveFees === "object") {
    const delivery = Number(liveFees.delivery || 0);
    const service = Number(liveFees.service || 0);
    const discount = Number(liveFees.discount || 0);
    return {
      delivery,
      service,
      discount,
      total: Number((subtotal + delivery + service - discount).toFixed(2))
    };
  }

  const delivery = subtotal >= platform.freeDeliveryAbove ? 0 : platform.deliveryFee;
  const service = subtotal > 0 ? platform.serviceFee : 0;
  const discount = subtotal >= platform.discountThreshold ? subtotal * platform.discountRate : 0;
  return {
    delivery,
    service,
    discount,
    total: Number((subtotal + delivery + service - discount).toFixed(2))
  };
}

function normalizeName(value) {
  return String(value || "").toLowerCase().trim().replace(/\s+/g, " ");
}

async function fetchLiveQuote(platform, items, location) {
  const url = config.connectorUrls[platform.id];
  if (!url) {
    return { active: false, reason: "missing_connector_url" };
  }

  if (typeof fetch !== "function") {
    return { active: false, reason: "fetch_unavailable_runtime" };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(config.connectorApiKey ? { "x-api-key": config.connectorApiKey } : {})
      },
      body: JSON.stringify({
        platform: platform.id,
        items: items.map((item) => ({ name: item.name, quantity: item.quantity })),
        location: location || null
      }),
      signal: controller.signal
    });

    if (!response.ok) {
      return { active: true, reason: `http_${response.status}` };
    }

    const payload = await response.json();
    const rows = Array.isArray(payload.items) ? payload.items : [];
    const byName = new Map(
      rows.map((row) => [normalizeName(row.name), {
        available: row.available !== false,
        unitPrice: typeof row.unitPrice === "number" ? row.unitPrice : null,
        lineTotal: typeof row.lineTotal === "number" ? row.lineTotal : null
      }])
    );

    return {
      active: true,
      ok: true,
      byName,
      fees: payload.fees || null,
      eta: payload.eta || null
    };
  } catch (error) {
    return { active: true, reason: error.name === "AbortError" ? "timeout" : "network_error" };
  } finally {
    clearTimeout(timeout);
  }
}

function optimizeSplit(items) {
  const platformCount = platforms.length;
  let bestPlan = null;

  for (let mask = 1; mask < 1 << platformCount; mask += 1) {
    const selected = platforms.filter((_, idx) => (mask & (1 << idx)) !== 0);
    const assignment = [];
    const subtotals = new Map(selected.map((p) => [p.id, 0]));
    let valid = true;

    for (const item of items) {
      let bestLine = null;
      for (const platform of selected) {
        const line = item.prices[platform.id];
        if (!line.available) continue;
        if (!bestLine || line.lineTotal < bestLine.lineTotal) {
          bestLine = { platformId: platform.id, platformName: platform.name, lineTotal: line.lineTotal };
        }
      }

      if (!bestLine) {
        valid = false;
        break;
      }

      assignment.push({
        itemName: item.name,
        quantity: item.quantity,
        platformId: bestLine.platformId,
        platformName: bestLine.platformName,
        lineTotal: bestLine.lineTotal
      });

      subtotals.set(bestLine.platformId, Number((subtotals.get(bestLine.platformId) + bestLine.lineTotal).toFixed(2)));
    }

    if (!valid) continue;

    let chargeTotal = 0;
    const usedPlatforms = [];

    selected.forEach((platform) => {
      const subtotal = subtotals.get(platform.id);
      if (subtotal <= 0) return;
      const fee = computePlatformCharges(subtotal, platform);
      chargeTotal += fee.total;
      usedPlatforms.push({
        platform,
        subtotal,
        charges: fee
      });
    });

    const planTotal = Number(chargeTotal.toFixed(2));

    if (!bestPlan || planTotal < bestPlan.total) {
      bestPlan = {
        total: planTotal,
        usedPlatforms,
        assignment
      };
    }
  }

  return bestPlan;
}

async function compareCart({ itemsText, splitEnabled = true, location = null }) {
  const items = parseItems(itemsText);

  const liveQuotes = await Promise.all(
    platforms.map((platform) => fetchLiveQuote(platform, items, location))
  );

  const liveByPlatformId = new Map(platforms.map((platform, index) => [platform.id, liveQuotes[index]]));

  const itemRows = items.map((item) => {
    const perPlatform = {};

    platforms.forEach((platform) => {
      const live = liveByPlatformId.get(platform.id);
      const liveRow = live && live.byName ? live.byName.get(normalizeName(item.name)) : null;

      if (liveRow && liveRow.available === false) {
        perPlatform[platform.id] = {
          available: false,
          unitPrice: null,
          lineTotal: null,
          source: "live"
        };
        return;
      }

      if (liveRow && typeof liveRow.unitPrice === "number") {
        const unitPrice = Number(liveRow.unitPrice.toFixed(2));
        const lineTotal = Number(((liveRow.lineTotal || unitPrice * item.quantity)).toFixed(2));
        perPlatform[platform.id] = {
          available: true,
          unitPrice,
          lineTotal,
          source: "live"
        };
        return;
      }

      const available = availabilityFor(item, platform);
      perPlatform[platform.id] = {
        available,
        unitPrice: available ? unitPriceFor(item, platform) : null,
        lineTotal: available ? Number((unitPriceFor(item, platform) * item.quantity).toFixed(2)) : null,
        source: "fallback"
      };
    });

    return {
      ...item,
      prices: perPlatform
    };
  });

  const platformTotals = platforms.map((platform) => {
    let subtotal = 0;
    let missingItems = 0;

    itemRows.forEach((item) => {
      const line = item.prices[platform.id];
      if (!line.available) {
        missingItems += 1;
      } else {
        subtotal += line.lineTotal;
      }
    });

    const live = liveByPlatformId.get(platform.id);
    const fees = computePlatformCharges(subtotal, platform, live && live.fees ? live.fees : null);

    return {
      platform,
      subtotal: Number(subtotal.toFixed(2)),
      missingItems,
      ...fees,
      valid: missingItems === 0,
      total: missingItems === 0 ? fees.total : Number.POSITIVE_INFINITY,
      eta: live && live.eta ? live.eta : platform.eta,
      dataSource: live && live.ok ? "live" : "fallback",
      connectorStatus: live
        ? (live.ok ? "ok" : live.reason || "partial")
        : "fallback"
    };
  });

  const validTotals = platformTotals.filter((entry) => entry.valid);
  const bestSingle = validTotals.length
    ? validTotals.reduce((min, current) => (current.total < min.total ? current : min), validTotals[0])
    : null;

  const splitPlan = splitEnabled ? optimizeSplit(itemRows) : null;

  return {
    items: itemRows,
    platformTotals,
    bestSingle,
    splitPlan,
    connectors: platformTotals.map((row) => ({
      platform: row.platform.id,
      source: row.dataSource,
      status: row.connectorStatus
    }))
  };
}

module.exports = {
  compareCart,
  parseItems
};
