import type { Metadata } from "next";
import { ForgotForm } from "@/features/account/auth-forms";

export const metadata: Metadata = { title: "Forgot password" };
export default function ForgotPage() { return <ForgotForm />; }
