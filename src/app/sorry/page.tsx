import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/data/site";

export const metadata: Metadata = {
  title: "That did not work",
  description: "Something on Ruin the Party did not go through.",
  robots: { index: false },
};

/**
 * Where the API routes send a visitor when a plain form post fails: a bad
 * size, a product that does not exist, a store that is not open, a contact
 * form with a field missing, a mail server that would not answer. Before
 * this page each of those was a bare HTML document in the system font with
 * no header and no nav, which read as a crash. Now it is a page of the site.
 *
 * The message is chosen by KEY, never carried as text in the URL, so nothing
 * a stranger types into the address bar can be made to appear on the page.
 * The back link is checked the same way: a site-relative path or nothing.
 */
const messages = {
  size: { title: "Pick a size", body: "Choose a size and try again. Nothing was charged." },
  product: { title: "Not on the shelf", body: "That product does not exist. The ones that do are in the shop." },
  closed: {
    title: "The store is not open yet",
    body: "The shop is built and switched off until Ruin the Party connects its own Stripe account. Nothing was charged.",
  },
  stripe: { title: "Checkout is not answering", body: "The checkout did not start. Nothing was charged. Try again in a minute." },
  form: { title: "That did not work", body: "The form could not be read. Please go back and try again." },
  name: { title: "One more thing", body: "Please add your name." },
  email: { title: "One more thing", body: "Please add an email address we can answer." },
  message: { title: "One more thing", body: "Please tell us what you need." },
  mail: {
    title: "That did not send",
    body: "We could not send this just now. Please go back and try again in a few minutes, we are sorry for the hassle.",
    instagram: true,
  },
} as const;
type Key = keyof typeof messages;

const isKey = (k: string | undefined): k is Key => !!k && k in messages;
/** Same-site paths only: starts with one slash, no scheme, no second slash. */
const safeBack = (b: string | undefined) => (b && /^\/(?!\/)[^\s]*$/.test(b) ? b : null);

export default async function SorryPage({ searchParams }: { searchParams: Promise<{ why?: string; back?: string }> }) {
  const { why, back } = await searchParams;
  const m = messages[isKey(why) ? why : "form"];
  const backHref = safeBack(back) ?? "/";
  const backLabel = backHref.startsWith("/shop") ? "Back to the shop" : backHref === "/" ? "Back to the start" : "Back to the form";

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-start justify-center px-4 py-24 sm:px-6">
      <p className="kicker text-teal">Hold on</p>
      <h1 className="display mt-3 text-5xl text-white md:text-6xl">{m.title}</h1>
      <p className="mt-4 text-lg text-chalk">{m.body}</p>
      {"instagram" in m ? (
        <p className="mt-3 text-chalk">
          Or send it as a message on{" "}
          <a href={site.social.instagram} className="link" target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
          .
        </p>
      ) : null}
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href={backHref} className="btn btn-teal">
          {backLabel}
        </Link>
        {backHref !== "/" ? (
          <Link href="/" className="btn btn-ghost">
            Back to the start
          </Link>
        ) : null}
      </div>
    </div>
  );
}
