import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/forms";
import { BrowserTimezoneInput } from "@/components/timezone-input";
import { signUpAction } from "@/app/actions/auth";
import { getCurrentUser } from "@/server/session";
import { getT } from "@/server/i18n";

export async function generateMetadata() {
  return { title: (await getT())("auth.signup") };
}

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getCurrentUser()) redirect("/home");
  const { next } = await searchParams;
  const t = await getT();
  return (
    <div className="card p-6">
      <h1 className="mb-1 text-xl font-bold">{t("auth.signupTitle")}</h1>
      <p className="mb-5 text-sm text-muted">{t("auth.signupLead")}</p>
      <ActionForm action={signUpAction} className="space-y-4">
        <input type="hidden" name="next" value={next ?? ""} />
        <BrowserTimezoneInput />
        <div>
          <label className="label" htmlFor="name">{t("auth.yourName")}</label>
          <input id="name" name="name" autoComplete="given-name" required maxLength={60} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="email">{t("auth.email")}</label>
          <input id="email" name="email" type="email" autoComplete="email" required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="password">{t("auth.password")}</label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="input" />
          <p className="mt-1 text-xs text-muted">{t("auth.min8")}</p>
        </div>
        <SubmitButton className="btn-primary w-full" pendingText={t("auth.creating")}>{t("auth.createAccount")}</SubmitButton>
      </ActionForm>
      <p className="mt-5 text-center text-sm text-muted">
        {t("auth.haveAccount")} <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-brand-700">{t("auth.login")}</Link>
      </p>
    </div>
  );
}
