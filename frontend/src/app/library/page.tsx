"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { FixedWorldMapBackground } from "@/components/fixed-world-map-background";
import { useLanguage } from "@/lib/i18n/language-context";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import {
  BookOpen,
  Video,
  Search,
  Download,
  Play,
  FileText,
  Filter,
  Sparkles,
  X,
  Clock,
  CheckCircle2,
  Bookmark,
  Share2,
  ChevronRight,
  RotateCcw,
} from "lucide-react";

export default function LibraryPage() {
  const { isEn, bilingual } = useLanguage();
  const [activeTab, setActiveTab] = useState<"books" | "videos">("books");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [playingVideo, setPlayingVideo] = useState<{ title: string; speaker: string; duration: string } | null>(null);
  const [readingBook, setReadingBook] = useState<{ title: string; author: string; pages: number } | null>(null);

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

  const books = [
    {
      id: "b1",
      titleVi: "Nguyên Tắc Môn Đồ Hóa Vững Vàng",
      titleEn: "Foundations of Solid Discipleship",
      author: "Chấp sự Tabitha Nguyen",
      authorRoleVi: "Chủ tịch SAM • Giảng viên Môn đồ hóa",
      authorRoleEn: "SAM President • Discipleship Faculty",
      category: "discipleship",
      pages: 148,
      cover: "/covers/discipleship-101.svg",
      descVi: "Cẩm nang hướng dẫn từng bước đồng hành cùng tân tín hữu từ khi tin Chúa đến khi trở thành người phục sự trung tín của Đấng Christ.",
      descEn: "Step-by-step guidebook walking new believers from salvation to fruitful, lifelong Christian discipleship.",
      fileSize: "3.4 MB",
      format: "PDF",
    },
    {
      id: "b2",
      titleVi: "Giải Kinh Học Thực Hành Cho Tôi Tớ Chúa",
      titleEn: "Practical Hermeneutics for Servants of God",
      author: "Mục sư Jack Lee",
      authorRoleVi: "Học giả Kinh Thánh • Dallas Fellowship",
      authorRoleEn: "Biblical Scholar • Dallas Fellowship",
      category: "theology",
      pages: 210,
      cover: "/covers/leadership-foundations.svg",
      descVi: "Phương pháp đọc hiểu Kinh Thánh theo văn cảnh lịch sử - ngữ pháp và bố cục bài dạy Trường Chúa Nhật chuẩn mực.",
      descEn: "Sound principles of biblical interpretation in grammatical-historical context with modern preaching application.",
      fileSize: "4.8 MB",
      format: "PDF",
    },
    {
      id: "b3",
      titleVi: "Kỷ Luật Tĩnh Nguyện & Lửa Thiêng Cầu Nguyện",
      titleEn: "Spiritual Habits & Persistent Devotional Life",
      author: "Ban Giảng Huấn SAM",
      authorRoleVi: "Đội ngũ Mục vụ Đào tạo SAM",
      authorRoleEn: "SAM Pastoral Equipping Team",
      category: "habits",
      pages: 120,
      cover: "/covers/bible-habit.svg",
      descVi: "Phương pháp SOAP đọc Kinh Thánh hằng ngày, kỹ thuật ngắt quãng ghi nhớ Lời Chúa và phá tan khô hạn thuộc linh.",
      descEn: "SOAP Bible study method, spaced-repetition Scripture memory, and breaking spiritual dryness.",
      fileSize: "2.9 MB",
      format: "PDF",
    },
    {
      id: "b4",
      titleVi: "Lãnh Đạo Nhóm Nhỏ Với Trái Tim Người Đầy Tớ",
      titleEn: "Small Group Leadership with a Servant Heart",
      author: "Chấp sự Tabitha Nguyen & Zoya Hank",
      authorRoleVi: "Cố vấn Trường Chúa Nhật & Chăm sóc",
      authorRoleEn: "Sunday School & Pastoral Care",
      category: "leadership",
      pages: 180,
      cover: "/covers/leadership-foundations.svg",
      descVi: "Phẩm chất và kỹ năng cần có của người hướng dẫn nhóm tế bào, chấp sự và ban điều hành mục vụ Hội Thánh.",
      descEn: "Essential character traits and practical skills for small group leaders, deacons, and ministry directors.",
      fileSize: "4.1 MB",
      format: "PDF",
    },
  ];

  const videos = [
    {
      id: "v1",
      titleVi: "Bí Quyết Giữ Lửa Tĩnh Nguyện & Tương Giao Với Chúa",
      titleEn: "Keys to Maintaining a Persistent Devotional Fire",
      speaker: "Chấp sự Tabitha Nguyen",
      speakerRoleVi: "Chủ tịch SAM",
      speakerRoleEn: "SAM President",
      category: "habits",
      duration: "42:15",
      thumbnail: "/covers/bible-habit.svg",
      descVi: "Bài giảng bồi linh thực tế giúp tín hữu thiết lập thì giờ tĩnh nguyện buổi sáng và nuôi dưỡng đời sống cầu nguyện bền bỉ.",
      descEn: "Practical sermon on breaking spiritual dryness and establishing an intimate daily communion with God.",
    },
    {
      id: "v2",
      titleVi: "Giải Kinh Ma-thi-ơ: Bài Giảng Trên Núi & Tiêu Chuẩn Nước Trời",
      titleEn: "Exposition of Matthew: Sermon on the Mount",
      speaker: "Mục sư Jack Lee",
      speakerRoleVi: "Dallas Theological Fellowship",
      speakerRoleEn: "Dallas Theological Fellowship",
      category: "theology",
      duration: "58:30",
      thumbnail: "/covers/discipleship-101.svg",
      descVi: "Khám phá các phước lành và tiêu chuẩn công chính của vương quốc Đấng Christ được áp dụng trong đời sống đương đại.",
      descEn: "Exploring the Beatitudes and the kingdom righteousness of Christ lived out in our modern context.",
    },
    {
      id: "v3",
      titleVi: "Kỹ Năng Thăm Viếng & Nâng Đỡ Tín Hữu Ngã Lòng",
      titleEn: "Pastoral Visitation & Restoring Weary Souls",
      speaker: "Ban Giảng Huấn SAM",
      speakerRoleVi: "Đội ngũ Chăm sóc Mục vụ",
      speakerRoleEn: "Pastoral Care Team",
      category: "leadership",
      duration: "45:00",
      thumbnail: "/covers/leadership-foundations.svg",
      descVi: "Nguyên tắc lắng nghe mục vụ, giải quyết xung đột trong yêu thương và khích lệ các gia đình tín hữu vắng mặt dài ngày.",
      descEn: "Principles for pastoral listening, conflict resolution in love, and comforting absentee families.",
    },
  ];

  const filteredBooks = books.filter((item) => {
    const matchCat = selectedCategory === "all" || item.category === selectedCategory;
    const matchSearch =
      searchTerm === "" ||
      item.titleVi.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.titleEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.author.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCat && matchSearch;
  });

  const filteredVideos = videos.filter((item) => {
    const matchCat = selectedCategory === "all" || item.category === selectedCategory;
    const matchSearch =
      searchTerm === "" ||
      item.titleVi.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.titleEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.speaker.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="min-h-screen flex flex-col relative text-slate-800 bg-transparent">
      <FixedWorldMapBackground />
      <PublicHeader />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-14 space-y-10 sm:space-y-12">
        {/* Breadcrumb Navigation & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F2B277]/30 animate-fade-in text-[#6A2E00]">
          <Breadcrumb
            items={[
              { label: bilingual("Thư Viện & Kho Bài Giảng", "Library & Sermon Vault") },
            ]}
          />
          <span className="text-xs font-serif text-[#6A2E00] font-semibold hidden sm:inline px-3.5 py-1 rounded-full bg-white/80 backdrop-blur-md border border-[#F2B277]/40 shadow-2xs">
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
                onClick={() => setActiveTab("books")}
                className={`pb-3 pt-1 text-sm sm:text-base font-serif flex items-center gap-2 transition-colors duration-200 relative cursor-pointer ${
                  activeTab === "books"
                    ? "text-[#D96C00] font-bold"
                    : "text-[#6A2E00] hover:text-[#D96C00] font-semibold"
                }`}
              >
                <FileText className="w-4 h-4 text-[#D96C00] shrink-0" />
                <span>{bilingual("Sách Bồi Linh", "Study Books")}</span>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-md font-mono font-bold transition-colors duration-200 ${
                    activeTab === "books"
                      ? "bg-[#D96C00]/15 text-[#D96C00] border border-[#D96C00]/30"
                      : "bg-[#FFF1E6] text-[#6A2E00] border border-[#F2B277]/50"
                  }`}
                >
                  {books.length}
                </span>
              </button>

              <button
                ref={videosTabRef}
                type="button"
                onClick={() => setActiveTab("videos")}
                className={`pb-3 pt-1 text-sm sm:text-base font-serif flex items-center gap-2 transition-colors duration-200 relative cursor-pointer ${
                  activeTab === "videos"
                    ? "text-[#D96C00] font-bold"
                    : "text-[#6A2E00] hover:text-[#D96C00] font-semibold"
                }`}
              >
                <Video className="w-4 h-4 text-[#D96C00] shrink-0" />
                <span>{bilingual("Video Bài Giảng", "Video Sermons")}</span>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-md font-mono font-bold transition-colors duration-200 ${
                    activeTab === "videos"
                      ? "bg-[#D96C00]/15 text-[#D96C00] border border-[#D96C00]/30"
                      : "bg-[#FFF1E6] text-[#6A2E00] border border-[#F2B277]/50"
                  }`}
                >
                  {videos.length}
                </span>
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
                type="text"
                placeholder={bilingual("Tìm kiếm tài liệu, diễn giả...", "Search books, topics, speakers...")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-[#FFFBF7] border border-[#F2B277]/50 rounded-xl text-[#2B1200] placeholder:text-[#6A2E00]/60 focus:outline-none focus:border-[#D96C00] focus:ring-1 focus:ring-[#D96C00]/30 transition-all min-h-[38px]"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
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
                  onClick={() => setSelectedCategory(cat.id)}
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

        {/* ============================================================== */}
        {/* 4. TAB 1: SÁCH & TÀI LIỆU (Cathedral Arch Book Gallery) */}
        {/* ============================================================== */}
        {activeTab === "books" && (
          <section className="space-y-6 animate-fade-up">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
              {filteredBooks.map((book, idx) => (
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
                    <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/90 text-[#9C3F00] border border-[#F2B277]/50 font-mono shadow-xs">
                      {book.format}
                    </div>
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
                          {book.category}
                        </span>
                        <span className="text-xs text-[#6A2E00] font-sans font-medium">
                          {book.pages} {bilingual("trang", "pages")} • {book.fileSize}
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
                      <button
                        type="button"
                        onClick={() =>
                          alert(
                            bilingual(
                              `Đang chuẩn bị tải về bản PDF '${book.titleVi}'...`,
                              `Preparing PDF download for '${book.titleEn}'...`
                            )
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D96C00] hover:bg-[#BA5500] text-white text-xs font-semibold whitespace-nowrap transition-all shadow-sm cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>{bilingual("Tải PDF Miễn Phí", "Download PDF")}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setReadingBook({
                            title: isEn ? book.titleEn : book.titleVi,
                            author: book.author,
                            pages: book.pages,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF1E6] hover:bg-[#FCE2CE] text-[#6A2E00] text-xs font-semibold border border-[#F2B277]/50 whitespace-nowrap transition-colors cursor-pointer"
                      >
                        <BookOpen className="w-3 h-3 text-[#D96C00]" />
                        <span>{bilingual("Đọc Thử Mẫu", "Preview Book")}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {filteredBooks.length === 0 && (
              <div className="w-full min-h-[260px] flex flex-col items-center justify-center p-8 sm:p-12 text-center rounded-2xl sm:rounded-3xl bg-white/95 backdrop-blur-xl border border-[#F2B277]/40 text-[#2B1200] shadow-xl space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#FFF1E6] border border-[#F2B277]/50 flex items-center justify-center text-[#D96C00]">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h4 className="font-serif text-base sm:text-lg font-bold text-[#6A2E00]">
                  {bilingual("Không tìm thấy tài liệu phù hợp", "No study books found matching your criteria")}
                </h4>
                <p className="text-xs text-slate-700 max-w-md font-sans">
                  {bilingual(
                    "Thử tìm kiếm với từ khóa khác hoặc xóa bộ lọc chủ đề để xem tất cả tài liệu.",
                    "Try adjusting your search terms or reset the topic filter to browse the full library."
                  )}
                </p>
                {(searchTerm !== "" || selectedCategory !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm("");
                      setSelectedCategory("all");
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 mt-2 rounded-xl bg-[#D96C00] hover:bg-[#BA5500] text-xs font-bold text-white shadow-xs transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{bilingual("Xóa Bộ Lọc & Tìm Kiếm", "Reset All Filters")}</span>
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {/* ============================================================== */}
        {/* 5. TAB 2: VIDEO BÀI GIẢNG (Cathedral Arched Media Showcase) */}
        {/* ============================================================== */}
        {activeTab === "videos" && (
          <section className="space-y-6 animate-fade-up">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
              {filteredVideos.map((video, idx) => (
                <div
                  key={video.id}
                  className="rounded-t-[44px] rounded-b-3xl bg-white/95 backdrop-blur-xl border border-[#F2B277]/40 hover:border-[#D96C00]/60 shadow-xl hover:-translate-y-1.5 transition-all duration-300 overflow-hidden flex flex-col justify-between group cursor-pointer text-[#2B1200]"
                  style={{ animationDelay: `${(idx + 1) * 75}ms` }}
                  onClick={() =>
                    setPlayingVideo({
                      title: isEn ? video.titleEn : video.titleVi,
                      speaker: video.speaker,
                      duration: video.duration,
                    })
                  }
                >
                  {/* Cathedral Arched Video Frame */}
                  <div className="relative aspect-video bg-[#FFF1E6] overflow-hidden rounded-t-[44px]">
                    <Image
                      src={video.thumbnail}
                      alt={video.titleVi}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500 opacity-90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent flex items-center justify-center">
                      <div className="w-16 h-16 rounded-full bg-gradient-to-r from-primary-600 to-amber-600 text-white border-2 border-white flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                        <Play className="w-6 h-6 ml-1 fill-white" />
                      </div>
                    </div>
                    <span className="absolute bottom-3 right-4 px-3 py-1 rounded-full bg-black/75 text-xs text-white font-mono flex items-center gap-1.5 border border-white/20">
                      <Clock className="w-3.5 h-3.5 text-[#F2B277]" />
                      <span>{video.duration}</span>
                    </span>
                  </div>

                  <div className="p-6 sm:p-7 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#9C3F00] uppercase tracking-wider bg-[#FFF1E6] px-3 py-0.5 rounded-full border border-[#F2B277]/50">
                        {video.category}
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
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D96C00] group-hover:underline">
                      <span>{bilingual("Xem Bài Giảng Trực Tuyến", "Watch Full Sermon")}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {filteredVideos.length === 0 && (
              <div className="w-full min-h-[260px] flex flex-col items-center justify-center p-8 sm:p-12 text-center rounded-2xl sm:rounded-3xl bg-white/95 backdrop-blur-xl border border-[#F2B277]/40 text-[#2B1200] shadow-xl space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#FFF1E6] border border-[#F2B277]/50 flex items-center justify-center text-[#D96C00]">
                  <Video className="w-6 h-6" />
                </div>
                <h4 className="font-serif text-base sm:text-lg font-bold text-[#6A2E00]">
                  {bilingual("Không tìm thấy video bài giảng phù hợp", "No video sermons found matching your criteria")}
                </h4>
                <p className="text-xs text-slate-700 max-w-md font-sans">
                  {bilingual(
                    "Thử tìm kiếm với từ khóa khác hoặc xóa bộ lọc chủ đề để xem tất cả bài giảng.",
                    "Try adjusting your search terms or reset the topic filter to browse all sermon vault media."
                  )}
                </p>
                {(searchTerm !== "" || selectedCategory !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm("");
                      setSelectedCategory("all");
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 mt-2 rounded-xl bg-[#D96C00] hover:bg-[#BA5500] text-xs font-bold text-white shadow-xs transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{bilingual("Xóa Bộ Lọc & Tìm Kiếm", "Reset All Filters")}</span>
                  </button>
                )}
              </div>
            )}
          </section>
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

              {/* Video Streaming Mock Player */}
              <div className="relative aspect-video bg-[#2B1200] rounded-2xl overflow-hidden flex flex-col items-center justify-center p-6 text-center border border-[#F2B277]/30 text-white">
                <div className="w-16 h-16 rounded-full bg-[#D96C00]/30 border-2 border-[#D96C00] flex items-center justify-center text-[#D96C00] mb-3 animate-pulse">
                  <Play className="w-8 h-8 ml-1 fill-[#D96C00]" />
                </div>
                <p className="font-serif text-lg text-[#FFF1E6] font-bold">
                  {playingVideo.speaker}
                </p>
                <p className="text-xs text-[#F2B277] font-sans mt-1">
                  {bilingual("Độ dài:", "Duration:")} {playingVideo.duration} • Full HD 1080p
                </p>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-slate-500 font-serif">
                  Spiritual Advance Ministry • Sermon Vault
                </span>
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

        {/* ============================================================== */}
        {/* MODAL: Đọc Sách Trực Tuyến (Book Sample Reader) */}
        {/* ============================================================== */}
        {readingBook && (
          <div className="fixed inset-0 z-50 bg-[#2B1200]/60 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white/95 backdrop-blur-2xl rounded-3xl border border-[#F2B277]/50 w-full max-w-2xl overflow-hidden shadow-2xl p-6 sm:p-8 space-y-6 text-left animate-scale-in text-[#2B1200]">
              <div className="flex items-center justify-between pb-3 border-b border-[#F2B277]/30">
                <div>
                  <span className="text-xs font-bold text-[#9C3F00] uppercase font-serif tracking-widest block">
                    {bilingual("Trình Đọc Bản Thảo Trực Tuyến", "Online Reader Preview")}
                  </span>
                  <h3 className="font-scripture font-bold text-xl text-[#6A2E00]">
                    {readingBook.title}
                  </h3>
                  <p className="text-xs text-slate-500 font-serif mt-0.5">
                    {bilingual("Tác giả:", "Author:")} {readingBook.author} • {readingBook.pages} {bilingual("trang", "pages")}
                  </p>
                </div>
                <button
                  onClick={() => setReadingBook(null)}
                  className="p-2 rounded-full bg-[#FFF5ED] border border-[#F2B277]/40 hover:bg-[#FCE2CE] text-[#6A2E00] cursor-pointer transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Book Excerpt Page */}
              <div className="bg-[#FFF5ED] p-6 sm:p-8 rounded-2xl border border-[#F2B277]/40 shadow-xs space-y-4 font-serif text-[#2B1200] leading-relaxed text-sm sm:text-base [text-wrap:pretty]">
                <p className="italic text-[#6A2E00] font-bold border-l-4 border-[#D96C00] pl-3">
                  {bilingual(
                    "Trích đoạn Lời Mở Đầu: 'Môn đồ hóa không chỉ là một chương trình 10 tuần, mà là hành trình suốt một đời đồng đi với Cứu Chúa.'",
                    "Excerpt from Preface: 'Discipleship is not a ten-week program; it is a lifelong walk in communion with our Savior.'"
                  )}
                </p>
                <p className="text-slate-700">
                  {bilingual(
                    "Khi Chúa Jesus kêu gọi các sứ đồ bên bờ hồ Ga-li-lê, Ngài không trao cho họ một bản hợp đồng, mà là một lời mời gọi bước đi trong mối tương giao sống động: 'Hãy theo Ta, và Ta sẽ khiến các ngươi trở nên tay đánh lưới người.'",
                    "When Jesus summoned His disciples by the Sea of Galilee, He offered not an employment contract, but an invitation into living relationship: 'Follow me, and I will make you fishers of men.'"
                  )}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-slate-500 font-serif">
                  {bilingual("Bản quyền © Spiritual Advance Ministry (SAM)", "Copyright © Spiritual Advance Ministry")}
                </span>
                <button
                  onClick={() => setReadingBook(null)}
                  className="px-5 py-2 rounded-full bg-[#D96C00] hover:bg-[#9C3F00] text-xs font-bold text-white cursor-pointer transition-all shadow-sm"
                >
                  {bilingual("Đóng Cửa Sổ", "Close Preview")}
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
