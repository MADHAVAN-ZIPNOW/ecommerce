import type { Metadata } from "next";
import { ProfileView } from "@/features/account/account-views";

export const metadata: Metadata = { title: "My account" };
export default function AccountPage() { return <ProfileView />; }
