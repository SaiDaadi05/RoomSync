"use client";

import { useRef, useState } from "react";
import { ActionForm, SubmitButton } from "./forms";
import { TimezoneSelect } from "./timezone-input";
import { changePasswordAction, updatePreferencesAction } from "@/app/actions/auth";
import { createInviteAction, leaveHouseholdAction, recordMoveOutAction, setAwayAction, clearAwayAction, updateHouseRulesAction, updateHouseholdAction, updateHouseholdModeAction, updateLeaseAction, addMoveOutChecklistAction } from "@/app/actions/households";
import { formatCents } from "@/lib/money";
import { updatePayHandlesAction } from "@/app/actions/money";

export function PreferencesForm({ user, timezones, emailAvailable }: {
  user: { name: string; timezone: string; preferredStart: string; preferredEnd: string; notifyInApp: boolean; notifyEmail: boolean };
  timezones: string[];
  emailAvailable: boolean;
}) {
  return (
    <ActionForm action={updatePreferencesAction} className="space-y-4">
      <div>
        <label className="label" htmlFor="p-name">Name</label>
        <input id="p-name" name="name" defaultValue={user.name} required maxLength={60} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="timezone">Your timezone</label>
        <TimezoneSelect name="timezone" defaultValue={user.timezone} options={timezones} />
      </div>
      <fieldset className="min-w-0">
        <legend className="label">Preferred hours for chores</legend>
        <div className="flex items-center gap-2">
          <input aria-label="From" type="time" name="preferredStart" defaultValue={user.preferredStart} className="input min-w-0 flex-1" />
          <span className="text-muted">to</span>
          <input aria-label="To" type="time" name="preferredEnd" defaultValue={user.preferredEnd} className="input min-w-0 flex-1" />
        </div>
        <p className="mt-1 text-xs text-muted">The planner only suggests times inside this window.</p>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="label">Reminders</legend>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="notifyInApp" defaultChecked={user.notifyInApp} className="h-4 w-4 accent-brand-600" /> In-app notifications (the bell)</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="notifyEmail" defaultChecked={user.notifyEmail} className="h-4 w-4 accent-brand-600" /> Email reminders</label>
        {!emailAvailable && <p className="text-xs text-amber-800">Email isn't configured on this server yet, so only in-app reminders are delivered.</p>}
      </fieldset>
      <SubmitButton>Save preferences</SubmitButton>
    </ActionForm>
  );
}

export function HouseholdForm({ name, timezone, timezones, canEdit }: { name: string; timezone: string; timezones: string[]; canEdit: boolean }) {
  return (
    <ActionForm action={updateHouseholdAction} className="space-y-4">
      <fieldset disabled={!canEdit} className="space-y-4">
        <div>
          <label className="label" htmlFor="h-name">Household name</label>
          <input id="h-name" name="name" defaultValue={name} required maxLength={80} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="timezone">Household timezone</label>
          <TimezoneSelect name="timezone" defaultValue={timezone} options={timezones} />
          <p className="mt-1 text-xs text-muted">Chore due times are in this timezone.</p>
        </div>
        {canEdit ? <SubmitButton className="btn-secondary">Save</SubmitButton> : <p className="text-xs text-muted">Only the owner can change these.</p>}
      </fieldset>
    </ActionForm>
  );
}

export function HouseholdModeForm({ kind, moneyEnabled, canEdit }: { kind: "APARTMENT" | "DORM"; moneyEnabled: boolean; canEdit: boolean }) {
  return (
    <ActionForm action={updateHouseholdModeAction} className="space-y-4">
      <fieldset disabled={!canEdit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Dorm or apartment">
          {([["APARTMENT", "Apartment or house"], ["DORM", "Dorm room"]] as const).map(([value, label]) => (
            <label key={value} className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
              <input type="radio" name="kind" value={value} defaultChecked={kind === value} className="h-4 w-4 accent-brand-600" />
              {label}
            </label>
          ))}
        </div>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="moneyEnabled" defaultChecked={moneyEnabled} className="mt-0.5 h-4 w-4 accent-brand-600" />
          <span>Show Money in the menu<span className="block text-xs text-muted">Turn it off if you don't split costs. Nothing is deleted.</span></span>
        </label>
        {canEdit ? <SubmitButton className="btn-secondary">Save</SubmitButton> : <p className="text-xs text-muted">Only the owner can change these.</p>}
      </fieldset>
    </ActionForm>
  );
}

export function LeaseForm({ leaseStart, leaseEnd, deposit, deductions }: { leaseStart: string; leaseEnd: string; deposit: string; deductions: string }) {
  return (
    <ActionForm action={updateLeaseAction} className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label" htmlFor="lease-start">Lease starts</label>
          <input id="lease-start" type="date" name="leaseStart" defaultValue={leaseStart} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="lease-end">Lease ends</label>
          <input id="lease-end" type="date" name="leaseEnd" defaultValue={leaseEnd} className="input" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label" htmlFor="deposit">Security deposit</label>
          <input id="deposit" name="deposit" inputMode="decimal" defaultValue={deposit} placeholder="2400.00" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="deductions">Landlord kept</label>
          <input id="deductions" name="deductions" inputMode="decimal" defaultValue={deductions} placeholder="0.00" className="input" />
        </div>
      </div>
      <p className="text-xs text-muted">Fill in what the landlord kept after the inspection to see what each of you gets back. This is bookkeeping only: no money moves.</p>
      <SubmitButton className="btn-secondary">Save lease</SubmitButton>
    </ActionForm>
  );
}

export function MoveOutChecklistButton() {
  return (
    <ActionForm action={addMoveOutChecklistAction}>
      <SubmitButton className="btn-secondary w-full" pendingText="Adding…">Add the move-out checklist to Chores</SubmitButton>
    </ActionForm>
  );
}

export function InviteForm() {
  return (
    <ActionForm action={createInviteAction} className="flex gap-2" resetOnSuccess>
      <label htmlFor="inv-email" className="sr-only">Email (optional)</label>
      <input id="inv-email" name="email" type="email" placeholder="Roommate's email (optional)" className="input flex-1" />
      <SubmitButton pendingText="…">Create invite</SubmitButton>
    </ActionForm>
  );
}

type MoveOutPayment = { fromUserId: string; toUserId: string; amountCents: number; fromName: string; toName: string };
export type MoveOutPlanView = { userId: string; cents: number; currency: string; payments: MoveOutPayment[] };

export function MoveOutPayments({ plan, viewerId }: { plan: MoveOutPlanView; viewerId: string }) {
  const who = (id: string, name: string, cap = false) => (id === viewerId ? (cap ? "You" : "you") : name);
  return (
    <ul className="space-y-1 text-sm">
      {plan.payments.map((p) => (
        <li key={`${p.fromUserId}-${p.toUserId}`} className="flex justify-between gap-3">
          <span>{who(p.fromUserId, p.fromName, true)} {p.fromUserId === viewerId ? "pay" : "pays"} {who(p.toUserId, p.toName)}</span>
          <span className="font-semibold tabular-nums">{formatCents(p.amountCents, plan.currency)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Records the move-out payments as settlements. Bookkeeping only: pay each other however you like first. */
export function MoveOutSettleForm({ memberId, label = "We've paid: record these" }: { memberId: string; label?: string }) {
  return (
    <ActionForm action={recordMoveOutAction} className="space-y-2">
      <input type="hidden" name="memberId" value={memberId} />
      <SubmitButton className="btn-secondary w-full" pendingText="Recording…">{label}</SubmitButton>
    </ActionForm>
  );
}

export function LeaveForm({ openTasks = 0, plan, viewerId }: { openTasks?: number; plan?: MoveOutPlanView; viewerId?: string }) {
  const owes = plan && plan.cents !== 0;
  return (
    <details id="leave" className="card p-4">
      <summary className="cursor-pointer list-none text-center text-sm font-semibold text-red-700">Leave this household…</summary>
      {owes && plan && viewerId && (
        <div id="move-out" className="mt-3 space-y-3 rounded-lg bg-amber-50 p-3">
          <p className="text-sm font-semibold text-amber-900">
            Before you go: {plan.cents < 0 ? `you owe ${formatCents(-plan.cents, plan.currency)}` : `you're owed ${formatCents(plan.cents, plan.currency)}`}.
          </p>
          <MoveOutPayments plan={plan} viewerId={viewerId} />
          <p className="text-xs text-muted">Pay each other however you normally do, then record it here. RoomSync doesn't move money.</p>
          <MoveOutSettleForm memberId={plan.userId} />
        </div>
      )}
      <ActionForm action={leaveHouseholdAction} className="mt-3 space-y-3">
        <p className="text-sm text-slate-700">
          {openTasks > 0 ? `Your ${openTasks} open ${openTasks === 1 ? "task" : "tasks"} will become unassigned and your roommates will be told. ` : ""}
          Your completed chores, expenses, and balances stay in the household history. You can rejoin later with a new invite.
        </p>
        {owes && (
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="acknowledgeBalance" required className="mt-1" />
            <span>Leave anyway with an unsettled balance. It stays on the Expenses page and an owner can record it later.</span>
          </label>
        )}
        <SubmitButton className="btn-danger w-full" pendingText="Leaving…">Yes, leave</SubmitButton>
      </ActionForm>
    </details>
  );
}

export function PayHandlesForm({ handles }: { handles: { venmoHandle: string | null; paypalHandle: string | null; cashtag: string | null } }) {
  const field = (name: string, label: string, prefix: string, value: string | null, placeholder: string) => (
    <div>
      <label className="label" htmlFor={`pay-${name}`}>{label}</label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">{prefix}</span>
        <input id={`pay-${name}`} name={name} defaultValue={value ?? ""} placeholder={placeholder} maxLength={60} autoCapitalize="none" autoCorrect="off" className="input pl-8" />
      </div>
    </div>
  );
  return (
    <ActionForm action={updatePayHandlesAction} className="space-y-3">
      {field("venmoHandle", "Venmo", "@", handles.venmoHandle, "alex-rivera")}
      {field("paypalHandle", "PayPal.me", "/", handles.paypalHandle, "alexrivera")}
      {field("cashtag", "Cash App", "$", handles.cashtag, "alexr")}
      <p className="text-xs text-muted">Only your household sees these. When someone owes you, their Settle up button opens the app with your name and the amount filled in. RoomSync never moves money itself.</p>
      <SubmitButton className="btn-secondary">Save payment apps</SubmitButton>
    </ActionForm>
  );
}

export function HouseRulesForm({ rules, quietStart, quietEnd, template }: { rules: string; quietStart: string; quietEnd: string; template?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [hasText, setHasText] = useState(rules.trim().length > 0);
  const title = template ? "Roommate agreement" : "House rules";
  return (
    <ActionForm action={updateHouseRulesAction} className="space-y-4">
      <div>
        <label className="label" htmlFor="rules-text">{title}</label>
        <textarea id="rules-text" ref={ref} name="rules" rows={template ? 8 : 5} maxLength={2000} defaultValue={rules} className="input"
          onChange={(e) => setHasText(e.target.value.trim().length > 0)}
          placeholder={"e.g.\nDishes done the same night\nGuests staying over: give a day's notice\nLabel your food in the fridge"} />
        {template && !hasText && (
          <button type="button" className="mt-2 text-sm font-semibold text-brand-700 underline underline-offset-4"
            onClick={() => { if (ref.current) { ref.current.value = template; setHasText(true); ref.current.focus(); } }}>
            Start from the roommate agreement template
          </button>
        )}
        {template && <p className="mt-1 text-xs text-muted">Fill in the blanks together, then save. Everyone in the room can read it here.</p>}
      </div>
      <fieldset className="min-w-0">
        <legend className="label">Quiet hours</legend>
        <div className="flex items-center gap-2">
          <input aria-label="Quiet hours start" type="time" name="quietStart" defaultValue={quietStart} className="input min-w-0 flex-1" />
          <span className="text-muted">to</span>
          <input aria-label="Quiet hours end" type="time" name="quietEnd" defaultValue={quietEnd} className="input min-w-0 flex-1" />
        </div>
        <p className="mt-1 text-xs text-muted">The planner never suggests chores during quiet hours. Clear both times to turn this off.</p>
      </fieldset>
      <SubmitButton className="btn-secondary">Save {title.toLowerCase()}</SubmitButton>
    </ActionForm>
  );
}

export function AwayForm({ today, away }: { today: string; away: { from: string; until: string; now: boolean } | null }) {
  if (away) {
    return (
      <div className="space-y-3 text-sm">
        <p>
          {away.now ? "You're away until " : "You'll be away from "}
          {!away.now && <b>{fmtDay(away.from)}</b>}{!away.now && " to "}<b>{fmtDay(away.until)}</b>.
          {" "}New chores in that time won&apos;t be given to you, the planner leaves you out, and nobody can nudge you.
        </p>
        <form action={clearAwayAction}><button className="btn-secondary min-h-9 text-sm">I&apos;m back, turn off away</button></form>
      </div>
    );
  }
  return (
    <ActionForm action={setAwayAction} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="away-from">From</label><input id="away-from" name="from" type="date" required min={today} defaultValue={today} className="input" /></div>
        <div><label className="label" htmlFor="away-until">Until</label><input id="away-until" name="until" type="date" required min={today} className="input" /></div>
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="release" defaultChecked className="mt-1" />
        <span>Put my chores in those days up for grabs, and tell my roommates</span>
      </label>
      <SubmitButton className="btn-secondary">Set me as away</SubmitButton>
    </ActionForm>
  );
}

function fmtDay(d: string) {
  return new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}

export function ChangePasswordForm({ email }: { email: string }) {
  return (
    <ActionForm action={changePasswordAction} className="space-y-3" resetOnSuccess>
      {/* Lets password managers save the new password against the right account. */}
      <input type="email" name="username" autoComplete="username" defaultValue={email} hidden readOnly />
      <div>
        <label className="label" htmlFor="pw-current">Current password</label>
        <input id="pw-current" name="current" type="password" autoComplete="current-password" required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="pw-next">New password</label>
        <input id="pw-next" name="next" type="password" autoComplete="new-password" minLength={8} required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="pw-confirm">Type it again</label>
        <input id="pw-confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required className="input" />
      </div>
      <p className="text-xs text-muted">Changing it signs you out on every other device.</p>
      <SubmitButton className="btn-secondary">Change password</SubmitButton>
    </ActionForm>
  );
}
