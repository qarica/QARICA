import { KhoShell } from "@/components/kho-shell";
import { requireUserContext } from "@/lib/auth";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user, organization } = await requireUserContext();
  return <KhoShell user={user} organization={organization}>{children}</KhoShell>;
}
