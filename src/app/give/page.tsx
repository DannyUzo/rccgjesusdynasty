"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import {
  Check,
  Copy,
  HeartHandshake,
  Landmark,
  Loader2,
} from "lucide-react";

export default function GivePage() {
  const accounts = useQuery(api.hub.listActiveGivingAccounts);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function handleCopy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // clipboard fallback ignored
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <h1 className="text-3xl sm:text-4xl font-bold text-[#2E0B57] tracking-tight">
          Give Online via Bank Transfer
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-2">
          &ldquo;Bring ye all the tithes into the storehouse...&rdquo; — Malachi
          3:10. Tap any account number below to copy instantly.
        </p>
      </div>

      {accounts === undefined ? (
        <div className="py-16 flex items-center justify-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-5 h-5 animate-spin" />
          Loading church giving accounts...
        </div>
      ) : accounts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <Landmark className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="font-bold text-slate-800">
            Giving Accounts Coming Soon
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Church bank details configured by the admin team will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {accounts.map((acc) => {
            const isNumberCopied = copiedId === `num:${acc._id}`;
            const isAllCopied = copiedId === `all:${acc._id}`;

            return (
              <div
                key={acc._id}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-100 text-amber-900">
                      {acc.category}
                    </span>
                    <span className="text-xs font-mono font-semibold text-slate-500">
                      {acc.currency}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 font-medium">Bank Name</p>
                  <p className="text-base font-bold text-[#2E0B57]">
                    {acc.bankName}
                  </p>

                  <p className="text-xs text-slate-500 font-medium mt-3">
                    Account Name
                  </p>
                  <p className="text-sm font-semibold text-slate-800">
                    {acc.accountName}
                  </p>

                  <div className="mt-4 bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-slate-500 font-medium">
                        Account Number
                      </p>
                      <p className="font-mono text-xl sm:text-2xl font-extrabold text-[#2E0B57] tracking-wider">
                        {acc.accountNumber}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(acc.accountNumber, `num:${acc._id}`)
                      }
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                        isNumberCopied
                          ? "bg-emerald-600 text-white"
                          : "bg-[#2E0B57] hover:bg-[#4C1182] text-white"
                      }`}
                    >
                      {isNumberCopied ? (
                        <>
                          <Check className="w-4 h-4" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>

                  {acc.note && (
                    <p className="text-xs text-slate-500 mt-3">{acc.note}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      `${acc.category}\nBank: ${acc.bankName}\nAccount Name: ${acc.accountName}\nAccount Number: ${acc.accountNumber}`,
                      `all:${acc._id}`
                    )
                  }
                  className="mt-4 w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
                >
                  {isAllCopied ? "✓ Full Details Copied!" : "Copy All Details"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

