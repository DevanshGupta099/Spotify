const PALETTE = [
  "#1e3a5f",
  "#4c1d95",
  "#7f1d1d",
  "#064e3b",
  "#78350f",
  "#312e81",
  "#831843",
  "#134e4a",
  "#3f3f46",
];

/**
 * Deterministic rich accent color fallback based on title or URL seed.
 */
export const getSeedColor = (seed = "") => {
  if (!seed) return PALETTE[0];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length];
};

/**
 * Sample an image's average vibrant RGB color when CORS allows, falling back gracefully.
 */
export const extractDominantColor = (imageUrl, seed = "") =>
  new Promise((resolve) => {
    const fallback = getSeedColor(seed || imageUrl);
    if (!imageUrl || typeof window === "undefined") {
      resolve(fallback);
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = setTimeout(() => resolve(fallback), 2000);

    img.onload = () => {
      clearTimeout(timer);
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(fallback);
        ctx.drawImage(img, 0, 0, 16, 16);
        const data = ctx.getImageData(0, 0, 16, 16).data;
        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
          const lum = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
          if (lum > 20 && lum < 230) {
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
            count += 1;
          }
        }
        if (!count) return resolve(fallback);
        r = Math.round((r / count) * 0.72);
        g = Math.round((g / count) * 0.72);
        b = Math.round((b / count) * 0.72);
        resolve(`rgb(${r}, ${g}, ${b})`);
      } catch {
        resolve(fallback);
      }
    };

    img.onerror = () => {
      clearTimeout(timer);
      resolve(fallback);
    };

    img.src = imageUrl;
  });
