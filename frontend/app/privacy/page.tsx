import Link from "next/link";

import { PublicHeader } from "@/components/PublicHeader";

const sectionClass = "mt-8 space-y-3";
const headingClass = "text-lg font-semibold text-slate-900 dark:text-white";
const textClass = "text-sm leading-7 text-slate-600 dark:text-slate-400";
const listClass = "list-disc space-y-2 pl-5 text-sm leading-7 text-slate-600 dark:text-slate-400";

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-slate-50 dark:bg-slate-950">
      <PublicHeader showAuth={false} />
      <main className="mx-auto max-w-3xl px-4 py-12 md:px-6">
        <article className="surface space-y-2 p-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Privacy Policy</h1>
          <p className="text-sm text-slate-500">Last updated: June 2026</p>

          <section className={sectionClass}>
            <h2 className={headingClass}>What we collect</h2>
            <ul className={listClass}>
              <li>Account information: email, name, and optional financial profile (income, rent, EMI, savings goal)</li>
              <li>Bank statements you upload (PDF, CSV, Excel)</li>
              <li>Parsed transaction data derived from your statements</li>
              <li>Usage data required to operate the service (logs, errors)</li>
            </ul>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>How we use your data</h2>
            <ul className={listClass}>
              <li>Parse and categorize your transactions</li>
              <li>Generate dashboards and spending insights</li>
              <li>Power the AI assistant with context from your transactions and profile</li>
              <li>Improve parsing accuracy and product reliability</li>
            </ul>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Storage and security</h2>
            <p className={textClass}>
              Uploaded statement files are stored in encrypted private cloud storage. Database records are isolated per
              user account. Passwords are hashed and never stored in plain text. PDF passwords are used only during
              parsing and are not saved.
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Third-party services</h2>
            <p className={textClass}>
              We use OpenAI for AI categorization, insights, and chat when configured. Only the minimum transaction
              context needed for your request is sent. We use AWS for file storage and hosting infrastructure.
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Your rights</h2>
            <ul className={listClass}>
              <li>Export your transactions as CSV from the Transactions page</li>
              <li>Delete individual statements or clear all your data from the Statements page</li>
              <li>Delete your account by contacting support (self-serve account deletion coming soon)</li>
            </ul>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Data retention</h2>
            <p className={textClass}>
              Your data is retained until you delete it or close your account. When you delete statements, associated
              transactions are removed from our database and files are removed from storage.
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
