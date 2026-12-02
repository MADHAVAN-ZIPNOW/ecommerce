"use client";
import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Star } from "lucide-react";
import { toast } from "sonner";
import { useUser } from "@/components/providers";
import { Stars } from "@/components/store/product-card";
import { Tabs } from "@/components/ui";
import { api, ApiError } from "@/lib/client";
import { cn, fmtDate } from "@/lib/utils";
import type { ReviewSummary, ReviewView } from "@/server/reviews";

type Data = { items: ReviewView[]; summary: ReviewSummary };
type Tab = "description" | "specs" | "reviews";

export function ProductTabs({ productId, description, specs, initial }: { productId: string; description: string; specs: { label: string; value: string }[]; initial: Data }) {
  const [tab, setTab] = React.useState<Tab>("description");
  const q = useQuery({ queryKey: ["reviews", productId], queryFn: () => api.get<Data>(`/api/store/reviews?productId=${productId}`), initialData: initial, staleTime: 30_000 });
  const data = q.data;
  const tabs: { id: Tab; label: string; count?: number }[] = [{ id: "description", label: "Description" }, { id: "specs", label: "Specifications" }, { id: "reviews", label: "Reviews", count: data.summary.count }];
  return (
    <section aria-label="Product details" id="details">
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      <div className="pt-6" role="tabpanel">
        {tab === "description" && (description.trim() ? <p className="max-w-3xl whitespace-pre-line leading-relaxed text-ink/90">{description}</p> : <p className="text-sm text-muted">No description has been added for this product yet.</p>)}
        {tab === "specs" && (specs.length ? (
          <dl className="max-w-2xl divide-y divide-line overflow-hidden rounded-2xl border border-line">
            {specs.map((s, i) => <div key={i} className="grid grid-cols-[2fr_3fr] gap-4 px-4 py-3 text-sm even:bg-soft"><dt className="font-medium text-muted">{s.label}</dt><dd>{s.value}</dd></div>)}
          </dl>
        ) : <p className="text-sm text-muted">No specifications have been added for this product yet.</p>)}
        {tab === "reviews" && <Reviews productId={productId} data={data} />}
      </div>
    </section>
  );
}

function Reviews({ productId, data }: { productId: string; data: Data }) {
  const { summary, items } = data;
  const mine = items.find((r) => r.mine);
  return (
    <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
      <div className="space-y-6">
        {summary.count > 0 ? (
          <div className="rounded-2xl border border-line p-5">
            <div className="flex items-center gap-4"><span className="text-4xl font-bold">{summary.avg.toFixed(1)}</span><div><Stars value={summary.avg} size={18} /><p className="mt-1 text-xs text-muted">{summary.count} {summary.count === 1 ? "review" : "reviews"}</p></div></div>
            <ul className="mt-4 space-y-2" aria-label="Rating distribution">
              {([5, 4, 3, 2, 1] as const).map((s) => (
                <li key={s} className="flex items-center gap-3 text-xs"><span className="w-10 shrink-0">{s} star</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-soft"><span className="block h-full rounded-full bg-primary" style={{ width: `${(summary.dist[s] / summary.count) * 100}%` }} /></span>
                  <span className="w-6 text-right text-muted">{summary.dist[s]}</span></li>
              ))}
            </ul>
          </div>
        ) : <p className="rounded-2xl border border-dashed border-line bg-soft p-5 text-sm text-muted">No reviews yet. Be the first to share your thoughts.</p>}
        <ReviewForm productId={productId} mine={mine} />
      </div>
      <ul className="space-y-4">
        {items.map((r) => (
          <li key={r.id} className="rounded-2xl border border-line p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-dark font-semibold text-primary" aria-hidden>{r.name.slice(0, 1).toUpperCase()}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1"><b className="text-sm">{r.name}{r.mine && " (you)"}</b>
                  {r.verified && <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-strong"><BadgeCheck className="h-3.5 w-3.5" aria-hidden />Verified buyer</span>}</div>
                <div className="mt-1 flex items-center gap-2 text-xs text-muted"><Stars value={r.rating} size={13} /><time dateTime={r.createdAt}>{fmtDate(r.createdAt)}</time></div>
              </div>
            </div>
            {r.title && <h3 className="mt-3 text-sm font-semibold">{r.title}</h3>}
            {r.comment && <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink/90">{r.comment}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReviewForm({ productId, mine }: { productId: string; mine?: ReviewView }) {
  const user = useUser();
  const qc = useQueryClient();
  const [rating, setRating] = React.useState(mine?.rating ?? 0);
  const [title, setTitle] = React.useState(mine?.title ?? "");
  const [comment, setComment] = React.useState(mine?.comment ?? "");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [hover, setHover] = React.useState(0);
  React.useEffect(() => { if (mine) { setRating(mine.rating); setTitle(mine.title); setComment(mine.comment); } }, [mine?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const m = useMutation({
    mutationFn: () => api.post<Data>("/api/store/reviews", { productId, rating, title, comment }),
    onSuccess: (d) => { qc.setQueryData(["reviews", productId], d); setErrors({}); toast.success(mine ? "Your review was updated" : "Thank you for your review"); },
    onError: (e) => { if (e instanceof ApiError) { setErrors(e.fields ?? {}); toast.error(e.fields ? "Please check your review" : e.message); } else toast.error("Could not save your review."); },
  });
  if (!user) {
    return <div className="rounded-2xl bg-soft p-5 text-sm"><p className="font-semibold">Share your experience</p><p className="mt-1 text-muted">Please sign in to write a review.</p><Link href={`/login?next=${encodeURIComponent(typeof window === "undefined" ? "/shop" : window.location.pathname)}`} className="mt-3 inline-flex h-10 items-center rounded-lg bg-dark px-5 text-sm font-semibold text-on-dark">Sign in</Link></div>;
  }
  const field = "w-full rounded-lg border border-line bg-bg px-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30";
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!rating) { setErrors({ rating: "Please choose a rating from 1 to 5." }); return; } m.mutate(); }} className="space-y-4 rounded-2xl border border-line p-5" noValidate>
      <h3 className="text-base font-semibold">{mine ? "Edit your review" : "Write a review"}</h3>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Your rating</legend>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer" onMouseEnter={() => setHover(n)}>
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="peer sr-only" aria-label={`${n} star${n > 1 ? "s" : ""}`} />
              <Star className={cn("h-8 w-8 transition-colors peer-focus-visible:rounded peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-primary", n <= (hover || rating) ? "fill-primary text-primary" : "text-line")} aria-hidden />
            </label>
          ))}
        </div>
        {errors.rating && <p role="alert" className="mt-1 text-xs text-bad">{errors.rating}</p>}
      </fieldset>
      <div className="space-y-1.5"><label htmlFor="rv-title" className="text-sm font-medium">Title <span className="text-muted">(optional)</span></label><input id="rv-title" value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} className={cn(field, "h-10")} />{errors.title && <p role="alert" className="text-xs text-bad">{errors.title}</p>}</div>
      <div className="space-y-1.5"><label htmlFor="rv-comment" className="text-sm font-medium">Review <span className="text-muted">(optional)</span></label><textarea id="rv-comment" value={comment} maxLength={2000} rows={4} onChange={(e) => setComment(e.target.value)} className={cn(field, "py-2")} />{errors.comment && <p role="alert" className="text-xs text-bad">{errors.comment}</p>}</div>
      <button disabled={m.isPending} className="h-11 w-full rounded-lg bg-primary text-sm font-semibold text-on-primary disabled:opacity-60">{m.isPending ? "Saving..." : mine ? "Update review" : "Submit review"}</button>
    </form>
  );
}
