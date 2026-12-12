/* =========================================================================
   Store config + catalogue.
   Rates and carton quantities come from the client's price list
   ("Cristel Clear Acrylic Boxes", GST extra @ 18%). Names, descriptions and
   small-pack pricing are drafts for the client to confirm.
   In the full build this all lives in the database and admin panel.
   ========================================================================= */
const CONFIG = {
  brand: "SG Packaging",            // placeholder: confirm the client's trading name
  phone: "+91 90000 00000",         // placeholder
  whatsapp: "919000000000",         // placeholder, digits only with country code
  email: "orders@example.com",      // placeholder
  city: "Your City, India",         // placeholder
  gst: 0.18,                        // prices are ex-GST; 18% added at checkout
  freeShippingAbove: 2999,          // placeholder: client to decide
  shippingFee: 120,                 // placeholder: real build uses live courier rates
  codFee: 49,
  codLimit: 5000,
};

/*
 * Pack sizes. The list rate is the full-carton (factory) rate.
 * Smaller packs carry a small markup. The multipliers below are
 * PLACEHOLDERS for the client to decide. Packs bigger than a product's
 * carton are hidden automatically.
 */
const PACK_STEPS = [
  { qty: 25,  mult: 1.25, label: "Trial pack" },
  { qty: 50,  mult: 1.15, label: "Shop pack" },
  { qty: 100, mult: 1.08, label: "Business pack" },
];

const CATEGORIES = [
  { id: "sweet",  name: "Sweet & Katli Boxes",   blurb: "Flat clear boxes for kaju katli, barfi and mithai",      tint: "#e6e3dc", shape: "box-flat" },
  { id: "cookie", name: "Cookie & Snack Boxes",  blurb: "Deep boxes for biscuits, cookies, bhakarwadi and namkeen", tint: "#ece2d2", shape: "box-tall" },
  { id: "gift",   name: "Gift & Diamond Boxes",  blurb: "Diamond-lid sets and combo boxes for festive gifting",    tint: "#efe6cc", shape: "diamond" },
  { id: "square", name: "Square & Candy Boxes",  blurb: "Small cubes for candies, dry fruits and return gifts",    tint: "#dde6ea", shape: "cube" },
  { id: "jar",    name: "Round Jars",            blurb: "Round clear jars for mixtures, candies and nuts",          tint: "#dfe7dc", shape: "can-jar" },
  { id: "insert", name: "Gold Trays & Inserts",  blurb: "Cavity trays that keep laddoos and chocolates in place",  tint: "#ece4d0", shape: "insert-round" },
];

const USES = {
  sweets: "Sweets & mithai", dryfruits: "Dry fruits", cookies: "Cookies & biscuits",
  namkeen: "Namkeen & snacks", chocolates: "Chocolates & candy", gifting: "Gifting & hampers", cakes: "Cakes & bakery",
};

/*
 * sizes:  [[label, factory rate per piece (ex-GST)]]
 * photos: { empty: "assets/img/products/sg2001.jpg", cookies: "assets/img/products/sg2001-cookies.jpg" }
 *         Keys are "empty" or a fill name from Art.FILLS.
 */
