"use client";
// =============================================================
// LANDING EBOOK CTA — Auth-aware landing-page eBook banner:
// • Before sign up: prompts free sign-up to download PDF
// • After sign up: displays direct 1-click PDF download right on `/`
// =============================================================
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { BookOpen, ArrowRight, Download, CheckCircle2, Lock } from "lucide-react";

export function LandingHeroEbookLink() {
  const { user, loading } = useAuth();

  if (!loading && user) {
    return (
      <a
        href="/fit-mom-20-comeback-handbook.pdf"
        download="Fit-Mom-20-Comeback-Handbook.pdf"
        className="font-bold text-plum underline hover:text-plum-500 inline-flex items-center gap-1"
      >
        <Download className="w-3.5 h-3.5" /> Download Free 36-Page Mom eBook (PDF)
      </a>
    );
  }

  return (
    <Link
      href="/signup?gift=ebook"
      className="font-bold text-plum underline hover:text-plum-500"
    >
      Download our Free 36-Page Mom eBook (PDF) after free sign up →
    </Link>
  );
}

export function LandingHandbookSection() {
  const { user, userData, loading } = useAuth();
  const isSignedUp = !loading && Boolean(user);

  return (
    <section id="free-ebook" className="px-6 py-12 max-w-4xl mx-auto">
      <div className="card-soft border-2 border-peach-200 bg-gradient-to-br from-peach-50/80 via-white to-blush-50/60 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2.5 text-center md:text-left">
          {isSignedUp ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-sage-600 text-white px-3 py-1 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" /> Free 36-Page eBook Unlocked
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-plum text-white px-3 py-1 rounded-full">
              <Lock className="w-3.5 h-3.5" /> Free After Sign Up • 36-Page PDF
            </span>
          )}

          <h2 className="text-2xl sm:text-3xl font-heading font-bold text-plum">
            The Exhausted Mom&apos;s 7-Day Comeback Handbook
          </h2>
          <p className="text-sm text-plum/75 max-w-xl leading-relaxed">
            {isSignedUp ? (
              <>
                Thanks for signing up! Download your complete <strong>36-page printable workbook</strong> free anytime — includes the <strong>3-Speed Broken-Sleep Rule</strong>, <strong>60s Diastasis &amp; C-Section Photo Guide</strong>, <strong>2 AM &ldquo;Mommy Thumb&rdquo; Scoop Photos</strong>, and <strong>4 regional 7-day menus &amp; shopping lists</strong>.
              </>
            ) : (
              <>
                Unlock &amp; download our complete <strong>36-page printable workbook</strong> right after your free sign-up: the <strong>3-Speed Broken-Sleep Rule</strong>, <strong>60s Diastasis &amp; C-Section Photo Guide</strong>, <strong>2 AM &ldquo;Mommy Thumb&rdquo; Scoop Photos</strong>, <strong>4 regional 7-day menus &amp; shopping lists</strong>, evening sleep downshift, and fridge trackers.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0 w-full md:w-auto">
          {isSignedUp ? (
            <>
              <a
                href="/fit-mom-20-comeback-handbook.pdf"
                download="Fit-Mom-20-Comeback-Handbook.pdf"
                className="btn-primary py-3 px-5 text-xs sm:text-sm"
              >
                <Download className="w-4 h-4" /> Download Free eBook (PDF)
              </a>
              <Link
                href={userData?.isPaid ? "/dashboard" : "/handbook"}
                className="btn-secondary py-2.5 px-5 text-xs sm:text-sm text-center"
              >
                <BookOpen className="w-4 h-4" />{" "}
                {userData?.isPaid ? "Open My Dashboard" : "Read eBook Online"}
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/signup?gift=ebook"
                className="btn-primary py-3 px-5 text-xs sm:text-sm"
              >
                <Lock className="w-4 h-4" /> Sign Up Free to Download eBook{" "}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/handbook"
                className="btn-secondary py-2.5 px-5 text-xs sm:text-sm text-center"
              >
                Read Chapter 1 Preview Free
              </Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
