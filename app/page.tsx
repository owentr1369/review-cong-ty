"use client";

import { useState, useEffect, useCallback } from "react";

// ─── Types ──────────────────────────────────────────────────────────────────

interface Review {
  id: string;
  company_id: string;
  session_id: string | null;
  display_order: number;
  reviewer: string;
  refer_review_id: string | null;
  comment: string;
  original_comment: string | null;
  rating: number;
  like_score: number;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

interface ApiResponse {
  data: Review[];
  total: number;
  page: number;
  total_pages: number;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const BASE_URL =
  "https://congty.review/r1/congty/companies/fireapps/reviews";
const LIMIT = 20;

const STAR_COLORS: Record<number, string> = {
  1: "#ef4444",
  2: "#f97316",
  3: "#eab308",
  4: "#84cc16",
  5: "#22c55e",
};

const STAR_LABELS: Record<number, string> = {
  1: "Rất tệ",
  2: "Tệ",
  3: "Bình thường",
  4: "Tốt",
  5: "Xuất sắc",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getReviewerInitial(reviewer: string) {
  if (!reviewer || reviewer === "null") return "?";
  const num = parseInt(reviewer, 10);
  if (!isNaN(num)) {
    // Map number to letters A-Z
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    return letters[num % 26];
  }
  return reviewer.charAt(0).toUpperCase();
}

function getAvatarColor(reviewer: string) {
  const colors = [
    "#facc15", "#f97316", "#ef4444", "#ec4899",
    "#a855f7", "#6366f1", "#3b82f6", "#06b6d4",
    "#10b981", "#84cc16",
  ];
  const num = parseInt(reviewer, 10);
  const idx = isNaN(num) ? reviewer.charCodeAt(0) % colors.length : num % colors.length;
  return colors[idx];
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StarIcon({
  filled,
  color = "#facc15",
  size = 16,
}: {
  filled: boolean;
  color?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? color : "none"}
      stroke={filled ? color : "#4b5563"}
      strokeWidth={1.5}
      style={{ display: "inline-block", flexShrink: 0 }}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
      />
    </svg>
  );
}

function StarRating({
  rating,
  size = 14,
}: {
  rating: number;
  size?: number;
}) {
  const color = STAR_COLORS[rating] || "#facc15";
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <StarIcon key={i} filled={i <= rating} color={color} size={size} />
      ))}
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="rounded-xl border border-[#1f1f1f] bg-[#111] p-4 space-y-3">
      <div className="flex items-start gap-3">
        <div className="skeleton w-9 h-9 rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3.5 w-32" />
          <div className="skeleton h-3 w-24" />
        </div>
        <div className="skeleton h-4 w-20" />
      </div>
      <div className="space-y-1.5">
        <div className="skeleton h-3 w-full" />
        <div className="skeleton h-3 w-5/6" />
        <div className="skeleton h-3 w-3/4" />
      </div>
      <div className="flex gap-4">
        <div className="skeleton h-3 w-24" />
        <div className="skeleton h-3 w-20" />
      </div>
    </div>
  );
}