const PRODUCTS = [
  { id: "sg2024", code: "SG2024", cat: "cookie", shape: "box-long", name: "Biscuit Special Box",
    sizes: [["7 × 3 × 2 in", 22]], mm: "178 × 76 × 51 mm", carton: 125,
    fills: ["cookies", "cake", "namkeen", "chocolate"], uses: ["cookies", "cakes", "namkeen"], tag: "Bestseller",
    desc: "Our most popular box with bakeries. It holds a full row of cookies standing on edge, or a sliced dry fruit cake. The crystal-clear walls show off every piece." },

  { id: "sg2023", code: "SG2023", cat: "sweet", shape: "tray", name: "Panjiri Tray Box 8 × 8",
    sizes: [["8 × 8 × 1.25 in", 36]], mm: "203 × 203 × 32 mm", carton: 94,
    fills: ["panjiri", "drylad", "katli", "laddoo"], uses: ["sweets", "gifting", "dryfruits"], tag: "Festive",
    desc: "A wide, shallow tray box for panjiri, laddoo rows and full trays of katli. The boxes stack neatly on the counter and in cartons." },

  { id: "sg2004", code: "SG2004", cat: "sweet", shape: "box-flat", name: "Sharp Edge Sweet Box",
    sizes: [["6 × 2.5 × 1.25 in", 15]], mm: "152 × 64 × 32 mm", carton: 375,
    fills: ["katli", "mix", "chocolate", "cashews"], uses: ["sweets", "dryfruits", "chocolates"],
    desc: "A slim box with crisp square edges. It holds two rows of kaju katli or a pocket pack of trail mix. A favourite for return gifts." },

  { id: "sg2005", code: "SG2005", cat: "sweet", shape: "box-flat", name: "Round Corner Sweet Box",
    sizes: [["6 × 2.2 × 1.2 in", 13.25]], mm: "152 × 56 × 30 mm", carton: 360,
    fills: ["katli", "chocolate", "mix", "raisins"], uses: ["sweets", "chocolates", "dryfruits"],
    desc: "A softer-looking version of the slim sweet box, with rounded corners. Sized for 8–10 pieces of katli." },

  { id: "sg2007", code: "SG2007", cat: "cookie", shape: "box-tall", name: "Sukhi Bhaji Snack Box",
    sizes: [["6 × 4 × 3 in", 23]], mm: "152 × 102 × 76 mm", carton: 120,
    fills: ["bhakarwadi", "namkeen", "cookies", "mix"], uses: ["namkeen", "cookies"], tag: "Bestseller",
    desc: "A deep box for dry snacks such as bhakarwadi, mathri, sukhi bhaji and assorted biscuits. The lid closes firmly to keep snacks crisp." },

  { id: "sg2025", code: "SG2025", cat: "gift", shape: "diamond", name: "Diamond Lid Box: 12 pc Set",
    sizes: [["6 × 9 in", 46]], mm: "152 × 229 mm", carton: 104,
    fills: ["laddoo", "drylad", "chocolate"], uses: ["gifting", "sweets", "chocolates"], tag: "Premium",
    desc: "A faceted diamond-pattern lid that catches the light. Made as a 12-piece set for laddoos, chocolates and premium mithai gifting." },

  { id: "sg2026", code: "SG2026", cat: "gift", shape: "diamond", name: "Diamond Lid Box: 9 pc Set",
    sizes: [["6 × 6 in", 36]], mm: "152 × 152 mm", carton: 80,
    fills: ["drylad", "laddoo", "chocolate"], uses: ["gifting", "sweets"],
    desc: "The square version of our diamond-lid box, set for 9 pieces. Good for corporate Diwali boxes and wedding sweets." },

  { id: "sg2022", code: "SG2022", cat: "gift", shape: "combo", name: "Combo Box: 3 Compartments",
    sizes: [["10 × 4 × 3 in", 55]], mm: "254 × 102 × 76 mm", carton: 48,
    fills: ["chikki", "drylad", "cookies", "mix"], uses: ["gifting", "sweets", "cookies"], tag: "Gifting",
    desc: "Three sections in one clear box, so you can sell a combo of chikki, laddoo and cookies. Add a ribbon and it's a ready hamper." },

  { id: "sg2001", code: "SG2001", cat: "square", shape: "square-low", name: "Square Box 4 × 4",
    sizes: [["4 × 4 × 2.5 in", 16]], mm: "102 × 102 × 64 mm", carton: 192,
    fills: ["cookies", "almonds", "candy", "namkeen"], uses: ["dryfruits", "cookies", "chocolates"],
    desc: "An all-purpose square box for 100–150 g of dry fruits, candies or cookies. It stacks well and is easy to label." },

  { id: "sg2021", code: "SG2021", cat: "square", shape: "cube", name: "Square Candy Box 3 × 3",
    sizes: [["3 × 3 × 3 in", 15]], mm: "76 × 76 × 76 mm", carton: 250,
    fills: ["candy", "chocolate", "raisins", "pista"], uses: ["chocolates", "dryfruits", "gifting"],
    desc: "A perfect little cube for candies, chocolates and return-gift dry fruits. Fill one, tie a ribbon, and it's done." },

  { id: "sg2010", code: "SG2010", cat: "square", shape: "v-box", name: "V-Shape Nut Box",
    sizes: [["4 × 3 × 3 in", 15]], mm: "102 × 76 × 76 mm", carton: 500,
    fills: ["cashews", "almonds", "pista", "candy"], uses: ["dryfruits", "chocolates"],
    desc: "Tapered walls with a raised dome lid. Nuts look fuller and shelf displays look sharper." },

  { id: "sg2x180", code: "SG2X180", cat: "sweet", shape: "slim", name: "Long Head Box",
    sizes: [["2 × 7.5 × 1 in", 13.25]], mm: "51 × 191 × 25 mm", carton: 380,
    fills: ["chocolate", "katli", "candy"], uses: ["sweets", "chocolates", "gifting"],
    desc: "A long, slim box that holds five sweets or chocolates in a single row. Made for premium single-row packs and favours." },

  { id: "sg2020", code: "SG2020", cat: "jar", shape: "can-jar", name: "Mixture Jar 80 × 90 mm",
    sizes: [["Ø 80 × 90 mm", 15]], mm: "Ø 80 × 90 mm", carton: 200,
    fills: ["namkeen", "mix", "candy", "cashews"], uses: ["namkeen", "dryfruits", "chocolates"],
    desc: "A round clear jar with a press-fit lid. Sized for mixture, roasted nuts and candies." },

  { id: "pp-jar", code: "PP-RJ100", cat: "jar", shape: "pp-jar", name: "PP Round Jar 100 × 90 mm", material: "PP", lids: ["natural"],
    sizes: [["100 × 100 × 90 mm", 15]], mm: "100 × 100 × 90 mm", carton: 150,
    fills: ["namkeen", "mix", "candy", "almonds"], uses: ["namkeen", "dryfruits"],
    desc: "A tough polypropylene round jar. It's less likely to crack and suits everyday namkeen and dry fruit packing." },
];
/* DEMO ITEMS: seen in the client's photos but not on the price list.
   Rates are placeholders until the client confirms them. */
