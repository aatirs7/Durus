import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/contact";

/*
  The privacy policy.

  App Store Connect requires a reachable privacy policy URL for every app, and
  this is it. It is also the document the App Privacy questionnaire has to
  agree with, so the two are written from the same list: change what the app
  collects and both have to move.

  Deliberately specific and short. A policy that lists every category of data a
  company might one day collect tells the reader nothing about what THIS app
  does, and every sentence here is checkable against the code.

  Not a Screen: this is a document, read at whatever width the browser gives it,
  and it is linked from outside the app by people who have never signed in.
*/

/* Bump when the substance changes, not when the wording is tidied. */
const UPDATED = "28 December 2026";

export const metadata: Metadata = {
  title: "Privacy, Durus",
  description: "What Durus stores, why, and how to delete it.",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-ink text-[20px] font-medium">{title}</h2>
      {children}
    </section>
  );
}

const P = ({ children }: { children: React.ReactNode }) => (
  <p className="text-ink-soft text-[16px] leading-relaxed">{children}</p>
);

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex w-full max-w-[680px] flex-1 flex-col gap-10 px-6 py-16">
      <header className="flex flex-col gap-3">
        <p className="text-ink-faint text-[12px] tracking-[0.08em] uppercase">Privacy</p>
        <h1 className="text-ink text-[32px] leading-tight font-medium">
          What Durus stores, and why
        </h1>
        <P>
          Durus is an app for reading, memorizing and understanding the Quran. It
          works without an account, and it collects what its features need and
          nothing else. Last updated {UPDATED}.
        </P>
      </header>

      <Section title="Without an account">
        <P>
          Your reading place, your Barakah practices and prayers, your lessons
          and reviews, your recent searches, the name you give for the
          greeting, and your settings stay on your phone. Durus does not
          receive any of it.
        </P>
      </Section>

      <Section title="Progress backup">
        <P>
          So that deleting the app does not lose your work, Durus keeps a copy
          of <strong>what you have marked as memorized or understood</strong>,{" "}
          <strong>the tests you have passed</strong> and{" "}
          <strong>your bookmarks</strong> on the Durus server. Without an
          account the copy is filed under a random key kept on your phone (in the
          keychain on an iPhone; on Android the key goes when you delete the app); the server keeps only a scrambled form of that
          key and nothing that says who you are. With an account it is also
          filed under your account, so it follows you to a new phone. You can
          turn backup off in Settings, Account and backup, which deletes the copy, and
          deleting your account deletes it too.
        </P>
      </Section>

      <Section title="With an account">
        <P>
          An account is optional. If you create one, Durus keeps your{" "}
          <strong>email address</strong> and <strong>name</strong>, your{" "}
          <strong>lesson and review history</strong> (which word you answered,
          when, whether it was right and how long you took), your{" "}
          <strong>course settings</strong>, and an identifier for each device, so
          your progress follows you to a new phone. Barakah and searches still
          stay on the phone.
        </P>
      </Section>

      <Section title="Search">
        <P>
          When you type a question or a topic into Search, the text you type is
          sent to the Durus server, which asks an AI service to suggest places in
          the Quran: <strong>Google Gemini</strong>, or <strong>Groq</strong> if
          Gemini is unavailable. Only the search text is sent, never your name,
          email or account. Answers are kept on the server, with nothing to say
          who asked, so the same question is answered at once next time. Google may use text sent to its free
          service to improve its products, so do not type personal details into
          Search. Searches for a surah, a juz or an ayah number are answered on
          your phone and are not sent.
        </P>
      </Section>

      <Section title="Location and prayer times">
        <P>
          If you ask for prayer times, Durus asks once for your approximate
          location. The times are worked out on your phone, and the location is
          kept only on your phone, rounded to about a kilometre. It is never
          sent to us; to show the name of your city, your phone asks
          its own map service once: Apple&apos;s on an iPhone, Google&apos;s on
          Android, each under its own privacy policy. On an iPhone, the widgets
          and the Live Activity read the same times from your phone. You can turn
          location off in your phone&apos;s settings at any time.
        </P>
      </Section>

      <Section title="Microphone">
        <P>
          Durus uses the microphone only while you ask it to listen, and stops
          when you stop. <strong>Reciting</strong> (finding an ayah by reciting
          it, following along in the reader, and practising from memory) is
          heard and checked entirely on your phone by Tilawa; no recording is
          kept and no audio leaves your phone. Its model is a one-time download
          you choose to make. <strong>Speaking a search</strong> turns your
          words into text with your phone&apos;s own speech recognition: Apple&apos;s
          on an iPhone, usually Google&apos;s on Android. It works on your phone
          where that is supported, otherwise through that company under its
          privacy policy. Only the resulting text is used, as a typed search
          would be.
        </P>
      </Section>

      <Section title="Quran content">
        <P>
          Translations, word meanings and recitation are provided by{" "}
          <strong>Quran Foundation</strong> (Quran.com). Your phone fetches them
          through the Durus server, sending only which surahs and ayahs are
          needed. Recitation audio is downloaded from Quran Foundation&apos;s
          servers directly, which, like any website, see your IP address. If you
          turn on spoken translations, that audio comes directly from
          everyayah.com, which, like any website, sees your IP address. Nothing
          about you is sent with these requests.
        </P>
      </Section>

      <Section title="Usage counts">
        <P>
          Once a day the app sends how many times each screen and a few
          features (search, reciting, the memorization test, a reading layer)
          were opened the day before. Nothing else goes with it: no account,
          no device identifier, nothing you typed and no ayahs. The server adds
          the numbers to the totals for that day across every phone, so one
          phone&apos;s use cannot be told apart. You can turn this off in
          Settings, Account and backup.
        </P>
      </Section>

      <Section title="Error reports">
        <P>
          If something in the app breaks, it sends the Durus server a short
          error report: what went wrong in the code, the app version, and
          the version of iOS or Android. It never includes your name, account, device, location,
          searches or anything you typed, and it is not linked to you. Reports
          are used only to fix bugs.
        </P>
      </Section>

      <Section title="Search timing">
        <P>
          Until 15 January 2027, each Quran search records how long it took to
          show: the words searched (which the search sends anyway), the time
          in milliseconds, and how it was answered. Nothing about you, your
          device or your account goes with it. It is used only to make search
          faster.
        </P>
      </Section>

      <Section title="What is not collected">
        <P>
          Apart from those error reports and search timings, there is no analytics, no advertising, no tracking of any kind, and no
          third-party SDK watching what you do. Nothing is sold or shared for
          marketing. Reminders are scheduled by your own phone; Durus is not told
          whether a reminder was delivered, opened or ignored.
        </P>
      </Section>

      <Section title="Who processes it">
        <P>
          <strong>Clerk</strong> handles sign-in and holds your email address and
          name. <strong>Neon</strong> hosts the database your lesson history is
          stored in. <strong>Vercel</strong> runs the Durus server.{" "}
          <strong>Google</strong> and <strong>Groq</strong> answer searches, and{" "}
          <strong>Quran Foundation</strong> provides Quran content, as described
          above. Each keeps ordinary server logs, which include IP addresses, for
          a short period.
        </P>
      </Section>

      <Section title="How long it is kept, and deleting it">
        <P>
          Account data is kept for as long as you have an account. In the app,{" "}
          <strong>Settings, Delete account</strong> removes your account
          and every answer you have given, from the server and from the phone. It
          cannot be undone, so export your data first if you want a copy
          (Settings, Your data). Data kept only on the phone goes when you delete
          the app.
        </P>
        <P>
          The steps are also at{" "}
          <Link className="text-lapis underline underline-offset-4" href="/delete-account">
            durus.space/delete-account
          </Link>
          . If you cannot reach the app, email{" "}
          <a className="text-lapis underline underline-offset-4" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>{" "}
          from the address on the account and it will be done for you.
        </P>
      </Section>

      <Section title="Children">
        <P>
          Durus has no social features and no user-to-user contact. It is not
          directed at children under 13 and no age is asked for or inferred.
        </P>
      </Section>

      <Section title="Changes">
        <P>
          If what is collected changes, this page changes with it and the date at
          the top moves. Questions go to{" "}
          <a className="text-lapis underline underline-offset-4" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
          .
        </P>
      </Section>

      <footer className="border-rule flex flex-col gap-3 border-t pt-6">
        <Link className="text-ink-soft text-[15px] underline underline-offset-4" href="/">
          Back to Durus
        </Link>
        <Link
          className="text-ink-soft text-[15px] underline underline-offset-4"
          href="/support"
        >
          Support
        </Link>
      </footer>
    </main>
  );
}
