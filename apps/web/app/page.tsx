import Link from "next/link";

const features = [
  {
    title: "One-line chat widget",
    body: "Paste a script tag and visitors can message you from any page. Under 30 KB, no framework.",
  },
  {
    title: "AI bot trained on your docs",
    body: "Upload PDFs or links. The bot answers with sources and hands over to your team when it is unsure.",
  },
  {
    title: "Live shared inbox",
    body: "Widget, Telegram and email conversations in one place, updated in real time for every agent.",
  },
  {
    title: "Segments and campaigns",
    body: "Group contacts with simple rules and schedule email campaigns with delivery stats.",
  },
];

export default function Home() {
  return (
    <main>
      <header className="sticky top-0 z-10 border-b border-neutral-200 bg-white/90 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="text-xl font-bold text-brand">ReplyDesk</span>
          <div className="flex items-center gap-6 text-sm">
            <a href="#features" className="hover:text-brand">Features</a>
            <a href="https://github.com/taimoorjabran/replydesk" className="hover:text-brand">GitHub</a>
            <Link
              href="/inbox"
              className="rounded-md bg-brand px-4 py-2 font-medium text-white hover:bg-brand-strong"
            >
              Open demo
            </Link>
          </div>
        </nav>
      </header>

      <section className="hero-bg text-white">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <p className="inline-block rounded-full bg-white/10 px-4 py-1 text-sm font-medium text-brand-soft">
            Open source · Next.js · Node · .NET · Python · Supabase
          </p>
          <h1 className="mt-6 max-w-3xl text-5xl font-bold leading-tight md:text-6xl">
            <span className="text-brand-soft">AI customer inbox</span> for small businesses
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-blue-100/80">
            Answer every customer message, day or night. An AI bot handles common questions from
            your own documents, and your team takes over the rest from one live inbox.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              href="/inbox"
              className="rounded-md bg-brand px-6 py-3 font-medium hover:bg-brand-strong"
            >
              Try the demo →
            </Link>
            <a
              href="https://github.com/taimoorjabran/replydesk"
              className="rounded-md bg-white/10 px-6 py-3 font-medium hover:bg-white/20"
            >
              View source
            </a>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-3xl font-bold">Everything a small support team needs</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {features.map((f) => (
            <article key={f.title} className="rounded-xl border border-neutral-200 p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-brand">{f.title}</h3>
              <p className="mt-2 text-neutral-600">{f.body}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-neutral-200 py-8 text-center text-sm text-neutral-500">
        Built by{" "}
        <a href="https://portfolio-d1ry.onrender.com/" className="font-medium text-brand hover:underline">
          Taimoor Jabran
        </a>{" "}
        · MIT licensed
      </footer>
    </main>
  );
}