PRODUCTS.push(
  { id: "tray-r16", code: "SG-GT16R", cat: "insert", shape: "insert-round", name: "Gold Cavity Tray: 16 Round", demo: true,
    sizes: [["Fits 8 × 8 in box", 9]], mm: "203 × 203 mm", carton: 200,
    fills: ["laddoo", "drylad", "chocolate"], uses: ["sweets", "gifting", "chocolates"],
    desc: "A gold insert tray with 16 round cavities. It sits inside our clear tray boxes so laddoos and truffles don't roll or crush in transit." },
  { id: "tray-s16", code: "SG-GT16S", cat: "insert", shape: "insert-square", name: "Gold Cavity Tray: 16 Square", demo: true,
    sizes: [["Fits 8 × 8 in box", 9]], mm: "203 × 203 mm", carton: 200,
    fills: ["chocolate", "katli", "drylad"], uses: ["sweets", "gifting", "chocolates"],
    desc: "A gold insert with 16 square cavities, for chocolates, barfi pieces and premium mithai assortments." },
);

PRODUCTS.forEach((p) => { p.material = p.material || "Acrylic"; p.lids = p.lids || ["clear"]; p.photos = p.photos || {}; });

const byId = (id) => PRODUCTS.find((p) => p.id === id);
const catById = (id) => CATEGORIES.find((c) => c.id === id);
const packsFor = (p) => [...PACK_STEPS.filter((k) => k.qty < p.carton), { qty: p.carton, mult: 1, label: "Full carton" }];
