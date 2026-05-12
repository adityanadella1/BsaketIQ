const catalog = [
  "milk 1L", "milk 2L", "eggs", "bread", "basmati rice 5kg", "toor dal", "moong dal",
  "atta 5kg", "curd", "paneer", "onions", "potato", "tomatoes", "banana", "apple",
  "olive oil", "cooking oil", "detergent", "shampoo", "soap", "green tea", "coffee"
];

const basePrices = {
  milk: 62,
  eggs: 78,
  bread: 45,
  "basmati rice 5kg": 420,
  "toor dal": 168,
  "moong dal": 176,
  "atta 5kg": 240,
  curd: 44,
  paneer: 96,
  onions: 39,
  potato: 34,
  tomatoes: 36,
  banana: 52,
  apple: 158,
  "olive oil": 560,
  "cooking oil": 182,
  detergent: 210,
  shampoo: 295,
  soap: 45,
  "green tea": 190,
  coffee: 290
};

const state = {
  user: null,
  address: "",
  items: [],
  comparison: null,
  activeTab: "cheapest"
};

const onboardingScreen = document.getElementById("onboardingScreen");
const appShell = document.getElementById("appShell");
const heroHeading = document.getElementById("heroHeading");
const loginCard = document.getElementById("loginCard");
const googleLoginBtn = document.getElementById("googleLoginBtn");
const sendOtpBtn = document.getElementById("sendOtpBtn");
const verifyOtpBtn = document.getElementById("verifyOtpBtn");
const otpWrap = document.getElementById("otpWrap");
const addressStep = document.getElementById("addressStep");
const autoDetectBtn = document.getElementById("autoDetectBtn");
const continueToAppBtn = document.getElementById("continueToAppBtn");
const phoneInput = document.getElementById("phoneInput");
const otpInput = document.getElementById("otpInput");
const addressInput = document.getElementById("addressInput");
const addressStatus = document.getElementById("addressStatus");
const userAddressText = document.getElementById("userAddressText");

const itemInput = document.getElementById("itemInput");
const qtyInput = document.getElementById("qtyInput");
const addItemBtn = document.getElementById("addItemBtn");
const suggestionBox = document.getElementById("suggestionBox");
const editableList = document.getElementById("editableList");
const listCount = document.getElementById("listCount");
const cartPreview = document.getElementById("cartPreview");
const estimatedTotal = document.getElementById("estimatedTotal");
const compareBtn = document.getElementById("compareBtn");
const findBestBtn = document.getElementById("findBestBtn");

const loadingOverlay = document.getElementById("loadingOverlay");
const progressBar = document.getElementById("progressBar");
const step1 = document.getElementById("step1");
const step2 = document.getElementById("step2");
const step3 = document.getElementById("step3");

const resultsScreen = document.getElementById("resultsScreen");
const savedAmount = document.getElementById("savedAmount");
const savingsSubtext = document.getElementById("savingsSubtext");
const tabCheapest = document.getElementById("tabCheapest");
const tabSplit = document.getElementById("tabSplit");
const cheapestView = document.getElementById("cheapestView");
const splitView = document.getElementById("splitView");
const platformCards = document.getElementById("platformCards");
const splitAssignments = document.getElementById("splitAssignments");
const proceedCheckoutBtn = document.getElementById("proceedCheckoutBtn");

const checkoutScreen = document.getElementById("checkoutScreen");
const checkoutGroups = document.getElementById("checkoutGroups");
const checkoutTotal = document.getElementById("checkoutTotal");
const etaRange = document.getElementById("etaRange");
const openPlatformBtns = document.getElementById("openPlatformBtns");
const confettiLayer = document.getElementById("confettiLayer");

function inr(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value || 0);
}

