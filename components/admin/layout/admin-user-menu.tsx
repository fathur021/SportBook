"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDownIcon, KeyRoundIcon, LogOutIcon } from "lucide-react";

import { authClient } from "@/lib/auth/auth-client";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ConfirmDialog } from "@/components/admin/shared/confirm-dialog";
import { cn } from "@/lib/common/utils";

type AdminUserMenuProps = {
  name: string;
  email: string;
};

export function AdminUserMenu({ name, email }: AdminUserMenuProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false); // Atur popup konfirmasi logout
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const result = await authClient.signOut();
      if (result?.error) return;

      setConfirmLogout(false);
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          buttonVariants({ variant: "ghost", size: "sm" }),
          "h-auto gap-2 px-1.5 py-1"
        )}
        aria-label="Menu akun admin"
      >
        <span className="hidden text-sm font-medium text-slate-600 sm:inline">
          Halo {name}
        </span>
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
          {name.slice(0, 2).toUpperCase()}
        </div>
        <ChevronDownIcon className="hidden h-4 w-4 text-muted-foreground sm:block" />
      </PopoverTrigger>

      <PopoverContent align="end" className="w-56 p-2">
        <div className="border-b px-2 py-2">
          <p className="text-sm font-semibold">{name}</p>
          <p className="text-xs text-muted-foreground">{email}</p>
        </div>

        <div className="mt-2 flex flex-col gap-1">
          <Link
            href="/admin/change-password"
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "w-full justify-start gap-2 px-2"
            )}
            onClick={() => setOpen(false)}
          >
            <KeyRoundIcon className="h-4 w-4" />
            Ganti Password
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
