"use client";
import { Field, Input, Select } from "@/components/ui";
import { STATES, type AddressInput } from "./schema";

export type AddressErrors = Partial<Record<keyof AddressInput, string>>;
export const emptyAddress: AddressInput = { name: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "" };

/** Shared by checkout and the address book. `errors` are shown under each field. */
export function AddressForm({ value, onChange, errors = {} }: { value: AddressInput; onChange: (v: AddressInput) => void; errors?: AddressErrors }) {
  const set = (k: keyof AddressInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Full name" required error={errors.name}><Input value={value.name} onChange={set("name")} autoComplete="name" /></Field>
      <Field label="Mobile number" required error={errors.phone}><Input value={value.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" placeholder="10-digit number" /></Field>
      <div className="sm:col-span-2"><Field label="House, flat, street" required error={errors.line1}><Input value={value.line1} onChange={set("line1")} autoComplete="address-line1" /></Field></div>
      <div className="sm:col-span-2"><Field label="Area, landmark (optional)" error={errors.line2}><Input value={value.line2} onChange={set("line2")} autoComplete="address-line2" /></Field></div>
      <Field label="City" required error={errors.city}><Input value={value.city} onChange={set("city")} autoComplete="address-level2" /></Field>
      <Field label="State" required error={errors.state}>
        <Select value={value.state} onChange={set("state")} autoComplete="address-level1"><option value="">Choose state</option>{STATES.map((s) => <option key={s} value={s}>{s}</option>)}</Select>
      </Field>
      <Field label="PIN code" required error={errors.pincode}><Input value={value.pincode} onChange={(e) => onChange({ ...value, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })} inputMode="numeric" autoComplete="postal-code" placeholder="6 digits" maxLength={6} /></Field>
    </div>
  );
}