function titleCase(text) {
  return String(text || "")
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function normalizeName(text) {
  return String(text || "").trim().toLowerCase();
}

function getBasePrice(itemName) {
  const key = normalizeName(itemName);
  if (basePrices[key]) return basePrices[key];
  return 35 + ((key.length * 19) % 180);
}

function splitHeroWords() {
  if (!heroHeading) return;
  const words = heroHeading.textContent.trim().split(/\s+/);
  heroHeading.textContent = "";
  words.forEach((word, index) => {
    const span = document.createElement("span");
    span.textContent = `${word} `;
    span.style.display = "inline-block";
    span.style.opacity = "0";
    span.style.transform = "translateY(18px) scale(0.95)";
    span.style.transition = "opacity 0.5s ease, transform 0.5s ease";
    span.style.transitionDelay = `${0.08 * index}s`;
    heroHeading.appendChild(span);
  });

  requestAnimationFrame(() => {
    heroHeading.querySelectorAll("span").forEach((span) => {
      span.style.opacity = "1";
      span.style.transform = "translateY(0) scale(1)";
    });
    if (loginCard) {
      loginCard.style.transition = "opacity 0.5s ease, transform 0.5s ease";
      loginCard.style.transitionDelay = `${0.08 * words.length + 0.15}s`;
      loginCard.style.opacity = "1";
      loginCard.style.transform = "translateY(0)";
    }
  });
}

function setupScrollReveal() {
  const revealNodes = document.querySelectorAll(".reveal");
  if (!revealNodes.length) return;

  if (!("IntersectionObserver" in window)) {
    revealNodes.forEach((node) => node.classList.add("visible"));
    return;
  }

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const delayIndex = Number(entry.target.dataset.stagger || 0);
      entry.target.style.transitionDelay = `${delayIndex * 0.1}s`;
      entry.target.classList.add("visible");
      obs.unobserve(entry.target);
    });
  }, { threshold: 0.14 });

  revealNodes.forEach((node) => observer.observe(node));
}

function setupParallax() {
  // Depth/parallax disabled per latest UI direction.
}

function showAddressStep() {
  addressStep.classList.remove("hidden");
  addressStatus.textContent = "Address helps estimate platform availability and ETA.";
}

function completeOnboarding() {
  const address = addressInput.value.trim();
  if (!address) {
    addressStatus.textContent = "Please add your address to continue.";
    return;
  }

  state.address = address;
  userAddressText.textContent = `Delivering to: ${address}`;
  onboardingScreen.classList.add("hidden");
  appShell.classList.remove("hidden");
  document.body.classList.add("main-mode");
  requestAnimationFrame(() => {
    setupScrollReveal();
    setupParallax();
  });
}

googleLoginBtn.addEventListener("click", () => {
  state.user = { name: "Google User" };
  showAddressStep();
});

sendOtpBtn.addEventListener("click", () => {
  if (phoneInput.value.trim().length < 10) {
    addressStatus.textContent = "Enter a valid phone number first.";
    return;
  }
  otpWrap.classList.remove("hidden");
  addressStatus.textContent = "OTP sent. Use any 4+ digits for this demo.";
});

verifyOtpBtn.addEventListener("click", () => {
  if (otpInput.value.trim().length < 4) {
    addressStatus.textContent = "Please enter a valid OTP.";
    return;
  }
  state.user = { name: "Phone User" };
  showAddressStep();
  addressStatus.textContent = "Phone verified successfully.";
});

autoDetectBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    addressStatus.textContent = "Location services not available. Please enter manually.";
    return;
  }

  addressStatus.textContent = "Detecting your location...";
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = pos.coords.latitude.toFixed(4);
      const lng = pos.coords.longitude.toFixed(4);
      addressInput.value = `Near (${lat}, ${lng})`;
      addressStatus.textContent = "Location detected. You can edit it if needed.";
    },
    () => {
      addressStatus.textContent = "Could not auto-detect. Please enter manually.";
    },
    { enableHighAccuracy: true, timeout: 7000 }
  );
});

continueToAppBtn.addEventListener("click", completeOnboarding);

