/*
  The two places the public site sends people. One line each, so going
  live is a one line change.

  APP_STORE_URL stays null until Durus is live on the App Store. While it
  is null, the App Store button reads "Coming soon to the App Store" and
  is not a link. When it is set, the same button links there and reads
  "Get it on the App Store".
*/
export const APP_STORE_URL: string | null = "https://apps.apple.com/app/durus-quran-and-arabic/id6805107973";

/* Durus in the browser, built separately from this site. Null hides the
   button until app.durus.space is live. */
export const WEB_APP_URL: string | null = null;

/* The three looks, in the order the app's own picker shows them. */
export const LOOKS = ["flower", "light", "dark"] as const;
export type Look = (typeof LOOKS)[number];
export const LOOK_KEY = "durus-look";
