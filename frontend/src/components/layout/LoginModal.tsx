"use client";

import { ChevronRight } from "lucide-react";

import Modal from "@/components/ui/Modal";
import { Avatar } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

/**
 * "Log in or sign up". Authentication is mocked (allowed by the brief):
 * you pick one of the seeded demo accounts — a guest or a host.
 */
export default function LoginModal() {
  const { loginOpen, closeLogin, demoUsers, switchTo, user } = useAuth();
  const toast = useToast();

  return (
    <Modal open={loginOpen} onClose={closeLogin} title="Log in or sign up" size="md">
      <h3 className="mb-1 text-[22px] font-extrabold">Welcome to Wanderstay</h3>
      <p className="mb-6 text-sm text-muted">
        Sign-in is simulated for this demo. Choose an account to continue — guests can book stays, hosts can also list and
        manage homes.
      </p>
      <div className="space-y-3">
        {demoUsers.map((u) => (
          <button
            key={u.id}
            onClick={() => {
              switchTo(u);
              toast.success(`Logged in as ${u.name}${u.is_host ? " (host)" : ""}`);
            }}
            className={`flex w-full items-center gap-4 rounded-xl border px-4 py-3 text-left transition hover:border-ink ${
              user?.id === u.id ? "border-ink bg-soft" : "border-line"
            }`}
          >
            <Avatar name={u.name} src={u.avatar_url} size={44} />
            <span className="flex-1">
              <span className="block font-bold">
                {u.first_name} {u.last_name}
              </span>
              <span className="block text-sm text-muted">
                {u.is_host ? (u.is_superhost ? "Host · Superhost" : "Host") : "Guest"} · {u.city}
              </span>
            </span>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                u.is_host ? "bg-brand/10 text-brand-dark dark:bg-brand/20 dark:text-rose-300" : "bg-soft-2 text-ink"
              }`}
            >
              {u.is_host ? "Host" : "Guest"}
            </span>
            <ChevronRight size={18} className="text-muted" />
          </button>
        ))}
        {demoUsers.length === 0 && (
          <p className="rounded-xl bg-soft p-4 text-sm text-muted">
            Couldn&apos;t load demo accounts. Make sure the backend is running and seeded.
          </p>
        )}
      </div>
      <div className="my-6 flex items-center gap-4 text-xs text-muted">
        <hr className="flex-1 border-line" /> or <hr className="flex-1 border-line" />
      </div>
      <button
        onClick={() => toast.show("Phone and email sign-up are coming soon.")}
        className="w-full rounded-lg border border-ink py-3 font-semibold hover:bg-soft"
      >
        Continue with email
      </button>
    </Modal>
  );
}
