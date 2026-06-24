/**
 * ZIP Code–Based Product Pricing Backend
 * Simple Express API that returns location-based pricing
 */

const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ─────────────────────────────────────────────
// PRICING RULES ENGINE
// Structure: { zipCode: { price, label, region } }
// Extend this object to add more zip codes / tiers
// ─────────────────────────────────────────────
const ZIP_PRICING_RULES = {
  // Texas
  75028: { price: 1499, label: "$1,499", region: "Texas" },
  75001: { price: 1499, label: "$1,499", region: "Texas" },
  75201: { price: 1499, label: "$1,499", region: "Texas" },

  // New York
  10001: { price: 1699, label: "$1,699", region: "New York" },
  10002: { price: 1699, label: "$1,699", region: "New York" },
  10003: { price: 1699, label: "$1,699", region: "New York" },

  // California
  90210: { price: 1799, label: "$1,799", region: "California" },
  90001: { price: 1799, label: "$1,799", region: "California" },
  94102: { price: 1799, label: "$1,799", region: "California" },
};

// Regional fallbacks based on ZIP prefix
const REGION_PRICING = {
  7: { price: 1499, label: "$1,499", region: "South / Southwest" },
  1: { price: 1699, label: "$1,699", region: "Northeast" },
  9: { price: 1799, label: "$1,799", region: "West Coast" },
  3: { price: 1549, label: "$1,549", region: "Southeast" },
  4: { price: 1549, label: "$1,549", region: "Midwest" },
  5: { price: 1549, label: "$1,549", region: "Midwest" },
  6: { price: 1599, label: "$1,599", region: "Central" },
  8: { price: 1649, label: "$1,649", region: "Mountain" },
  0: { price: 1699, label: "$1,699", region: "Northeast" },
  2: { price: 1649, label: "$1,649", region: "Mid-Atlantic" },
};

// Default price if nothing matches
const DEFAULT_PRICING = { price: 1599, label: "$1,599", region: "Standard" };

// ─────────────────────────────────────────────
// HELPER: resolve price for a given ZIP
// ─────────────────────────────────────────────
function getPricingForZip(zip) {
  const cleanZip = String(zip).trim().replace(/\D/g, "").slice(0, 5);

  if (!cleanZip || cleanZip.length < 5) {
    return { valid: false, error: "Please enter a valid 5-digit ZIP code." };
  }

  // Exact match first
  if (ZIP_PRICING_RULES[cleanZip]) {
    return { valid: true, zip: cleanZip, ...ZIP_PRICING_RULES[cleanZip] };
  }

  // Regional fallback (first digit of ZIP)
  const prefix = cleanZip[0];
  if (REGION_PRICING[prefix]) {
    return { valid: true, zip: cleanZip, ...REGION_PRICING[prefix] };
  }

  return { valid: true, zip: cleanZip, ...DEFAULT_PRICING };
}

// ─────────────────────────────────────────────
// ROUTES
// ─────────────────────────────────────────────

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

/**
 * POST /api/price
 * Body: { zipCode, productId?, variantId? }
 * Returns: pricing information for the given ZIP
 */
app.post("/api/price", (req, res) => {
  const { zipCode, productId, variantId } = req.body;

  if (!zipCode) {
    return res.status(400).json({
      success: false,
      error: "zipCode is required.",
    });
  }

  const pricing = getPricingForZip(zipCode);

  if (!pricing.valid) {
    return res.status(400).json({ success: false, error: pricing.error });
  }

  return res.json({
    success: true,
    zipCode: pricing.zip,
    price: pricing.price,
    formattedPrice: pricing.label,
    region: pricing.region,
    productId: productId || null,
    variantId: variantId || null,
    currency: "USD",
    message: `Price for ZIP ${pricing.zip} (${pricing.region}): ${pricing.label}`,
  });
});

/**
 * GET /api/price?zip=75028&productId=123
 * Alternative GET endpoint (easier for browser testing)
 */
app.get("/api/price", (req, res) => {
  const { zip, zipCode, productId, variantId } = req.query;
  const resolvedZip = zip || zipCode;

  if (!resolvedZip) {
    return res.status(400).json({ success: false, error: "zip is required." });
  }

  const pricing = getPricingForZip(resolvedZip);

  if (!pricing.valid) {
    return res.status(400).json({ success: false, error: pricing.error });
  }

  return res.json({
    success: true,
    zipCode: pricing.zip,
    price: pricing.price,
    formattedPrice: pricing.label,
    region: pricing.region,
    productId: productId || null,
    variantId: variantId || null,
    currency: "USD",
    message: `Price for ZIP ${pricing.zip} (${pricing.region}): ${pricing.label}`,
  });
});

// 404 fallback
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.listen(PORT, () => {
  console.log(`✅ ZIP Pricing API running at http://localhost:${PORT}`);
  console.log(`   Test: GET http://localhost:${PORT}/api/price?zip=75028`);
});

module.exports = app;
