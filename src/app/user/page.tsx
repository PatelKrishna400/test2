import type { Metadata } from "next";
import { UserPanel } from "@/components/user-panel";

export const metadata: Metadata = {
  title: "User File Lookup — Denote Code Portal",
  description: "Look up, preview, and download files using an assigned denote code.",
};

export default function UserPage() {
  return <UserPanel />;
}
