"use client";

import React, { useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { FixedWorldMapBackground } from "@/components/fixed-world-map-background";
import { useLanguage } from "@/lib/i18n/language-context";
import { TactileButton } from "@/components/ui/tactile-button";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import {
  ArrowRight,
  Sparkles,
  MapPin,
  Flame,
  Heart,
  Quote,
} from "lucide-react";

export default function HomePage() {
  const { isEn, bilingual } = useLanguage();
  const heroVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const vid = heroVideoRef.current;
    if (!vid) return;

    // Fix triệt để lỗi mobile (đặc biệt iOS Safari & Android Chrome):
    // Phải thiết lập trực tiếp các thuộc tính DOM để vượt qua cơ chế chặn autoplay của mobile
    vid.muted = true;
    vid.defaultMuted = true;
    vid.playsInline = true;
    vid.controls = false;
    vid.setAttribute("playsinline", "true");
    vid.setAttribute("webkit-playsinline", "true");
    vid.setAttribute("x5-playsinline", "true");
    vid.setAttribute("x5-video-player-type", "h5");
    vid.setAttribute("x5-video-player-fullscreen", "false");

    const playPromise = vid.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Nếu mobile ở chế độ tiết kiệm pin (Low Power Mode) chặn autoplay,
        // video sẽ giữ nguyên ảnh poster tĩnh, tuyệt đối không hiện nút play hay bật popup controls
      });
    }
  }, []);

  const partnerLogos = [
    { name: "Dallas Theological Alliance", src: "/partners/partner-1.svg" },
    { name: "Vietnamese Christian Fellowship", src: "/partners/partner-2.svg" },
    { name: "Grace Heritage Mission", src: "/partners/partner-3.svg" },
    { name: "Faith Equipping Network", src: "/partners/partner-4.svg" },
    { name: "Global Servant Outreach", src: "/partners/partner-5.svg" },
  ];

  const featuredCourses = [
    {
      titleVi: "Nguyên Tắc Môn Đồ Hóa Vững Vàng",
      titleEn: "Foundations of Solid Discipleship",
      authorVi: "Chấp sự Tabitha Nguyen",
      authorEn: "Minister Tabitha Nguyen",
      tagVi: "Giáo Trình Căn Bản",
      tagEn: "Core Syllabus",
      descVi: "Khóa học 8 tuần giúp người học thấu hiểu hành trình theo Chúa và trang bị kỹ năng chăm sóc tân tín hữu.",
      descEn: "An 8-week comprehensive course guiding believers through foundational walk with Christ and pastoral mentoring.",
      cover: "/covers/discipleship-101.svg",
      lessons: "8 Bài Học • 16 Giờ",
    },
    {
      titleVi: "Giải Kinh Học Thực Hành Cho Tôi Tớ Chúa",
      titleEn: "Practical Hermeneutics for Servants",
      authorVi: "Mục sư Jack Lee",
      authorEn: "Pastor Jack Lee",
      tagVi: "Giải Nghĩa Lời Chúa",
      tagEn: "Biblical Exegesis",
      descVi: "Phương pháp đọc hiểu Kinh Thánh theo văn cảnh lịch sử - ngữ pháp và bố cục bài giảng Trường Chúa Nhật.",
      descEn: "Sound principles for understanding scripture within grammatical-historical contexts and sermon structuring.",
      cover: "/covers/leadership-foundations.svg",
      lessons: "12 Bài Học • 24 Giờ",
    },
    {
      titleVi: "Thói Quen Thuộc Linh & Lửa Tĩnh Nguyện",
      titleEn: "Spiritual Disciplines & Devotional Life",
      authorVi: "Ban Giảng Huấn SAM",
      authorEn: "SAM Pastoral Faculty",
      tagVi: "Bồi Linh Thực Tiễn",
      tagEn: "Devotional Growth",
      descVi: "Xây dựng kỷ luật tĩnh nguyện hằng ngày, duy trì đời sống cầu thay và thói quen đọc Kinh Thánh trọn năm.",
      descEn: "Cultivating daily prayer habits, personal devotions, and enduring scripture memory throughout the year.",
      cover: "/covers/bible-habit.svg",
      lessons: "6 Bài Học • 10 Giờ",
    },
  ];

  const testimonies = [
    {
      name: "Mục sư Nguyễn Văn An",
      roleVi: "Quản nhiệm Hội Thánh Dallas, TX",
      roleEn: "Senior Pastor, Dallas Vietnamese Church",
      avatar: "/people/testimonial-jack.jpg",
      fruitVi: "Phục Hưng Ban Điều Hành & Nhóm Nhỏ",
      fruitEn: "Leadership Renewal & Life Groups",
      quoteVi:
        "Tài liệu và giáo trình bồi linh của SAM đã đem lại sinh khí mới cho ban điều hành và các nhóm nhỏ của chúng tôi. Các bài học có chiều sâu giải kinh và ứng dụng thực tiễn cao.",
      quoteEn:
        "SAM materials brought fresh spiritual vigor to our church leadership and life groups with sound biblical depth.",
    },
    {
      name: "Cô Trần Thị Mai",
      roleVi: "Trưởng Ban Trường Chúa Nhật, Garden Grove",
      roleEn: "Sunday School Director, Garden Grove",
      avatar: "/people/testimonial-zasha.jpg",
      fruitVi: "Nền Tảng Dạy Đạo Cho Thế Hệ Trẻ",
      fruitEn: "Fruitful Sunday School Curriculum",
      quoteVi:
        "Thư viện bài giảng và kho sách của SAM là nguồn tư liệu quý báu giúp tôi soạn bài dạy mỗi Chúa Nhật. Các con cái Chúa tiếp thu Lời Chúa rất hào hứng và kết quả.",
      quoteEn:
        "The SAM resource vault is an invaluable blessing for our teachers to prepare inspiring Sunday school lessons.",
    },
    {
      name: "Anh Lê Hoàng Nam",
      roleVi: "Trưởng Ban Thanh Niên, Austin, TX",
      roleEn: "Youth & College Ministry Leader, Austin",
      avatar: "/people/testimonial-frank.jpg",
      fruitVi: "Môn Đồ Hóa Tận Hiến & Khiêm Nhường",
      fruitEn: "Servant Mentorship & Humility",
      quoteVi:
        "Khóa học Môn Đồ Hóa 101 giúp tôi thấu hiểu sứ mạng phục sự khiêm nhường. Tôi học được cách đồng hành và cầu thay cho từng anh em trong nhóm.",
      quoteEn:
        "Discipleship 101 taught our young leaders humble servant leadership and how to mentor brothers and sisters.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col relative text-slate-800 bg-transparent">
      <FixedWorldMapBackground />

      <PublicHeader />

      {/* ========================================================================= */}
      {/* 1. HERO BANNER: VIDEO CHUYỂN ĐỘNG & BỐ CỤC KHUNG VÒM THÁNH ĐƯỜNG          */}
      {/* ========================================================================= */}
      <section className="relative overflow-hidden w-full bg-[#200B00] py-12 sm:py-20 text-white shadow-xl">
        {/* Lớp Video Background: Che chắn tuyệt đối không cho phép click/touch hay hiện controls trên mobile */}
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0" aria-hidden="true">
          <video
            ref={heroVideoRef}
            autoPlay
            loop
            muted
            playsInline
            controls={false}
            preload="auto"
            disablePictureInPicture
            disableRemotePlayback
            poster="/hero-potter-bg.jpg"
            tabIndex={-1}
            aria-hidden="true"
            className="bg-video absolute inset-0 w-full h-full object-cover opacity-85 pointer-events-none select-none scale-102 transition-opacity duration-700"
          >
            <source src="/hero-potter-video.mp4" type="video/mp4" />
          </video>
        </div>

        <div className="absolute inset-0 bg-gradient-to-r from-[#200B00]/80 via-[#200B00]/40 to-[#120500]/60 pointer-events-none z-[1]" />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#200B00]/90 via-[#200B00]/30 to-transparent pointer-events-none z-[1]" />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center">
            {/* Cột trái: Tuyên ngôn sứ mạng */}
            <div className="lg:col-span-7 space-y-6 text-left">
              <ScrollReveal variant="reveal-text" delay={50}>
                <p className="text-xs font-bold uppercase tracking-widest text-[#F2B277] font-serif flex items-center gap-2 drop-shadow-sm">
                  <Sparkles className="w-3.5 h-3.5 text-[#F2B277] shrink-0" />
                  <span>{bilingual("Tận Hiến Trang Bị Môn Đồ Chúa", "Equipping Servants of Christ")}</span>
                </p>
              </ScrollReveal>

              <div className="space-y-3">
                <ScrollReveal variant="slide-up" delay={120}>
                  <h1 className="font-scripture text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.1] [text-wrap:balance] drop-shadow-md">
                    {bilingual(
                      "Vun Trồng Tôi Tớ Chúa & Nâng Tầm Môn Đồ Hóa",
                      "Cultivating Servants & Elevating Discipleship"
                    )}
                  </h1>
                </ScrollReveal>
                <ScrollReveal variant="slide-up" delay={200}>
                  <p className="font-serif text-lg sm:text-xl font-bold text-[#F2B277] tracking-wide drop-shadow-sm">
                    Spiritual Advance Ministry (SAM)
                  </p>
                </ScrollReveal>
              </div>

              {/* Tuyên ngôn sứ mạng với viền kẻ thanh */}
              <ScrollReveal variant="slide-right" delay={280}>
                <div className="border-l-4 border-[#D96C00] bg-black/45 backdrop-blur-md p-4 sm:p-5 rounded-r-2xl border-y border-r border-white/15 shadow-sm space-y-2 text-white">
                  <p className="text-sm sm:text-base text-slate-100 leading-relaxed font-serif italic [text-wrap:pretty]">
                    {bilingual(
                      '"Chúng tôi hiện diện để vun trồng, nâng tầm và trang bị cho các tôi tớ Chúa nhằm đem mọi người đến gần Đức Chúa Trời và trở nên những người phục sự trung tín của Ngài."',
                      '"We exist to cultivate, elevate, and equip the servants of God to bring people closer to God and to be His faithful servants."'
                    )}
                  </p>
                  <span className="text-xs text-[#F2B277] font-sans block font-semibold">
                    {bilingual("Dallas, Texas • Phục sự cộng đồng Cơ Đốc", "Dallas, Texas • Serving Christian Ministries")}
                  </span>
                </div>
              </ScrollReveal>
            </div>

            {/* Cột phải: Khung Vòm Thánh Đường (Cathedral Arch) - Ẩn trên mobile theo yêu cầu, chỉ hiện trên màn hình lớn */}
            <div className="hidden lg:flex lg:col-span-5 justify-center lg:justify-end">
              <div className="relative w-full max-w-[280px] xs:max-w-xs sm:max-w-sm">
                <div className="rounded-t-[140px] rounded-b-3xl border-2 border-[#D96C00]/80 bg-black/40 backdrop-blur-md p-3 shadow-2xl overflow-hidden">
                  <div className="relative aspect-[3/4] w-full rounded-t-[128px] rounded-b-2xl overflow-hidden bg-slate-900">
                    <Image
                      src="/people/instructor-1.jpg"
                      alt="Chủ tịch Tabitha Nguyen - Spiritual Advance Ministry"
                      fill
                      sizes="(max-width: 768px) 100vw, 400px"
                      priority
                      className="object-cover object-top"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#200B00]/80 via-[#200B00]/20 to-transparent" />

                    <div className="absolute bottom-0 inset-x-0 p-5 pb-6 text-white space-y-1 text-left bg-gradient-to-t from-[#200B00]/95 via-[#200B00]/40 to-transparent">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#F2B277] block font-serif">
                        {bilingual("Chủ Tịch Sáng Lập", "Founding President")}
                      </span>
                      <h2 className="font-scripture text-xl sm:text-2xl font-bold leading-tight text-white">
                        Tabitha Nguyen
                      </h2>
                      <p className="text-xs text-[#FFF1E6]/90 font-serif">
                        Spiritual Advance Ministry • Dallas, Texas
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. DẢI ĐỐI TÁC MỤC VỤ (SEAMLESS RIBBON - KHÔNG ĐÓNG KHUNG HỘP)             */}
      {/* ========================================================================= */}
      <section className="relative w-full border-y border-[#F2B277]/30 py-8 sm:py-10 text-center backdrop-blur-xs">
        <ScrollReveal variant="slide-up" delay={50} className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <p className="text-xs sm:text-sm font-bold uppercase tracking-widest text-[#9C3F00] font-serif">
            {bilingual(
              "Đồng Hành Cùng Các Đối Tác Mục Vụ & Học Viện Thần Học",
              "Partnering with Christian Ministries & Seminaries"
            )}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-5 lg:gap-x-5 xl:gap-x-7 2xl:gap-x-8 gap-y-3.5 sm:gap-y-4">
            {partnerLogos.map((p, idx) => (
              <div
                key={idx}
                className="flex items-center justify-center gap-2 sm:gap-2.5 group opacity-95 hover:opacity-100 transition-all hover:scale-[1.02] duration-200 w-full sm:w-auto"
              >
                <div className="relative w-8 h-8 sm:w-9 sm:h-9 lg:w-9.5 lg:h-9.5 shrink-0 drop-shadow-xs">
                  <Image
                    src={p.src}
                    alt={p.name}
                    fill
                    className="object-contain transition-transform group-hover:scale-105 duration-200"
                  />
                </div>
                <span className="text-sm sm:text-[13.5px] lg:text-[14px] xl:text-[14.5px] 2xl:text-[15.5px] font-bold text-[#6A2E00] font-serif tracking-normal sm:tracking-wide group-hover:text-[#D96C00] transition-colors whitespace-nowrap">
                  {p.name}
                </span>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* ========================================================================= */}
      {/* 3. GÓC TĨNH NGUYỆN HÔM NAY (TUYÊN NGÔN THÁNH KHIẾT - KHÔNG HỘP CHỮ NHẬT)  */}
      {/* ========================================================================= */}
      <section className="relative w-full py-16 sm:py-24 text-center px-4 sm:px-6 md:px-8 overflow-hidden">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Họa tiết Thánh: Cánh Vàng Kim & Ngọn Lửa Tĩnh Nguyện */}
          <ScrollReveal variant="slide-down" delay={50}>
            <div className="flex items-center justify-center gap-4 text-[#D96C00]">
              <span className="h-px w-16 sm:w-24 bg-gradient-to-r from-transparent to-[#F2B277]" />
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest font-serif text-[#6A2E00]">
                <Flame className="w-5 h-5 text-[#D96C00] animate-holy-breathe" />
                <span>{bilingual("Lời Chúa Hôm Nay • Góc Tĩnh Nguyện", "Daily Scripture Sanctuary")}</span>
              </div>
              <span className="h-px w-16 sm:w-24 bg-gradient-to-l from-transparent to-[#F2B277]" />
            </div>
          </ScrollReveal>

          <ScrollReveal variant="slide-up" delay={150}>
            <blockquote className="font-serif text-2xl sm:text-4xl lg:text-5xl text-[#6A2E00] font-normal leading-relaxed italic [text-wrap:balance] max-w-3xl mx-auto">
              {bilingual(
                "“Vì Đức Chúa Trời yêu thương thế gian, đến nỗi đã ban Con Một của Ngài, hầu cho hễ ai tin Con ấy không bị hư mất mà được sự sống đời đời.”",
                "“For God so loved the world that he gave his one and only Son, that whoever believes in him shall not perish but have eternal life.”"
              )}
            </blockquote>
          </ScrollReveal>

          <ScrollReveal variant="slide-up" delay={250} className="space-y-1">
            <p className="text-xs sm:text-sm font-bold text-[#6A2E00] font-serif tracking-widest uppercase">
              {bilingual("Phúc Âm Giăng 3:16 • Bản Truyền Thống Hiệu Đính", "The Gospel of John 3:16 • ESV")}
            </p>
            <p className="text-xs text-[#6A2E00] font-sans font-medium max-w-lg mx-auto [text-wrap:pretty]">
              {bilingual(
                "Lời hứa đời đời về ân điển cứu chuộc và tình yêu vô điều kiện của Đấng Tạo Hóa dành cho mỗi người chúng ta.",
                "The eternal promise of redeeming grace and unconditional love for every seeking heart."
              )}
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. BA TRỤ CỘT NỀN TẢNG (TẤM PHÙ ĐIÊU KÍNH TỐI MÀU CHUYÊN BIỆT)            */}
      {/* Bố cục bất đối xứng, số La Mã I, II, III cổ điển, tương phản sang trọng    */}
      {/* ========================================================================= */}
      <section className="relative w-full py-10 px-4 sm:px-6 md:px-8">
        <div className="max-w-6xl mx-auto bg-white/95 backdrop-blur-xl rounded-3xl sm:rounded-[48px] p-5 sm:p-10 lg:p-14 border border-[#F2B277]/40 text-[#2B1200] shadow-xl">
          <ScrollReveal variant="slide-up" delay={50} className="border-b border-[#F2B277]/25 pb-6 text-left">
            <p className="text-xs font-bold text-[#D96C00] font-serif uppercase tracking-widest">
              {bilingual("Khải Tượng Mục Vụ & Đào Tạo Môn Đồ", "Vision, Mandate & Discipleship")}
            </p>
            <h2 className="font-scripture text-3xl sm:text-4xl lg:text-5xl font-bold text-[#6A2E00] mt-1 [text-wrap:balance]">
              {bilingual(
                "Ba Trụ Cột Nền Tảng Của Spiritual Advance Ministry",
                "The Three Pillars of Spiritual Advance Ministry"
              )}
            </h2>
          </ScrollReveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start pt-8">
            {/* Cột trái (7 cols): Bài luận & Dấu ấn giảng viên */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-6 text-left pr-0 lg:pr-6">
              <ScrollReveal variant="slide-right" delay={120} className="space-y-4">
                <span className="text-xs font-bold text-[#9C3F00] font-serif tracking-widest uppercase block">
                  {bilingual("Tuyên Ngôn Mục Vụ", "Ministry Statement")}
                </span>
                <blockquote className="font-serif text-2xl sm:text-3xl font-normal text-[#6A2E00] leading-snug italic border-l-3 border-[#D96C00] pl-5 [text-wrap:balance]">
                  {bilingual(
                    '"Một Hội Thánh vững mạnh bắt đầu từ những môn đồ có rễ đức tin đâm sâu trong Lời Đức Chúa Trời."',
                    '"A thriving church is built upon disciples deeply rooted in the infallible Word of God."'
                  )}
                </blockquote>
                <p className="text-sm text-slate-700 leading-relaxed font-sans [text-wrap:pretty]">
                  {bilingual(
                    "Spiritual Advance Ministry thành lập tại Dallas, Texas nhằm đáp ứng nhu cầu cấp thiết về tài liệu bồi dưỡng lãnh đạo và môn đồ hóa bài bản cho cộng đồng người Việt hải ngoại và trong nước. Chúng tôi cung cấp các chương trình giải kinh trung thực, tài liệu bồi linh sâu sắc và cố vấn thực hành mục vụ cho từng hội thánh địa phương.",
                    "Founded in Dallas, Texas, Spiritual Advance Ministry addresses the urgent need for structured discipleship curriculum and leadership training for Vietnamese congregations globally, delivering rigorous biblical interpretation and hands-on pastoral guidance."
                  )}
                </p>
              </ScrollReveal>

              {/* Chân trang bài luận: Dấu ấn hình tròn (Circular Seal) */}
              <ScrollReveal variant="slide-up" delay={220} className="pt-6 border-t border-[#F2B277]/25 flex items-center gap-3">
                <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-[#D96C00] shadow-md">
                  <Image src="/people/instructor-3.jpg" alt="SAM Faculty" fill className="object-cover" />
                </div>
                <div>
                  <span className="font-serif font-bold text-[#6A2E00] text-sm block">Ban Giảng Huấn SAM</span>
                  <span className="text-xs text-[#6A2E00] font-medium">Dallas Theological Fellowship</span>
                </div>
              </ScrollReveal>
            </div>

            {/* Cột phải (5 cols): 3 Trụ Cột số La Mã I, II, III phân cách đường kẻ mảnh */}
            <div className="lg:col-span-5 divide-y divide-[#F2B277]/25 border-t lg:border-t-0 lg:border-l border-[#F2B277]/25 lg:pl-10 text-left">
              <ScrollReveal variant="slide-left" delay={150} className="pb-6 space-y-2">
                <div className="flex items-baseline gap-3">
                  <span className="font-scripture text-4xl font-black text-[#D96C00]">I.</span>
                  <h3 className="font-scripture font-bold text-[#6A2E00] text-lg">
                    {bilingual("Tầm Nhìn Nước Trời", "Kingdom Vision")}
                  </h3>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed pl-8 [text-wrap:pretty]">
                  {bilingual(
                    "Thắp sáng ngọn lửa phục hưng tâm linh và xây dựng trung tâm huấn luyện đáng tin cậy cho các Hội Thánh địa phương.",
                    "Igniting persistent spiritual revival and establishing a trusted discipleship hub for local congregations."
                  )}
                </p>
              </ScrollReveal>

              <ScrollReveal variant="slide-left" delay={280} className="py-6 space-y-2">
                <div className="flex items-baseline gap-3">
                  <span className="font-scripture text-4xl font-black text-[#D96C00]">II.</span>
                  <h3 className="font-scripture font-bold text-[#6A2E00] text-lg">
                    {bilingual("Sứ Mạng Chuẩn Mực", "Sound Exegesis")}
                  </h3>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed pl-8 [text-wrap:pretty]">
                  {bilingual(
                    "Giáo trình bồi linh chuẩn xác theo văn cảnh lịch sử - ngữ pháp, không thỏa hiệp trước các trào lưu thế tục.",
                    "Sound biblical curriculum preserving theological integrity without secular compromise."
                  )}
                </p>
              </ScrollReveal>

              <ScrollReveal variant="slide-left" delay={400} className="pt-6 space-y-2">
                <div className="flex items-baseline gap-3">
                  <span className="font-scripture text-4xl font-black text-[#D96C00]">III.</span>
                  <h3 className="font-scripture font-bold text-[#6A2E00] text-lg">
                    {bilingual("Phục Sự Khiêm Nhường", "Servant Leadership")}
                  </h3>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed pl-8 [text-wrap:pretty]">
                  {bilingual(
                    "Tận tâm đồng hành cùng các mục sư, chấp sự và phụ huynh trong công tác nuôi dưỡng thế hệ kế thừa.",
                    "Dedicated mentorship supporting pastors, deacons, and families in raising faithful spiritual successors."
                  )}
                </p>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. CÁC KHÓA HỌC & GIÁO TRÌNH (KHUNG VÒM BÌA SÁCH THÁNH ĐƯỜNG)            */}
      {/* KHÔNG DÙNG HỘP BỌC BÊN NGOÀI - Các thẻ đứng độc lập với vòm cong mềm mại */}
      {/* ========================================================================= */}
      <section className="relative w-full py-16 px-4 sm:px-6 md:px-8">
        <div className="max-w-6xl mx-auto space-y-10">
          <ScrollReveal variant="slide-up" delay={50} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#F2B277]/40 pb-4">
            <div>
              <p className="text-xs font-bold text-[#9C3F00] font-serif uppercase tracking-widest">
                {bilingual("Tài Liệu Bồi Linh Đầy Đủ Bìa & Đề Cương", "Standardized Curricula & Study Guides")}
              </p>
              <h2 className="font-scripture text-3xl sm:text-4xl lg:text-5xl font-bold text-[#6A2E00] [text-wrap:balance] mt-1">
                {bilingual("Các Khóa Học & Giáo Trình Nổi Bật", "Featured Discipleship Courses")}
              </h2>
            </div>

            <Link href="/courses" className="shrink-0">
              <button className="px-5 py-2.5 rounded-full bg-white/90 hover:bg-[#FFF5ED] border border-[#F2B277]/50 text-[#6A2E00] text-xs font-serif font-semibold tracking-wide transition-all inline-flex items-center gap-2 cursor-pointer shadow-sm">
                <span>{bilingual("Xem Tất Cả Khóa Học", "Browse All Courses")}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#D96C00]" />
              </button>
            </Link>
          </ScrollReveal>

          {/* 3 Thẻ Sách Khung Vòm (Cathedral Arch Book Cards) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {featuredCourses.map((c, idx) => (
              <ScrollReveal
                key={idx}
                variant="slide-up"
                delay={idx * 150}
                className="h-full"
              >
                <div
                  className="group flex flex-col justify-between h-full overflow-hidden rounded-t-[36px] sm:rounded-t-[48px] rounded-b-2xl sm:rounded-b-3xl bg-white/95 backdrop-blur-xl border border-[#F2B277]/40 hover:border-[#D96C00]/60 shadow-xl hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 text-[#2B1200]"
                >
                  <div>
                    {/* Bìa Khung Vòm Thánh Đường bo cong tròn đỉnh */}
                    <div className="relative aspect-[16/10] w-full rounded-t-[32px] sm:rounded-t-[44px] overflow-hidden bg-[#FFF5ED] border-b border-[#F2B277]/30">
                      <Image
                        src={c.cover}
                        alt={c.titleVi}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute top-4 right-4 bg-[#6A2E00]/90 backdrop-blur-xs px-3 py-1 rounded-full text-[11px] font-bold text-[#FFF1E6] border border-[#F2B277]/40 shadow-xs">
                        {isEn ? c.tagEn : c.tagVi}
                      </div>
                    </div>

                    <div className="p-5 sm:p-7 space-y-3 text-left">
                      <div className="flex items-center justify-between text-xs text-slate-600 font-sans">
                        <span>{c.lessons}</span>
                        <span className="text-[#6A2E00] font-bold">{isEn ? c.authorEn : c.authorVi}</span>
                      </div>

                      <h3 className="font-scripture text-lg sm:text-xl font-bold text-[#6A2E00] group-hover:text-[#D96C00] transition-colors [text-wrap:balance]">
                        {isEn ? c.titleEn : c.titleVi}
                      </h3>

                      <p className="text-xs text-slate-700 leading-relaxed font-sans line-clamp-3 [text-wrap:pretty]">
                        {isEn ? c.descEn : c.descVi}
                      </p>
                    </div>
                  </div>

                  <div className="p-5 sm:p-7 pt-0">
                    <Link
                      href="/courses"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D96C00] hover:text-[#9C3F00] hover:underline min-h-[40px]"
                    >
                      <span>{bilingual("Vào Lớp Học Ngay", "Enroll in Course")}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 6. DÂNG HIẾN MỤC VỤ (TẤM PHÙ ĐIÊU KÍNH MỜ THÁNH KHIẾT VỚI CON DẤU TRÒN IRS) */}
      {/* ========================================================================= */}
      <section className="relative w-full py-10 px-4 sm:px-6 md:px-8">
        <div className="max-w-6xl mx-auto bg-white/95 backdrop-blur-xl rounded-3xl sm:rounded-[48px] p-5 sm:p-10 lg:p-14 border border-[#F2B277]/40 shadow-xl text-[#2B1200]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Cột trái: Sứ mạng & Con dấu tròn vàng kim */}
            <div className="lg:col-span-7 space-y-5 text-left">
              <ScrollReveal variant="slide-right" delay={50} className="space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-[#FFF5ED] border-2 border-[#D96C00]/50 flex items-center justify-center text-[#D96C00] shadow-sm shrink-0">
                    <Heart className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-widest text-[#6A2E00] font-serif block">
                      {bilingual("Sứ Mạng Dâng Hiến & Quản Trị Mục Vụ", "Ministry Stewardship & Giving")}
                    </span>
                    <span className="text-xs text-slate-600 font-sans font-medium">
                      IRS 501(c)(3) Tax-Deductible
                    </span>
                  </div>
                </div>

                <h2 className="font-scripture text-3xl sm:text-4xl font-bold text-[#6A2E00] [text-wrap:balance]">
                  {bilingual(
                    "Đồng Hành Gieo Hạt Giống Nước Trời Cùng Spiritual Advance Ministry",
                    "Partner with Spiritual Advance Ministry to Sow Seeds for Eternity"
                  )}
                </h2>

                <p className="text-sm text-slate-700 leading-relaxed font-serif [text-wrap:pretty]">
                  {bilingual(
                    "Mọi khoản dâng hiến của quý tôi con Chúa đều được sử dụng minh bạch để tài trợ học bổng môn đồ hóa, in ấn tài liệu Kinh Thánh miễn phí và tổ chức các lớp huấn luyện lãnh đạo. Đầy đủ biên nhận khấu trừ thuế theo quy chuẩn IRS 501(c)(3) tại Hoa Kỳ.",
                    "Your generous contributions are transparently dedicated to discipleship scholarships, theological publications, and ministry workshops. Fully tax-deductible under IRS 501(c)(3) regulations."
                  )}
                </p>
              </ScrollReveal>
            </div>

            {/* Cột phải: Các Quỹ Mục Đích Rõ Ràng */}
            <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-[#F2B277]/30 lg:pl-10 space-y-4 text-left">
              <ScrollReveal variant="slide-left" delay={150}>
                <div className="flex items-center justify-between pb-3 border-b border-[#F2B277]/30">
                  <span className="font-bold text-[#6A2E00] uppercase font-serif text-xs tracking-wider">
                    {bilingual("Các Quỹ Mục Đích Rõ Ràng", "Designated Ministry Funds")}
                  </span>
                  <span className="text-[11px] text-[#6A2E00] font-bold font-serif px-2.5 py-0.5 rounded-full bg-[#FFF5ED] border border-[#F2B277]/40">
                    100% Khấu Trừ Thuế
                  </span>
                </div>

                <ul className="divide-y divide-[#F2B277]/25 text-sm">
                  <li className="py-3.5 flex items-center justify-between">
                    <div>
                      <span className="text-[#6A2E00] font-serif block font-medium">Quỹ Đào Tạo Môn Đồ Hóa</span>
                      <span className="text-xs text-slate-600">Trang bị thế hệ tôi tớ Chúa</span>
                    </div>
                    <span className="text-xs font-mono text-[#D96C00] font-semibold shrink-0 ml-3">
                      IRS 501(c)(3)
                    </span>
                  </li>
                  <li className="py-3.5 flex items-center justify-between">
                    <div>
                      <span className="text-[#6A2E00] font-serif block font-medium">Quỹ Học Bổng & Giảng Viên</span>
                      <span className="text-xs text-slate-600">Hỗ trợ học viên Trường Chúa Nhật</span>
                    </div>
                    <span className="text-xs font-mono text-[#D96C00] font-semibold shrink-0 ml-3">
                      IRS 501(c)(3)
                    </span>
                  </li>
                  <li className="py-3.5 flex items-center justify-between">
                    <div>
                      <span className="text-[#6A2E00] font-serif block font-medium">Quỹ In Ấn & Thư Viện Miễn Phí</span>
                      <span className="text-xs text-slate-600">Phát hành sách & tài liệu bồi linh</span>
                    </div>
                    <span className="text-xs font-mono text-[#D96C00] font-semibold shrink-0 ml-3">
                      IRS 501(c)(3)
                    </span>
                  </li>
                </ul>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 7. BÔNG TRÁI THUỘC LINH (HUY HIỆU TRÒN THÔNG CÔNG & LỜI CHỨNG)            */}
      {/* Bố cục mở với ảnh chân dung tròn trang nhã, không khung hộp tù túng       */}
      {/* ========================================================================= */}
      <section className="relative w-full py-12 pb-16 px-4 sm:px-6 md:px-8">
        <div className="max-w-6xl mx-auto bg-white/95 backdrop-blur-xl rounded-3xl sm:rounded-[48px] p-5 sm:p-10 lg:p-14 border border-[#F2B277]/40 text-[#2B1200] shadow-xl space-y-10">
          <ScrollReveal variant="slide-up" delay={50} className="text-center space-y-2 max-w-2xl mx-auto">
            <h2 className="font-scripture text-3xl sm:text-4xl font-bold text-[#6A2E00] [text-wrap:balance]">
              {bilingual("Bông Trái Thuộc Linh & Lời Chứng", "Spiritual Fruits & Testimonies")}
            </h2>
            <p className="text-xs font-bold text-[#6A2E00] font-serif">
              {bilingual(
                "Ma-thi-ơ 7:16 • 'Nhờ trái của họ, các ngươi sẽ nhận biết họ'",
                "Matthew 7:16 • 'By their fruit you will recognize them'"
              )}
            </p>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#F2B277]/30 border-y border-[#F2B277]/30 py-8 text-left">
            {testimonies.map((t, idx) => (
              <ScrollReveal
                key={idx}
                variant="slide-up"
                delay={idx * 150}
                className="px-0 md:px-8 py-6 md:py-0 flex flex-col justify-between space-y-6 first:pl-0 last:pr-0"
              >
                <div className="space-y-3">
                  <span className="text-xs font-bold text-[#D96C00] font-serif tracking-wider uppercase block">
                    {isEn ? t.fruitEn : t.fruitVi}
                  </span>

                  <blockquote className="text-sm text-slate-700 leading-relaxed font-serif italic [text-wrap:pretty]">
                    "{isEn ? t.quoteEn : t.quoteVi}"
                  </blockquote>
                </div>

                <div className="pt-4 flex items-center gap-3">
                  {/* Avatar Tròn Tinh Tế (Circular Medallion) */}
                  <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-[#D96C00] shrink-0 shadow-sm">
                    <Image src={t.avatar} alt={t.name} fill className="object-cover" />
                  </div>
                  <div>
                    <h3 className="font-scripture font-bold text-[#6A2E00] text-sm">{t.name}</h3>
                    <p className="text-xs text-[#6A2E00] font-serif font-bold">{isEn ? t.roleEn : t.roleVi}</p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
