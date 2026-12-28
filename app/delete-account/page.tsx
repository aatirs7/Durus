import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/contact";

/*
  How to delete an account. Google Play asks for a web page with the steps,
  open to anyone, signed in or not (proxy.ts lets it through). The same facts
  as the privacy page: change one and the other has to move.
*/

export const metadata: Metadata = {
  title: "Delete your account, Durus",
  description: "How to delete your Durus account, and what goes with it.",
};

const P = ({ children }: { children: React.ReactNode }) => (
  <p className="text-ink-soft text-[16px] leading-relaxed">{children}</p>
);

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-ink text-[20px] font-medium">{title}</h2>
      {children}
    </section>
  );
}

export default function DeleteAccountPage() {
  return (
    <main className="mx-auto flex w-full max-w-[680px] flex-1 flex-col gap-10 px-6 py-16">
      <header className="flex flex-col gap-3">
        <p className="text-ink-faint text-[12px] tracking-[0.08em] uppercase">Your account</p>
        <h1 className="text-ink text-[32px] leading-tight font-medium">Delete your Durus account</h1>
      </header>

      <Section title="In the app">
        <ol className="text-ink-soft flex list-decimal flex-col gap-2 pl-5 text-[16px] leading-relaxed">
          <li>Open Durus and go to <strong>Settings</strong>.</li>
          <li>Tap <strong>Account and backup</strong>.</li>
          <li>Tap <strong>Delete account</strong>, and confirm.</li>
        </ol>
        <P>
          Your account closes right away, and the rest is erased from our server
          within a few hours. It cannot be undone.
        </P>
      </Section>

      <Section title="Without the app">
        <P>
          Email{" "}
          <a className="text-lapis underline underline-offset-4" href={`mailto:${CONTACT_EMAIL}?subject=Delete%20my%20account`}>
            {CONTACT_EMAIL}
          </a>{" "}
          from the address on your account and it will be done for you.
        </P>
      </Section>

      <Section title="What is deleted">
        <P>
          Your account, email address and name, every answer you have given in
          lessons and reviews, your course settings, and the backup of your
          marks, passed tests and bookmarks.
        </P>
      </Section>

      <Section title="What is kept">
        <P>
          Nothing that is tied to you. Daily totals, such as how many times a
          screen was opened across every phone, never say who you are and stay.
          The companies that run our servers keep ordinary logs for a short
          period.
        </P>
      </Section>

      <Section title="Delete only your backup">
        <P>
          In Settings, Account and backup, turn off backup. The copy on our
          server is deleted, and your account and what is on your phone stay.
        </P>
      </Section>

      <footer className="border-rule flex flex-col gap-3 border-t pt-6">
        <Link className="text-ink-soft text-[15px] underline underline-offset-4" href="/privacy">
          Privacy
        </Link>
        <Link className="text-ink-soft text-[15px] underline underline-offset-4" href="/">
          Back to Durus
        </Link>
      </footer>
    </main>
  );
}
