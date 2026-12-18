"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";

interface ReportIssueModalProps {
  restaurantId: string;
  restaurantName: string;
}

export function ReportIssueModal({ restaurantId, restaurantName }: ReportIssueModalProps) {
  const [open, setOpen] = useState(false);
  const [reportType, setReportType] = useState<"closed" | "wrong_hours" | "wrong_info">(
    "wrong_hours"
  );
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantId,
          reportType,
          details: details.trim(),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "回報失敗，請稍後再試");
        return;
      }
      setDone(true);
      setDetails("");
    } catch {
      setError("網路錯誤，請稍後再試");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setDone(false);
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-600 hover:bg-stone-50 transition cursor-pointer"
      >
        <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
        回報歇業 / 資訊錯誤
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div>
                <h3 className="text-base font-bold text-stone-900">回報餐廳資訊異動</h3>
                <p className="text-xs text-stone-500">{restaurantName}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full p-1 text-stone-500 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {done ? (
              <div className="py-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
                <p className="mt-2 text-sm font-semibold text-stone-900">已收到你的回報，感謝協助更新！</p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mt-4 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  關閉
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                    問題類型
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { key: "wrong_hours", label: "時間有誤" },
                      { key: "closed", label: "已歇業" },
                      { key: "wrong_info", label: "地址/其他" },
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() =>
                          setReportType(opt.key as "closed" | "wrong_hours" | "wrong_info")
                        }
                        className={`rounded-xl border py-2 text-xs font-semibold transition cursor-pointer ${
                          reportType === opt.key
                            ? "border-orange-500 bg-orange-50 text-orange-700"
                            : "border-stone-200 bg-white text-stone-600"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    補充說明（選填）
                  </label>
                  <textarea
                    rows={3}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="例如：現在改週三公休、晚上只開到 20:30..."
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>

                {error && <p className="text-xs text-rose-600">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-orange-600 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? "送出中..." : "送出回報"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
