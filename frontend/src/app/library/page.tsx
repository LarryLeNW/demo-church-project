"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { useLanguage } from "@/lib/i18n/language-context";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { formatVideoDuration, LIBRARY_CATEGORY_LABELS, type LibraryResource } from "@/lib/api/library";
import { isUploadedVideo } from "@/lib/api/media";
import { usePublicList } from "@/lib/api/use-public-list";
import { useDebouncedSearch } from "@/lib/use-debounced-search";
import { PaginationBar } from "@/components/admin/pagination-bar";

import {
  Video,
  Search,
  Download,
  Play,
  FileText,
  Filter,
  X,
  Clock,
  Bookmark,
  ChevronRight,
  RotateCcw,
} from "lucide-react";

const DEFAULT_COVER = "/covers/discipleship-101.svg";

export default function LibraryPage() {
  const { isEn, bilingual } = useLanguage();
  const [activeTab, setActiveTab] = useState<"books" | "videos">("books");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [page, setPage] = useState(1);
  const { input: searchTerm, query: search, update: updateSearch, clear: clearSearch } =
    useDebouncedSearch(() => setPage(1));
  const [playingVideo, setPlayingVideo] = useState<{
    title: string;
    speaker: string;
    duration: string;
    videoUrl: string;
  } | null>(null);

  // Đường kẻ active trượt mượt mà giữa các tab
  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const booksTabRef = useRef<HTMLButtonElement>(null);
  const videosTabRef = useRef<HTMLButtonElement>(null);
  const [activeUnderline, setActiveUnderline] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  useEffect(() => {
    const updateUnderline = () => {
      const activeEl = activeTab === "books" ? booksTabRef.current : videosTabRef.current;
      const containerEl = tabsContainerRef.current;
      if (!activeEl || !containerEl) return;

      const containerRect = containerEl.getBoundingClientRect();
      const elRect = activeEl.getBoundingClientRect();

      setActiveUnderline({
        left: elRect.left - containerRect.left,
        width: elRect.width,
        ready: true,
      });
    };

    updateUnderline();
    const timer = setTimeout(updateUnderline, 50);

    window.addEventListener("resize", updateUnderline);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", updateUnderline);
    };
  }, [activeTab, isEn]);

  const categories = [
    { id: "all", labelVi: "Tất Cả Chủ Đề", labelEn: "All Topics" },
    { id: "theology", labelVi: "Giải Kinh & Thần Học", labelEn: "Biblical Exegesis" },
    { id: "discipleship", labelVi: "Môn Đồ Hóa Căn Bản", labelEn: "Discipleship Life" },
    { id: "habits", labelVi: "Thói Quen Thuộc Linh", labelEn: "Spiritual Disciplines" },
    { id: "leadership", labelVi: "Lãnh Đạo Mục Vụ", labelEn: "Pastoral Leadership" },
  ];

  const params = new URLSearchParams({
    page: String(page),
    limit: "12",
    type: activeTab === "books" ? "book" : "video",
  });
  if (selectedCategory !== "all") params.set("category", selectedCategory);
  if (search) params.set("search", search);
  const { data, loading, error, retry } = usePublicList<LibraryResource>(`/library?${params}`);
  const resources = data?.items ?? [];

  const books = resources
    .filter((r) => r.type === "book")
    .map((r) => ({
      id: r.id,
      titleVi: r.titleVi,
      titleEn: r.titleEn || r.titleVi,
      author: r.author,
      category: r.category,
      pages: r.pages,
      cover: r.coverUrl || DEFAULT_COVER,
      descVi: r.descriptionVi ?? "",
      descEn: r.descriptionEn || r.descriptionVi || "",
      fileSize: r.fileSize ?? "",
      format: r.format,
      fileUrl: r.fileUrl,
    }));

  const videos = resources
    .filter((r) => r.type === "video")
    .map((r) => ({
      id: r.id,
      titleVi: r.titleVi,
      titleEn: r.titleEn || r.titleVi,
      speaker: r.author,
      category: r.category,
      duration: r.duration ? formatVideoDuration(r.duration) : "—",
      thumbnail: r.coverUrl || DEFAULT_COVER,
      descVi: r.descriptionVi ?? "",
      descEn: r.descriptionEn || r.descriptionVi || "",
      videoUrl: r.videoUrl,
    }));

  const selectTab = (tab: "books" | "videos") => {
    setActiveTab(tab);
    setPage(1);
  };

  const selectCategory = (category: string) => {
    setSelectedCategory(category);
    setPage(1);
  };

  return (
    <div className="min-h-screen flex flex-col relative text-slate-800 bg-[#FBF9F5]">
      <PublicHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-8 pt-5 sm:px-8 sm:pb-14 sm:pt-8">
        <div className="mb-4 flex items-center gap-3 sm:mb-5">
          <Breadcrumb
            items={[
              { label: bilingual("Thư Viện & Kho Bài Giảng", "Library & Sermon Vault") },
            ]}
            className="[&_a]:min-h-12"
          />
          <span className="text-xs font-serif text-[#6A2E00] font-semibold hidden sm:inline sm:max-w-[45%] sm:shrink-0 px-3.5 py-1 rounded-full bg-white/80 backdrop-blur-md border border-[#F2B277]/40 shadow-2xs">
            {bilingual("Kho sách, tài liệu & bài giảng bồi linh", "Spiritual books, documents & sermon media")}
          </span>
        </div>

        {/* ============================================================== */}
        {/* 2. THƯ VIỆN ĐIỀU HƯỚNG & TÌM KIẾM (THEOLOGICAL DIRECTORY BAR)    */}
        {/* Thiết kế thanh lịch, trang nghiêm, loại bỏ hoàn toàn dáng AI    */}
        {/* ============================================================== */}
        <section className="bg-white/90 backdrop-blur-xl rounded-2xl sm:rounded-3xl border border-[#F2B277]/40 p-4 sm:p-5 shadow-xl space-y-4 animate-fade-up text-[#2B1200]">
          {/* Hàng 1: Tabs Điều Hướng & Ô Tìm Kiếm */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#F2B277]/40 pb-0">
            {/* Tabs Thánh Đường: Đường Kẻ Vàng Kim Trượt Mượt Mà */}
            <div ref={tabsContainerRef} className="relative flex items-center gap-6 sm:gap-8">
              <button
                ref={booksTabRef}
                type="button"
                onClick={() => selectTab("books")}
                aria-pressed={activeTab === "books"}
                className={`pb-3 pt-1 text-sm sm:text-base font-serif flex items-center gap-2 transition-colors duration-200 relative cursor-pointer ${
                  activeTab === "books"
                    ? "text-[#D96C00] font-bold"
                    : "text-[#6A2E00] hover:text-[#D96C00] font-semibold"
                }`}
              >
                <FileText className="w-4 h-4 text-[#D96C00] shrink-0" />
                <span>{bilingual("Sách Bồi Linh", "Study Books")}</span>
              </button>

              <button
                ref={videosTabRef}
                type="button"
                onClick={() => selectTab("videos")}
                aria-pressed={activeTab === "videos"}
                className={`pb-3 pt-1 text-sm sm:text-base font-serif flex items-center gap-2 transition-colors duration-200 relative cursor-pointer ${
                  activeTab === "videos"
                    ? "text-[#D96C00] font-bold"
                    : "text-[#6A2E00] hover:text-[#D96C00] font-semibold"
                }`}
              >
                <Video className="w-4 h-4 text-[#D96C00] shrink-0" />
                <span>{bilingual("Video Bài Giảng", "Video Sermons")}</span>
              </button>

              {/* Đường kẻ trượt active mượt mà chuyển động giữa các tab */}
              <span
                aria-hidden="true"
                className={`absolute -bottom-[1px] h-[2.5px] bg-[#D96C00] rounded-full pointer-events-none transition-all duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] shadow-[0_1px_6px_rgba(217,108,0,0.45)] ${
                  activeUnderline.ready ? "opacity-100" : "opacity-0"
                }`}
                style={{
                  left: `${activeUnderline.left}px`,
                  width: `${activeUnderline.width}px`,
                }}
              />
            </div>

            {/* Ô Tìm Kiếm Kính Tối Thanh Nhã */}
            <div className="relative w-full sm:w-72 pb-2">
              <Search className="w-4 h-4 text-[#D96C00] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label={bilingual("Tìm tài liệu thư viện", "Search library resources")}
                placeholder={bilingual("Tìm kiếm tài liệu, diễn giả...", "Search books, topics, speakers...")}
                value={searchTerm}
                onChange={(e) => updateSearch(e.target.value)}
                className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-[#FFFBF7] border border-[#F2B277]/50 rounded-xl text-[#2B1200] placeholder:text-[#6A2E00]/60 focus:outline-none focus:border-[#D96C00] focus:ring-1 focus:ring-[#D96C00]/30 transition-all min-h-[38px]"
              />
              {(searchTerm || search) && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label={bilingual("Xóa tìm kiếm", "Clear search")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6A2E00]/50 hover:text-[#D96C00] p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Hàng 2: Bộ Lọc Chủ Đề Tinh Tế (Không Dùng Kẹo Tròn Màu Vàng Chói) */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-1 text-left">
            <span className="text-xs font-semibold text-[#6A2E00] flex items-center gap-1.5 mr-1 font-serif">
              <Filter className="w-3.5 h-3.5 text-[#D96C00] shrink-0" />
              <span>{bilingual("Chủ đề:", "Topics:")}</span>
            </span>

            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectCategory(cat.id)}
                  aria-pressed={isSelected}
                  className={`px-3 py-1.5 rounded-lg text-xs font-serif transition-all cursor-pointer border ${
                    isSelected
                      ? "bg-[#D96C00] border-[#D96C00] text-white font-bold shadow-xs"
                      : "bg-[#FFF1E6] border-[#F2B277]/50 text-[#6A2E00] font-semibold hover:bg-[#FCE2CE]"
                  }`}
                >
                  {isEn ? cat.labelEn : cat.labelVi}
                </button>
              );
            })}
          </div>
        </section>

        {loading && <p role="status" className="mt-6 text-sm text-slate-700">{bilingual("Đang tải thư viện…", "Loading the library…")}</p>}
        {error && (
          <div role="alert" className="mt-6 rounded-xl border border-amber-200 bg-white p-5 text-sm text-slate-800">
            <p>{bilingual("Không thể tải thư viện.", "Unable to load the library.")}</p>
            <button type="button" onClick={retry} className="min-h-12 font-semibold text-primary-800 hover:underline">
              {bilingual("Thử lại", "Try again")}
            </button>
          </div>
        )}
        {data?.items.length === 0 && (
          <div className="mt-6 rounded-xl border border-amber-200 bg-white p-5 text-sm text-slate-800">
            <p>{bilingual("Không tìm thấy tài liệu phù hợp.", "No matching resources found.")}</p>
            {(searchTerm || search || selectedCategory !== "all") && (
              <button type="button" onClick={() => { clearSearch(); selectCategory("all"); }} className="inline-flex min-h-12 items-center gap-2 font-semibold text-primary-800 hover:underline">
                <RotateCcw aria-hidden="true" className="size-4" />
                {bilingual("Xóa bộ lọc", "Clear filters")}
              </button>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* 4. TAB 1: SÁCH & TÀI LIỆU (Cathedral Arch Book Gallery) */}
        {/* ============================================================== */}
        {books.length > 0 && (
          <section className="mt-10 space-y-6 animate-fade-up sm:mt-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
              {books.map((book, idx) => (
                <div
                  key={book.id}
                  className="rounded-t-[36px] sm:rounded-t-[44px] rounded-b-2xl sm:rounded-b-3xl bg-white/95 backdrop-blur-xl border border-[#F2B277]/40 hover:border-[#D96C00]/60 shadow-xl hover:-translate-y-1.5 transition-all duration-300 p-5 sm:p-7 flex flex-col sm:flex-row gap-6 justify-between group text-[#2B1200]"
                  style={{ animationDelay: `${(idx + 1) * 75}ms` }}
                >
                  {/* Cathedral Arched Book Cover */}
                  <div className="relative aspect-[3/4] w-full sm:w-40 rounded-t-[30px] sm:rounded-t-[36px] rounded-b-xl bg-[#FFF1E6] border border-[#F2B277]/40 overflow-hidden shrink-0 shadow-md group-hover:shadow-lg transition-shadow">
                    <Image
                      src={book.cover}
                      alt={book.titleVi}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {book.format && (
                      <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/90 text-[#9C3F00] border border-[#F2B277]/50 font-mono shadow-xs">
                        {book.format}
                      </div>
                    )}
                    {/* Golden Bookmark ribbon simulation */}
                    <div className="absolute top-0 right-4 w-4 h-8 bg-[#D96C00] shadow-md flex items-end justify-center pb-1">
                      <Bookmark className="w-2.5 h-2.5 text-white" />
                    </div>
                  </div>

                  {/* Book Details */}
                  <div className="flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-0.5 rounded-full bg-[#FFF1E6] text-[#9C3F00] border border-[#F2B277]/50">
                          {bilingual(LIBRARY_CATEGORY_LABELS[book.category].vi, LIBRARY_CATEGORY_LABELS[book.category].en)}
                        </span>
                        <span className="text-xs text-[#6A2E00] font-sans font-medium">
                          {[book.pages ? bilingual(`${book.pages} trang`, `${book.pages} pages`) : "", book.fileSize].filter(Boolean).join(" • ")}
                        </span>
                      </div>

                      <h3 className="font-scripture text-lg sm:text-xl font-bold text-[#6A2E00] group-hover:text-[#D96C00] transition-colors leading-snug [text-wrap:balance]">
                        {isEn ? book.titleEn : book.titleVi}
                      </h3>

                      <p className="text-xs text-[#6A2E00] font-serif font-bold">
                        {book.author}
                      </p>

                      <p className="text-xs text-slate-700 leading-relaxed font-sans line-clamp-3 [text-wrap:pretty]">
                        {isEn ? book.descEn : book.descVi}
                      </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="pt-2.5 border-t border-[#F2B277]/30 flex flex-wrap items-center gap-2">
                      {book.fileUrl ? (
                        <a
                          href={book.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D96C00] hover:bg-[#BA5500] text-white text-xs font-semibold whitespace-nowrap transition-all shadow-sm cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>{bilingual("Mở tài liệu", "Open resource")}</span>
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-500 text-xs font-semibold whitespace-nowrap border border-slate-200">
                          <Download className="w-3 h-3" />
                          <span>{bilingual("Chưa có tệp tài liệu", "File unavailable")}</span>
                        </span>
                      )}

                    </div>
                  </div>
                </div>
              ))}
            </div>

          </section>
        )}

        {/* ============================================================== */}
        {/* 5. TAB 2: VIDEO BÀI GIẢNG (Cathedral Arched Media Showcase) */}
        {/* ============================================================== */}
        {videos.length > 0 && (
          <section className="mt-10 space-y-6 animate-fade-up sm:mt-12">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
              {videos.map((video, idx) => (
                <div
                  key={video.id}
                  className="rounded-t-[44px] rounded-b-3xl bg-white/95 backdrop-blur-xl border border-[#F2B277]/40 hover:border-[#D96C00]/60 shadow-xl hover:-translate-y-1.5 transition-all duration-300 overflow-hidden flex flex-col justify-between group text-[#2B1200]"
                  style={{ animationDelay: `${(idx + 1) * 75}ms` }}
                >
                  {/* Cathedral Arched Video Frame */}
                  <div className="relative aspect-video bg-[#FFF1E6] overflow-hidden rounded-t-[44px]">
                    <Image
                      src={video.thumbnail}
                      alt={video.titleVi}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500 opacity-90"
                    />
                    <span className="absolute bottom-3 right-4 px-3 py-1 rounded-full bg-black/75 text-xs text-white font-mono flex items-center gap-1.5 border border-white/20">
                      <Clock className="w-3.5 h-3.5 text-[#F2B277]" />
                      <span>{video.duration}</span>
                    </span>
                  </div>

                  <div className="p-6 sm:p-7 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#9C3F00] uppercase tracking-wider bg-[#FFF1E6] px-3 py-0.5 rounded-full border border-[#F2B277]/50">
                        {bilingual(LIBRARY_CATEGORY_LABELS[video.category].vi, LIBRARY_CATEGORY_LABELS[video.category].en)}
                      </span>
                    </div>

                    <h3 className="font-scripture text-lg font-bold text-[#6A2E00] group-hover:text-[#D96C00] transition-colors leading-snug [text-wrap:balance]">
                      {isEn ? video.titleEn : video.titleVi}
                    </h3>

                    <p className="text-xs text-[#6A2E00] font-serif font-bold">
                      {video.speaker}
                    </p>

                    <p className="text-xs text-slate-700 line-clamp-3 leading-relaxed font-sans [text-wrap:pretty]">
                      {isEn ? video.descEn : video.descVi}
                    </p>
                  </div>

                  <div className="p-6 pt-0">
                    {video.videoUrl ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (!video.videoUrl) return;
                          setPlayingVideo({
                            title: isEn ? video.titleEn : video.titleVi,
                            speaker: video.speaker,
                            duration: video.duration,
                            videoUrl: video.videoUrl,
                          });
                        }}
                        className="inline-flex min-h-12 items-center gap-1.5 text-sm font-semibold text-primary-800 hover:underline"
                      >
                        {bilingual("Xem bài giảng", "Watch sermon")}
                        <ChevronRight aria-hidden="true" className="size-4" />
                      </button>
                    ) : (
                      <p className="text-sm text-slate-600">{bilingual("Chưa có video", "Video unavailable")}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

          </section>
        )}

        {data && (data.totalPages > 1 || page > 1) && (
          <PaginationBar page={data.page} limit={data.limit} total={data.total} totalPages={data.totalPages} onPageChange={setPage} className="mt-6 [&_button]:min-h-12 [&_button]:min-w-12" />
        )}

        {/* ============================================================== */}
        {/* MODAL: Video Player */}
        {/* ============================================================== */}
        {playingVideo && (
          <div className="fixed inset-0 z-50 bg-[#2B1200]/60 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white/95 rounded-3xl border border-[#F2B277]/50 w-full max-w-3xl overflow-hidden shadow-2xl space-y-4 p-5 sm:p-6 text-left animate-scale-in text-[#2B1200]">
              <div className="flex items-center justify-between pb-3 border-b border-[#F2B277]/30">
                <div>
                  <span className="text-xs font-bold text-[#9C3F00] uppercase font-serif tracking-widest block">
                    {bilingual("Phát Video Bài Giảng SAM", "Now Playing")}
                  </span>
                  <h3 className="font-scripture font-bold text-base sm:text-lg text-[#6A2E00] truncate max-w-xl">
                    {playingVideo.title}
                  </h3>
                </div>
                <button
                  onClick={() => setPlayingVideo(null)}
                  className="p-2 rounded-full bg-[#FFF5ED] hover:bg-[#FCE2CE] text-[#6A2E00] border border-[#F2B277]/40 cursor-pointer transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {playingVideo.videoUrl && isUploadedVideo(playingVideo.videoUrl) ? (
                <video
                  className="aspect-video w-full rounded-2xl bg-black"
                  src={playingVideo.videoUrl}
                  aria-label={playingVideo.title}
                  controls
                  playsInline
                  preload="metadata"
                />
              ) : (
                <div className="relative aspect-video bg-[#2B1200] rounded-2xl overflow-hidden flex flex-col items-center justify-center p-6 text-center border border-[#F2B277]/30 text-white">
                  <div className="w-16 h-16 rounded-full bg-[#D96C00]/30 border-2 border-[#D96C00] flex items-center justify-center text-[#D96C00] mb-3 animate-pulse">
                    <Play className="w-8 h-8 ml-1 fill-[#D96C00]" />
                  </div>
                  <p className="font-serif text-lg text-[#FFF1E6] font-bold">
                    {playingVideo.speaker}
                  </p>
                  <p className="text-xs text-[#F2B277] font-sans mt-1">
                    {bilingual("Độ dài:", "Duration:")} {playingVideo.duration}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 gap-2">
                <span className="text-xs text-slate-500 font-serif">
                  Spiritual Advance Ministry • Sermon Vault
                </span>
                {playingVideo.videoUrl && (
                  <a
                    href={playingVideo.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-auto inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#D96C00] hover:bg-[#BA5500] text-xs font-bold text-white transition-colors shadow-sm"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>{bilingual("Xem Video", "Watch Video")}</span>
                  </a>
                )}
                <button
                  onClick={() => setPlayingVideo(null)}
                  className="px-5 py-2 rounded-full bg-[#FFF5ED] hover:bg-[#FCE2CE] border border-[#F2B277]/40 text-xs font-bold text-[#6A2E00] cursor-pointer transition-colors"
                >
                  {bilingual("Đóng", "Close")}
                </button>
              </div>
            </div>
          </div>
        )}

      </main>

      <PublicFooter />
    </div>
  );
}