function renderSuggestions(query) {
  const q = normalizeName(query);
  if (!q) {
    suggestionBox.style.display = "none";
    suggestionBox.innerHTML = "";
    return;
  }

  const matches = catalog.filter((item) => normalizeName(item).includes(q)).slice(0, 6);
  if (!matches.length) {
    suggestionBox.style.display = "none";
    suggestionBox.innerHTML = "";
    return;
  }

  suggestionBox.innerHTML = matches
    .map((item) => `<div class="suggestion-item" data-item="${item}">${item}</div>`)
    .join("");
  suggestionBox.style.display = "block";
}

function renderItems() {
  listCount.textContent = `${state.items.length} item${state.items.length === 1 ? "" : "s"}`;
  editableList.innerHTML = "";
  cartPreview.innerHTML = "";

  if (!state.items.length) {
    editableList.innerHTML = '<p class="muted">No items yet. Start typing above.</p>';
    cartPreview.innerHTML = '<p class="muted">Live preview appears here.</p>';
    estimatedTotal.textContent = inr(0);
    return;
  }

  let total = 0;

  state.items.forEach((item, idx) => {
    const itemPrice = getBasePrice(item.name) * item.qty;
    total += itemPrice;

    const row = document.createElement("article");
    row.className = "item-row";
    row.innerHTML = `
      <div class="item-row-grid">
        <input data-role="name" data-idx="${idx}" value="${item.name}" />
        <input data-role="qty" data-idx="${idx}" type="number" min="1" value="${item.qty}" />
        <button class="remove-btn" data-role="remove" data-idx="${idx}">Remove</button>
      </div>
    `;
    editableList.appendChild(row);

    const preview = document.createElement("article");
    preview.className = "preview-row";
    preview.innerHTML = `<span>${titleCase(item.name)} x${item.qty}</span><strong>${inr(itemPrice)}</strong>`;
    cartPreview.appendChild(preview);
  });

  estimatedTotal.textContent = inr(total);
}

function addItem(name, qty) {
  const clean = normalizeName(name);
  const quantity = Math.max(1, Number(qty) || 1);
  if (!clean) return;

  const existing = state.items.find((item) => normalizeName(item.name) === clean);
  if (existing) {
    existing.qty += quantity;
  } else {
    state.items.push({ name: clean, qty: quantity });
  }

  itemInput.value = "";
  qtyInput.value = "1";
  renderSuggestions("");
  renderItems();
}

addItemBtn.addEventListener("click", () => addItem(itemInput.value, qtyInput.value));

itemInput.addEventListener("input", (event) => renderSuggestions(event.target.value));

itemInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    addItem(itemInput.value, qtyInput.value);
  }
});

suggestionBox.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const picked = target.dataset.item;
  if (!picked) return;
  addItem(picked, qtyInput.value);
});

editableList.addEventListener("input", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  const idx = Number(target.dataset.idx);
  const role = target.dataset.role;
  if (!Number.isFinite(idx) || idx < 0 || !state.items[idx]) return;

  if (role === "name") state.items[idx].name = normalizeName(target.value);
  if (role === "qty") state.items[idx].qty = Math.max(1, Number(target.value) || 1);

  renderItems();
});

editableList.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const idx = Number(target.dataset.idx);
  const role = target.dataset.role;
  if (role !== "remove" || !Number.isFinite(idx)) return;
  state.items.splice(idx, 1);
  renderItems();
});

async function callCompareApi(splitEnabled = true) {
  const itemsText = state.items.map((item) => `${item.name} x${item.qty}`).join("\n");
  if (!itemsText.trim()) return null;

  try {
    const response = await fetch("/api/compare", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ itemsText, splitEnabled })
    });
    if (!response.ok) throw new Error("compare_failed");
    return await response.json();
  } catch (_error) {
    return fallbackCompare(splitEnabled);
  }
}

