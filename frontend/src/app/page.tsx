export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 px-6 py-16">
      <section className="mx-auto max-w-5xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
          FormSaathi
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight text-slate-900 sm:text-6xl">
          Understand applications and prepare your documents with confidence.
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
          Review requirements, identify missing documents, and track
          application tasks in one place.
        </p>
        <div className="mt-8 flex gap-4">
          <a
            href="/login"
            className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800"
          >
            Sign in
          </a>
          <a
            href="/register"
            className="rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-800 hover:bg-slate-100"
          >
            Create account
          </a>
        </div>
        <p className="mt-10 text-sm text-slate-500">
          Evidence-based guidance with reviewable source pages.
        </p>
      </section>
    </main>
  );
}
