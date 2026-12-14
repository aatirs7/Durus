import { APP_STORE_URL, WEB_APP_URL } from "./config";

/*
  The App Store button. Until APP_STORE_URL is set it says the app is on
  its way and is not a link; set the URL and it becomes a link. (No drawn Apple
  mark: when the listing is live, Apple's official badge belongs here.)
*/
export function AppStoreButton({ className = "btn--primary" }: { className?: string }) {
  if (APP_STORE_URL) {
    return (
      <a className={`btn ${className}`} href={APP_STORE_URL} rel="noopener">
        Get it on the App Store
      </a>
    );
  }
  return (
    <span className={`btn ${className} btn--soon`} role="note">
      Coming soon to the App Store
    </span>
  );
}

/*
  The web app runs on computers only (Safari and iPhone browsers cannot hold
  its database), so on phones and touch screens this button is hidden by CSS
  and the App Store button carries the page.
*/
export function WebButton({ className = "btn--glass" }: { className?: string }) {
  if (!WEB_APP_URL) return null;
  return (
    <a className={`btn ${className} btn--desktop`} href={WEB_APP_URL}>
      Use Durus on the web
    </a>
  );
}
