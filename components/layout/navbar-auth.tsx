"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDownIcon, LogOutIcon, UserIcon } from "lucide-react";

import { authClient } from "@/lib/auth/auth-client";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ConfirmDialog } from "@/components/admin/shared/confirm-dialog";
import { cn } from "@/lib/common/utils";

const authLinks = [
  { title: "Masuk", href: "/login", variant: "outline" as const },
  { title: "Register", href: "/register", variant: "brand" as const },
];

export function NavbarAuth() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false); // Atur popup konfirmasi logout
  const [loggingOut, setLoggingOut] = useState(false);
  // Hook Better Auth: otomatis cek sesi via /api/auth/get-session
  const { data: session, isPending, error } = authClient.useSession();

  // Sesi masih diambil, tampilkan placeholder agar navbar tidak melompat
  if (error || isPending) {
    return <div className="h-9 w-32" aria-hidden="true" />;
  }

  // Belum login, tampilkan tombol Masuk & Register
  if (!session) {
    return (
      <>
        {authLinks.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              buttonVariants({ variant: item.variant }),
              "px-2.5 text-sm font-semibold lg:px-3"
            )}
          >
            {item.title}
          </Link>
        ))}
      </>
    );
  }

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const result = await authClient.signOut(); // hapus sesi di server + cookie
      if (result?.error) return;

      setConfirmLogout(false);
      router.push("/");
      router.refresh(); // supaya navbar ikut segar kembali
    } finally {
      setLoggingOut(false);
    }
  };

  const isAdmin = (session.user as { role?: string }).role === "ADMIN";

  // Sudah login, tampilkan menu akun sebagai dropdown
  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          buttonVariants({ variant: "ghost", size: "sm" }),
          "h-auto gap-2 px-1.5 py-1"
        )}
        aria-label="Menu akun"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
          {session.user.name.slice(0, 2).toUpperCase()}
        </span>
        <span className="hidden text-sm font-semibold sm:inline">
          {session.user.name}
        </span>
        <ChevronDownIcon className="hidden h-4 w-4 text-muted-foreground sm:block" />
      </PopoverTrigger>

      <PopoverContent align="end" className="w-56 p-2">
        <div className="border-b px-2 py-2">
          <p className="text-sm font-semibold">{session.user.name}</p>
          <p className="text-xs text-muted-foreground">{session.user.email}</p>
          {isAdmin && (
            <span className="mt-2 inline-flex rounded border border-emerald-200/60 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
              Admin
            </span>
          )}
        </div>

        <div className="mt-2 flex flex-col gap-1">
          <Link
            href="/account/change-password"
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "w-full justify-start gap-2 px-2"
            )}
            onClick={() => setOpen(false)}
          >
            <UserIcon className="h-4 w-4" />
            Akun
          </Link>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start gap-2 px-2 text-red-600 hover:bg-red-50 hover:text-red-600"
            onClick={() => {
              setOpen(false);
              setConfirmLogout(true);
            }}
          >
            <LogOutIcon className="h-4 w-4" />
            Keluar
          </Button>
        </div>
      </PopoverContent>
      </Popover>

      {/* Konfirmasi sebelum logout */}
      <ConfirmDialog
        open={confirmLogout}
        onOpenChange={setConfirmLogout}
        title="Yakin ingin keluar?"
        description="Sesi akun ini akan diakhiri. Kamu perlu masuk lagi untuk melanjutkan."
        confirmText="Keluar"
        confirmVariant="default"
        loading={loggingOut}
        onConfirm={handleLogout}
      />
    </>
  );
}