function fallbackCompare(splitEnabled) {
  const platforms = [
    { id: "blinkit", name: "Blinkit", m: 1.0, eta: "12 min" },
    { id: "zepto", name: "Zepto", m: 0.96, eta: "10 min" },
    { id: "instamart", name: "Instamart", m: 1.03, eta: "15 min" },
    { id: "bigbasket", name: "BigBasket", m: 0.98, eta: "28 min" }
  ];

  const items = state.items.map((item) => {
    const prices = {};
    platforms.forEach((p) => {
      const unit = Number((getBasePrice(item.name) * p.m).toFixed(2));
      prices[p.id] = { available: true, lineTotal: Number((unit * item.qty).toFixed(2)) };
    });
    return { name: item.name, quantity: item.qty, prices };
  });

  const platformTotals = platforms.map((p) => {
    const subtotal = items.reduce((sum, item) => sum + item.prices[p.id].lineTotal, 0);
    return {
      platform: p,
      valid: true,
      eta: p.eta,
      dataSource: "fallback",
      delivery: 25,
      service: 6,
      total: Number((subtotal + 31).toFixed(2))
    };
  });

  const bestSingle = platformTotals.reduce((min, cur) => (cur.total < min.total ? cur : min), platformTotals[0]);
  const splitPlan = splitEnabled
    ? {
        total: bestSingle.total,
        assignment: items.map((it) => ({ itemName: it.name, quantity: it.quantity, platformName: bestSingle.platform.name }))
      }
    : null;

  return { items, platformTotals, bestSingle, splitPlan, connectors: [] };
}

function setLoadingStep(active) {
  [step1, step2, step3].forEach((step, index) => {
    step.classList.toggle("active", index + 1 === active);
  });
}

async function runLoadingSequence() {
  loadingOverlay.classList.remove("hidden");
  setLoadingStep(1);
  progressBar.style.width = "10%";

  await new Promise((resolve) => setTimeout(resolve, 650));
  setLoadingStep(2);
  progressBar.style.width = "46%";

  await new Promise((resolve) => setTimeout(resolve, 700));
  setLoadingStep(3);
  progressBar.style.width = "82%";

  await new Promise((resolve) => setTimeout(resolve, 600));
  progressBar.style.width = "100%";

  await new Promise((resolve) => setTimeout(resolve, 220));
  loadingOverlay.classList.add("hidden");
}

