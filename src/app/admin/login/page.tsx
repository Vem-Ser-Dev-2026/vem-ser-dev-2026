import type { Metadata } from "next";
import { Palette } from "lucide-react";
import { AdminLoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = {
  title: "Login administrativo | Arte Piracicaba",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-secondary/40 px-4 py-12">
      <div className="mb-8 flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-river text-white">
          <Palette className="h-5 w-5" />
        </span>
        <span className="font-heading text-lg font-bold">
          <span className="text-foreground">Arte </span>
          <span className="text-gradient-river">Piracicaba</span>
        </span>
      </div>
      <h1 className="mb-6 font-heading text-2xl font-bold text-foreground">
        Área administrativa
      </h1>
      <AdminLoginForm />
    </main>
  );
}
