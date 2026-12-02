import type { Metadata } from "next";
import { AddressesView } from "@/features/account/account-views";

export const metadata: Metadata = { title: "My addresses" };
export default function AddressesPage() { return <AddressesView />; }
