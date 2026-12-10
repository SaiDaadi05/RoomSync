import { requireUser } from "@/server/session";
import { getT } from "@/server/i18n";
import { FEEDBACK_KINDS } from "@/server/feedback";
import { ActionForm, SubmitButton } from "@/components/forms";
import { PageHeader, Section } from "@/components/ui";
import { sendFeedbackAction } from "@/app/actions/feedback";

export async function generateMetadata() {
  return { title: (await getT())("feedback.title") };
}

export default async function FeedbackPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  await requireUser();
  const t = await getT();
  const { from } = await searchParams;
  const page = from && /^\/[\w\-/]*$/.test(from) ? from : "";
  return (
    <>
      <PageHeader title={t("feedback.title")} subtitle={t("feedback.subtitle")} />
      <div className="card mb-8 p-4">
        <ActionForm action={sendFeedbackAction} resetOnSuccess className="space-y-4">
          <input type="hidden" name="page" value={page} />
          <fieldset>
            <legend className="label">{t("feedback.kind")}</legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {FEEDBACK_KINDS.map((k, i) => (
                <label key={k} className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm has-[:checked]:border-ink has-[:checked]:bg-slate-50">
                  <input type="radio" name="kind" value={k} defaultChecked={i === 0} className="accent-brand-600" />
                  {t(`feedback.kind.${k}`)}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label className="label" htmlFor="fb-message">{t("feedback.message")}</label>
            <textarea id="fb-message" name="message" required minLength={3} maxLength={4000} rows={5} className="input" placeholder={t("feedback.placeholder")} />
            {page && <p className="mt-1 text-xs text-muted">{t("feedback.fromPage", { page })}</p>}
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="canReply" className="mt-0.5 h-4 w-4 accent-brand-600" />
            <span>{t("feedback.canReply")}</span>
          </label>
          <SubmitButton pendingText={t("feedback.sending")}>{t("feedback.send")}</SubmitButton>
        </ActionForm>
      </div>

      <Section title={t("feedback.planTitle")}>
        <ol className="card list-decimal space-y-2 p-4 ps-9 text-sm">
          <li>{t("feedback.plan1")}</li>
          <li>{t("feedback.plan2")}</li>
          <li>{t("feedback.plan3")}</li>
          <li>{t("feedback.plan4")}</li>
          <li>{t("feedback.plan5")}</li>
        </ol>
        <p className="mt-3 text-xs text-muted">{t("feedback.privacy")}</p>
      </Section>
    </>
  );
}
