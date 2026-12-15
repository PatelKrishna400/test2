import { AdminDashboard } from "@/components/admin-dashboard";
import { listFiles } from "@/lib/file-store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const files = await listFiles();
  return <AdminDashboard initialFiles={files} />;
}
