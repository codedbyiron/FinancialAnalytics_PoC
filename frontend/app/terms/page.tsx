import Link from "next/link";

import { PublicHeader } from "@/components/PublicHeader";

const sectionClass = "mt-8 space-y-3";
const headingClass = "text-lg font-semibold text-slate-900 dark:text-white";
const textClass = "text-sm leading-7 text-slate-600 dark:text-slate-400";
const listClass = "list-disc space-y-2 pl-5 text-sm leading-7 text-slate-600 dark:text-slate-400";

export default function TermsPage() {
  return (
    <div className="min-h-dvh bg-slate-50 dark:bg-slate-950">
      <PublicHeader showAuth={false} />
      <main className="mx-auto max-w-3xl px-4 py-12 md:px-6">
        <article className="surface space-y-2 p-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Terms of Service</h1>
          <p className="text-sm text-slate-500">Last updated: June 2026</p>

          <section className={sectionClass}>
            <h2 className={headingClass}>Acceptance</h2>
            <p className={textClass}>
              By creating an account or using FinAI Tracker, you agree to these terms. If you do not agree, do not use
              the service.
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Service description</h2>
            <p className={textClass}>
              FinAI Tracker is a personal finance tool that parses bank statements, categorizes transactions, and provides
              analytics and AI-generated insights. It is not a bank, financial advisor, or tax service.
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Your responsibilities</h2>
            <ul className={listClass}>
              <li>Provide accurate account information and keep your password secure</li>
              <li>Only upload statements you have the right to access</li>
              <li>Review AI-generated advice critically — it is informational, not professional financial advice</li>
              <li>Comply with applicable laws when using the service</li>
            </ul>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Disclaimer</h2>
            <p className={textClass}>
              Insights, charts, and AI responses are generated automatically and may contain errors. Always verify
              important financial decisions with qualified professionals. We do not guarantee parsing accuracy for every
              bank format.
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Availability</h2>
            <p className={textClass}>
              The service is provided &quot;as is&quot; without warranties. We may modify, suspend, or discontinue features
              at any time.
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Limitation of liability</h2>
            <p className={textClass}>
              To the maximum extent permitted by law, FinAI Tracker and its maintainers are not liable for any indirect,
              incidental, or consequential damages arising from use of the service.
            </p>
          </section>

          <p className="pt-4">
            <Link href="/" className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              ← Back to home
            </Link>
          </p>
        </article>
      </main>
    </div>
  );
}
