# Product photos

**Easiest way:** save every photo the client sent into `assets/img/raw/` (any file names) and ask Claude to sort them. It can look at each image and map it to the right product and fill.

**Manual way:** put files in `assets/img/products/` and list them on the product in `assets/js/data.js`:

```js
photos: {
  empty:   "assets/img/products/sg2024.jpg",          // box alone, plain background
  cookies: "assets/img/products/sg2024-cookies.jpg",  // key = a fill name from art.js
}
```

Fill keys: `cookies, katli, laddoo, drylad, bhakarwadi, namkeen, mix, almonds, cashews, pista, raisins, candy, chocolate, panjiri, chikki, cake`

Tips: square crops (1:1) work best and look sharpest at about 1200 × 1200 px. Compress to under 200 KB (squoosh.app). If a file is missing, the drawn illustration is shown instead, so nothing breaks.