function ReviewCard({ review, index }: { review: Review; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const initial = getReviewerInitial(review.reviewer);
  const avatarColor = getAvatarColor(review.reviewer);
  const ratingColor = STAR_COLORS[review.rating] || "#facc15";
  const label = STAR_LABELS[review.rating] || "";

  const isLong = review.comment.length > 200;
  const displayComment =
    !isLong || expanded ? review.comment : review.comment.slice(0, 200) + "…";

  return (
    <div
      className="review-card fade-in-up rounded-xl border border-[#1f1f1f] bg-[#111] p-4 space-y-3"
      style={{ animationDelay: `${index * 40}ms` }}
    >
      {/* Header */}
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div
          className="flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-black font-bold text-sm"
          style={{ background: avatarColor }}
        >
          {initial}
        </div>

        {/* Reviewer info */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white truncate">
            Nhân viên #{review.reviewer}
          </p>
          <div className="flex items-center gap-2 mt-0.5">
            <StarRating rating={review.rating} size={13} />
            <span
              className="text-xs font-medium"
              style={{ color: ratingColor }}
            >
              {label}
            </span>
          </div>
        </div>

        {/* Rating badge */}
        <div
          className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-lg text-sm font-bold"
          style={{
            background: `${ratingColor}1a`,
            border: `1px solid ${ratingColor}40`,
            color: ratingColor,
          }}
        >
          {review.rating}
        </div>
      </div>

      {/* Comment */}
      <div>
        <p className="text-sm text-gray-300 leading-relaxed break-words">
          {displayComment}
        </p>
        {isLong && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="mt-1.5 text-xs font-medium"
            style={{ color: "#facc15" }}
          >
            {expanded ? "Thu gọn ▲" : "Xem thêm ▼"}
          </button>
        )}
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 border-t border-[#1f1f1f]">
        <span className="flex items-center gap-1.5 text-xs text-gray-500">
          <svg
            width={12}
            height={12}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          >
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          {formatDate(review.created_at)} · {formatTime(review.created_at)}
        </span>

        {review.like_score > 0 && (
          <span className="flex items-center gap-1 text-xs text-gray-500">
            <svg
              width={12}
              height={12}
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14z" />
              <path d="M7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3" />
            </svg>
            {review.like_score}
          </span>
        )}

        {review.is_deleted && (
          <span className="text-xs px-1.5 py-0.5 rounded bg-red-950 text-red-400 border border-red-900">
            Đã xóa
          </span>
        )}
      </div>
    </div>
  );
}

function PaginationButton({
  children,
  active,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={[
        "min-w-9 h-9 px-2 rounded-lg text-sm font-medium transition-all duration-150 flex items-center justify-center",
        active
          ? "bg-[#facc15] text-black font-bold scale-105 glow-pulse"
          : disabled
          ? "text-gray-600 cursor-not-allowed"
          : "text-gray-400 hover:bg-[#1f1f1f] hover:text-white active:scale-95",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Home() {
  const [selectedRating, setSelectedRating] = useState<number>(1);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReviews = useCallback(
    async (rating: number, page: number) => {
      setLoading(true);
      setError(null);
      try {
        const url = `${BASE_URL}?page=${page}&limit=${LIMIT}&rate=${rating}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        const json: ApiResponse = await res.json();
        setData(json);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Lỗi không xác định";
        setError(msg);
        setData(null);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchReviews(selectedRating, currentPage);
  }, [selectedRating, currentPage, fetchReviews]);

  const handleRatingChange = (rating: number) => {
    if (rating === selectedRating) return;
    setSelectedRating(rating);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    if (page === currentPage) return;
    setCurrentPage(page);
    // Smooth scroll to top
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Build page number array with ellipsis
  const getPaginationPages = (): (number | "…")[] => {
    if (!data) return [];
    const total = data.total_pages;
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

    const pages: (number | "…")[] = [];
    const cur = currentPage;

    pages.push(1);
    if (cur > 3) pages.push("…");
    for (let i = Math.max(2, cur - 1); i <= Math.min(total - 1, cur + 1); i++) {
      pages.push(i);
    }
    if (cur < total - 2) pages.push("…");
    pages.push(total);

    return pages;
  };

  const ratingStats = data
    ? {
        total: data.total,
        pages: data.total_pages,
      }
    : null;

  return (
    <div className="min-h-screen bg-black">
      {/* ── Header ── */}
      <header className="sticky top-0 z-30 border-b border-[#1f1f1f] bg-black/90 backdrop-blur-md">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          {/* Logo / Brand */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#facc15] flex items-center justify-center">
              <svg
                width={16}
                height={16}
                viewBox="0 0 24 24"
                fill="black"
              >
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-sm font-bold text-white leading-none">
                FireApps
              </h1>
              <p className="text-xs text-gray-500 leading-none mt-0.5">
                Đánh giá nhân viên
              </p>
            </div>
          </div>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Stats chip */}
          {ratingStats && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#facc15]/30 bg-[#facc15]/5">
              <svg
                width={12}
                height={12}
                viewBox="0 0 24 24"
                fill="none"
                stroke="#facc15"
                strokeWidth={2}
              >
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
              </svg>
              <span className="text-xs font-semibold text-[#facc15]">
                {ratingStats.total.toLocaleString("vi-VN")} đánh giá
              </span>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pb-10">
        {/* ── Star Filter ── */}
        <section className="py-4">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-3 font-medium">
            Lọc theo số sao
          </p>
          <div className="flex gap-2 flex-wrap">
            {[1, 2, 3, 4, 5].map((rating) => {
              const active = selectedRating === rating;
              const color = STAR_COLORS[rating];
              return (
                <button
                  key={rating}
                  id={`star-filter-${rating}`}
                  onClick={() => handleRatingChange(rating)}
                  className={[
                    "flex items-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-semibold transition-all duration-200 active:scale-95",
                    active
                      ? "scale-105 shadow-lg"
                      : "border-[#2a2a2a] bg-[#111] text-gray-400 hover:border-[#3a3a3a] hover:text-white",
                  ].join(" ")}
                  style={
                    active
                      ? {
                          background: `${color}18`,
                          borderColor: `${color}60`,
                          color: color,
                          boxShadow: `0 4px 20px ${color}20`,
                        }
                      : {}
                  }
                >
                  <StarIcon filled={true} color={active ? color : "#6b7280"} size={14} />
                  <span>{rating} sao</span>
                  {active && (
                    <span
                      className="text-xs font-normal opacity-70"
                    >
                      · {STAR_LABELS[rating]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* ── Results header ── */}
        {data && !loading && (
          <div className="flex items-center justify-between py-2 mb-3">
            <div className="flex items-center gap-2">
              <div
                className="w-1 h-4 rounded-full"
                style={{ background: STAR_COLORS[selectedRating] }}
              />
              <span className="text-sm text-gray-400">
                <span className="text-white font-semibold">
                  {data.total.toLocaleString("vi-VN")}
                </span>{" "}
                đánh giá {selectedRating} sao
              </span>
            </div>
            <span className="text-xs text-gray-600">
              Trang {data.page}/{data.total_pages}
            </span>
          </div>
        )}

        {/* ── Error state ── */}
        {error && (
          <div className="rounded-xl border border-red-900/50 bg-red-950/30 px-4 py-5 text-center my-6">
            <div className="text-2xl mb-2">⚠️</div>
            <p className="text-red-400 text-sm font-medium mb-1">
              Không thể tải dữ liệu
            </p>
            <p className="text-red-500/60 text-xs mb-4">{error}</p>
            <button
              onClick={() => fetchReviews(selectedRating, currentPage)}
              className="px-4 py-2 rounded-lg bg-red-900/40 text-red-300 text-sm hover:bg-red-900/60 transition-colors"
            >
              Thử lại
            </button>
          </div>
        )}

        {/* ── Loading skeletons ── */}
        {loading && (
          <div className="space-y-3 mt-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {/* ── Review cards ── */}
        {!loading && data && data.data.length > 0 && (
          <div className="space-y-3 mt-2">
            {data.data.map((review, i) => (
              <ReviewCard key={review.id} review={review} index={i} />
            ))}
          </div>
        )}

        {/* ── Empty state ── */}
        {!loading && data && data.data.length === 0 && (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">🌟</div>
            <p className="text-gray-400 text-sm">
              Không có đánh giá {selectedRating} sao nào.
            </p>
          </div>
        )}

        {/* ── Pagination ── */}
        {data && data.total_pages > 1 && !loading && (
          <nav
            className="flex items-center justify-center gap-1 mt-8 flex-wrap"
            aria-label="Phân trang"
          >
            {/* Prev */}
            <PaginationButton
              disabled={currentPage === 1}
              onClick={() => handlePageChange(currentPage - 1)}
            >
              <svg
                width={16}
                height={16}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 18l-6-6 6-6"
                />
              </svg>
            </PaginationButton>

            {/* Pages */}
            {getPaginationPages().map((p, i) =>
              p === "…" ? (
                <span key={`ellipsis-${i}`} className="text-gray-600 px-1 text-sm">
                  …
                </span>
              ) : (
                <PaginationButton
                  key={p}
                  active={p === currentPage}
                  onClick={() => handlePageChange(p as number)}
                >
                  {p}
                </PaginationButton>
              )
            )}

            {/* Next */}
            <PaginationButton
              disabled={currentPage === data.total_pages}
              onClick={() => handlePageChange(currentPage + 1)}
            >
              <svg
                width={16}
                height={16}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 18l6-6-6-6"
                />
              </svg>
            </PaginationButton>
          </nav>
        )}

        {/* ── Pagination jump info ── */}
        {data && data.total_pages > 1 && !loading && (
          <p className="text-center text-xs text-gray-700 mt-3">
            Hiển thị {(currentPage - 1) * LIMIT + 1}–
            {Math.min(currentPage * LIMIT, data.total)} trong{" "}
            {data.total.toLocaleString("vi-VN")} đánh giá
          </p>
        )}
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-[#1a1a1a] py-6 text-center">
        <p className="text-xs text-gray-700">
          © {new Date().getFullYear()} FireApps Review Dashboard
        </p>
      </footer>
    </div>
  );
}
