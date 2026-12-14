import { APP_STORE_URL, WEB_APP_URL } from "./config";

function AppleMark() {
  return (
    <svg width="17" height="20" viewBox="0 0 17 20" aria-hidden="true" fill="currentColor">
      <path d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9C3.6 4.8 2 5.8 1.1 7.3c-1.9 3.2-.5 8 1.3 10.6.9 1.3 1.9 2.7 3.3 2.6 1.3-.1 1.8-.8 3.4-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.2-2.6 1-1.5 1.4-2.9 1.4-3-.1 0-2.9-1.1-3-4.3zM11.5 3c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.1.1 2.3-.6 3-1.5z" />
    </svg>
  );
}

/*
  The App Store button. Until APP_STORE_URL is set it says the app is on
  its way and is not a link; set the URL and it becomes the real thing.
*/
export function AppStoreButton({ className = "btn--primary" }: { className?: string }) {
  if (APP_STORE_URL) {
    return (
      <a className={`btn ${className}`} href={APP_STORE_URL} rel="noopener">
        <AppleMark />
        Get it on the App Store
      </a>
    );
  }
  return (
    <span className={`btn ${className} btn--soon`} role="note">
      <AppleMark />
      Coming soon to the App Store
    </span>
  );
}

export function WebButton({ className = "btn--glass" }: { className?: string }) {
  return (
    <a className={`btn ${className}`} href={WEB_APP_URL}>
      Use Durus on the web
    </a>
  );
}
