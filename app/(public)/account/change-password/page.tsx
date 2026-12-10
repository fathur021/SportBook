import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { ChangePasswordView } from "@/components/account/change-password-view";
import { Container } from "@/components/layout/container";
import { auth } from "@/lib/auth/auth";

export const metadata: Metadata = {
  title: "Ganti Password | SportBook",
  description: "Perbarui password akun SportBook kamu.",
};

export default async function AccountChangePasswordPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/login?next=/account/change-password");
  }

  return (
    <Container className="max-w-3xl py-10 sm:py-14">
      <div className="mb-6">
        <p className="text-sm font-semibold text-emerald-700">Pengaturan Akun</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Ganti Password
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Gunakan password saat ini untuk mengatur password baru akunmu.
        </p>
      </div>

      <ChangePasswordView />
    </Container>
  );
}