function animateSavings(target) {
  const duration = 1200;
  const start = performance.now();

  function tick(now) {
    const progress = Math.min(1, (now - start) / duration);
    const value = Math.round(target * (1 - Math.pow(1 - progress, 2)));
    savedAmount.textContent = inr(value);
    if (progress < 1) requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

function burstConfetti() {
  confettiLayer.innerHTML = "";
  const colors = ["#2cb67d", "#f0d06c", "#8fd6b3", "#ffe08e", "#1f8f61"];

  for (let i = 0; i < 70; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDelay = `${Math.random() * 0.25}s`;
    confettiLayer.appendChild(piece);
  }

  setTimeout(() => {
    confettiLayer.innerHTML = "";
  }, 1800);
}

function showResults(result) {
  state.comparison = result;
  resultsScreen.classList.remove("hidden");
  resultsScreen.classList.add("visible");

  const validTotals = result.platformTotals.filter((p) => p.valid);
  const highest = validTotals.reduce((max, row) => (row.total > max ? row.total : max), 0);
  const bestTotal = result.splitPlan && result.splitPlan.total < result.bestSingle.total ? result.splitPlan.total : result.bestSingle.total;
  const savings = Math.max(0, Math.round(highest - bestTotal));

  animateSavings(savings);
  savingsSubtext.textContent = `Compared across ${result.platformTotals.length} platforms`;

  platformCards.innerHTML = "";
  result.platformTotals.forEach((row) => {
    const card = document.createElement("article");
    card.className = `platform-card ${result.bestSingle && row.platform.id === result.bestSingle.platform.id ? "best" : ""} reveal`;
    card.innerHTML = `
      <h4>${row.platform.name}</h4>
      <p class="price">${row.valid ? inr(row.total) : "N/A"}</p>
      <p>Delivery time: ${row.eta || "--"}</p>
      <p>Savings: ${row.valid ? inr(Math.max(0, highest - row.total)) : "--"}</p>
    `;
    platformCards.appendChild(card);
  });

  splitAssignments.innerHTML = "";
  const assignments = result.splitPlan && result.splitPlan.assignment ? result.splitPlan.assignment : [];
  if (!assignments.length) {
    splitAssignments.innerHTML = '<div class="split-row"><span>No split needed</span><strong>Cheapest platform already selected</strong></div>';
  } else {
    assignments.forEach((line) => {
      const row = document.createElement("div");
      row.className = "split-row";
      row.innerHTML = `<span>${titleCase(line.itemName)} x${line.quantity}</span><strong>${line.platformName}</strong>`;
      splitAssignments.appendChild(row);
    });
  }

  burstConfetti();
  setupScrollReveal();
  resultsScreen.scrollIntoView({ behavior: "smooth", block: "start" });
}

function groupAssignments(assignments) {
  const grouped = new Map();
  assignments.forEach((line) => {
    if (!grouped.has(line.platformName)) grouped.set(line.platformName, []);
    grouped.get(line.platformName).push(`${titleCase(line.itemName)} x${line.quantity}`);
  });
  return grouped;
}

function renderCheckout() {
  if (!state.comparison) return;

  const split = state.comparison.splitPlan;
  const assignments = split && split.assignment
    ? split.assignment
    : state.items.map((it) => ({ itemName: it.name, quantity: it.qty, platformName: state.comparison.bestSingle.platform.name }));

  const grouped = groupAssignments(assignments);
  checkoutGroups.innerHTML = "";
  openPlatformBtns.innerHTML = "";

  grouped.forEach((items, platform) => {
    const card = document.createElement("article");
    card.className = "checkout-card";
    card.innerHTML = `
      <h4>${platform}</h4>
      <p class="muted">ETA: ${platform === "BigBasket" ? "25-30 min" : "10-18 min"}</p>
      <ul>${items.map((it) => `<li>${it}</li>`).join("")}</ul>
    `;
    checkoutGroups.appendChild(card);

    const url = platform.toLowerCase().includes("blinkit")
      ? "https://blinkit.com"
      : platform.toLowerCase().includes("zepto")
        ? "https://www.zeptonow.com"
        : platform.toLowerCase().includes("instamart")
          ? "https://www.swiggy.com/instamart"
          : "https://www.bigbasket.com";

    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "btn btn-light";
    link.textContent = `Open ${platform}`;
    openPlatformBtns.appendChild(link);
  });

  checkoutTotal.textContent = inr((split && split.total) || state.comparison.bestSingle.total || 0);
  etaRange.textContent = `Estimated Delivery Time: ${grouped.size > 1 ? "18–25" : "12–18"} mins`;

  checkoutScreen.classList.remove("hidden");
  checkoutScreen.classList.add("visible");
  setupScrollReveal();
  checkoutScreen.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function compareOnly() {
  if (!state.items.length) return;
  const result = await callCompareApi(false);
  if (!result) return;
  showResults(result);
}

async function findBestPriceFlow() {
  if (!state.items.length) return;
  const comparePromise = callCompareApi(true);
  await runLoadingSequence();
  const result = await comparePromise;
  if (!result) return;
  showResults(result);
}

compareBtn.addEventListener("click", compareOnly);
findBestBtn.addEventListener("click", findBestPriceFlow);
proceedCheckoutBtn.addEventListener("click", renderCheckout);

tabCheapest.addEventListener("click", () => {
  state.activeTab = "cheapest";
  tabCheapest.classList.add("active");
  tabSplit.classList.remove("active");
  cheapestView.classList.remove("hidden");
  splitView.classList.add("hidden");
});

tabSplit.addEventListener("click", () => {
  state.activeTab = "split";
  tabSplit.classList.add("active");
  tabCheapest.classList.remove("active");
  splitView.classList.remove("hidden");
  cheapestView.classList.add("hidden");
});

window.addEventListener("resize", () => {
  if (window.matchMedia("(max-width: 900px)").matches) {
    document.querySelectorAll(".parallax-layer").forEach((layer) => {
      layer.style.transform = "translateY(0)";
    });
  }
});

renderItems();
splitHeroWords();
setupScrollReveal();
setupParallax();
