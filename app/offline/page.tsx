import { WifiOff } from "lucide-react";

export const metadata = { title: "You are offline" };

export default function Offline() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-dark p-6 text-center text-on-dark">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-on-dark/10 text-primary"><WifiOff className="h-8 w-8" /></span>
      <h1 className="text-2xl font-bold">You are offline</h1>
      <p className="max-w-sm text-sm text-on-dark/70">Check your internet connection. Your cart is saved on this phone and will still be here when you are back online.</p>
      <a href="/" className="mt-2 inline-flex h-11 items-center rounded-lg bg-primary px-6 text-sm font-semibold text-on-primary">Try again</a>
    </div>
  );
}
