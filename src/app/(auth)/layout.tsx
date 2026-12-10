import { Logo } from "@/components/ui";
import Link from "next/link";
import { LanguagePicker } from "@/components/language-picker";
import { localeIsChosen } from "@/server/i18n";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <Link href="/" className="mb-6 flex items-center gap-2 self-center text-xl font-bold text-ink">
        <Logo className="h-9 w-9" /> RoomSync
      </Link>
      {children}
      <div className="mt-6 self-center"><LanguagePicker chosen={await localeIsChosen()} compact /></div>
    </main>
  );
}
