import React from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { SidebarPortal } from "@/components/layout/SidebarPortal";

export const dynamic = "force-dynamic";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "RT_RW") {
    redirect("/admin");
  }

  return <SidebarPortal session={session}>{children}</SidebarPortal>;
}
