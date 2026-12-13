"use client";

import React, { useRef, useEffect } from "react";
import Image from "next/image";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { FixedWorldMapBackground } from "@/components/fixed-world-map-background";
import { useWebsiteMediaEditor, useWebsitePreview, useWebsiteValue, websiteText } from "@/components/website/website-content-provider";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { BookOpen, Hammer, Compass, Globe2, Video } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";

export default function HomeContent() {
  const preview = useWebsitePreview();
  const openMediaEditor = useWebsiteMediaEditor();
  const { bilingual } = useLanguage();
  const heroVideoRef = useRef<HTMLVideoElement>(null);
  const heroVideo = useWebsiteValue("hero.video", "/hero-potter-video.mp4");
  const heroPoster = useWebsiteValue("hero.poster", "/hero-potter-bg.jpg");

  useEffect(() => {
    const vid = heroVideoRef.current;
    if (!vid) return;

    // Mobile (iOS Safari / Android Chrome) chặn autoplay nếu không set trực tiếp thuộc tính DOM
    vid.muted = true;
    vid.defaultMuted = true;
    vid.playsInline = true;
    vid.controls = false;
    vid.setAttribute("playsinline", "true");
    vid.setAttribute("webkit-playsinline", "true");
    vid.setAttribute("x5-playsinline", "true");
    vid.setAttribute("x5-video-player-type", "h5");
    vid.setAttribute("x5-video-player-fullscreen", "false");

    // Low Power Mode chặn autoplay: giữ nguyên ảnh poster, không hiện controls
    vid.play()?.catch(() => {});
  }, [heroVideo]);

  const whatWeDo = [
    {
      icon: BookOpen,
      image: "/ministry/biblical-teaching.jpg",
      title: websiteText("services.bible.title", "Giảng Dạy Kinh Thánh", "Biblical Teachings"),
      desc: websiteText(
        "services.bible.description",
        "Giảng dạy Lời Chúa để dẫn tín hữu vào mối tương giao sâu nhiệm hơn với Đức Thánh Linh.",
        "Teaching God's Word to lead believers into deeper intimacy with the Holy Spirit.",
      ),
    },
    {
      icon: Hammer,
      image: "/ministry/practical-training.jpg",
      title: websiteText("services.training.title", "Huấn Luyện Thực Hành", "Practical Trainings"),
      desc: websiteText(
        "services.training.description",
        "Trang bị kỹ năng sống đời sống đầy dẫy Thánh Linh và phục vụ Chúa.",
        "Equipping believers with skills to live a Spirit-empowered life and serve.",
      ),
    },
    {
      icon: Compass,
      image: "/ministry/coaching.jpg",
      title: websiteText("services.coaching.title", "Đồng Hành & Cố Vấn", "Coaching"),
      desc: websiteText(
        "services.coaching.description",
        "Đồng hành để tín hữu kinh nghiệm sự đột phá và tấn tới trong mọi lĩnh vực đời sống.",
        "Walking with believers toward breakthrough and advancement in every area of life.",
      ),
    },
    {
      icon: Globe2,
      image: "/ministry/outreach.jpg",
      title: websiteText("services.outreach.title", "Mục Vụ & Truyền Giáo", "Ministry & Outreach"),
      desc: websiteText(
        "services.outreach.description",
        "Cùng Good Shepherd Ministries International mở rộng chương trình ISOM tại Việt Nam và cộng đồng người Việt toàn cầu.",
        "Partnering with Good Shepherd Ministries International to expand ISOM in Vietnam and Vietnamese communities worldwide.",
      ),
    },
  ];

  const partnerLogos = [
    { name: "Dallas Theological Alliance", src: "/partners/partner-1.svg" },
    { name: "Vietnamese Christian Fellowship", src: "/partners/partner-2.svg" },
    { name: "Grace Heritage Mission", src: "/partners/partner-3.svg" },
    { name: "Faith Equipping Network", src: "/partners/partner-4.svg" },
    { name: "Global Servant Outreach", src: "/partners/partner-5.svg" },
  ];

  return (
    <div className="min-h-screen flex flex-col relative text-slate-800 bg-transparent">
      <FixedWorldMapBackground />
      <PublicHeader inert={preview || undefined} />

      {/* 1. HERO: Ministry name and vision */}
      <section className="relative overflow-hidden w-full min-h-[80svh] flex items-center justify-center bg-[#200B00] py-12 sm:py-16 text-white shadow-xl">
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
            src={heroVideo}
            poster={heroPoster}
            tabIndex={-1}
            aria-hidden="true"
            className="bg-video absolute inset-0 w-full h-full object-cover opacity-85 pointer-events-none select-none scale-102"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#200B00]/85 via-[#200B00]/55 to-[#120500]/60 pointer-events-none z-[1]" />

        {openMediaEditor && (
          <button
            type="button"
            onClick={openMediaEditor}
            className="absolute right-4 top-4 z-20 inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/70 bg-[#FBF9F5]/95 px-4 text-sm font-semibold text-[#312E81] shadow-lg shadow-black/25 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-6 sm:top-6"
          >
            <Video aria-hidden="true" className="size-4" />
            {bilingual("Đổi video", "Change video")}
          </button>
        )}

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 md:px-8 text-center space-y-5">
          <ScrollReveal variant="slide-up" delay={50}>
            <h1 className="font-scripture text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] [text-wrap:balance] drop-shadow-md">
              {websiteText("hero.title", "Spiritual Advance Ministry")}
            </h1>
          </ScrollReveal>
          <ScrollReveal variant="slide-up" delay={150}>
            <p className="font-serif text-lg sm:text-2xl text-[#FFF1E6] leading-relaxed [text-wrap:balance] max-w-3xl mx-auto drop-shadow-sm">
              {websiteText(
                "hero.description",
                "Chúng tôi mong thấy các tín hữu không ngừng được Đức Thánh Linh làm mới, chữa lành và biến đổi để trở nên giống Đấng Christ và sống cho mục đích Nước Trời.",
                "We envision believers continually renewed, healed and transformed by the Holy Spirit into Christlikeness and Kingdom purpose.",
              )}
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* 2. SỨ MẠNG (Mission) */}
      <section className="w-full py-10 sm:py-14 px-4 sm:px-6 md:px-8 text-center">
        <ScrollReveal variant="slide-up" delay={50} className="max-w-3xl mx-auto space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-[#9C3F00] font-serif">
            {websiteText("mission.label", "Sứ mạng", "Our Mission")}
          </p>
          <p className="font-serif text-xl sm:text-2xl text-[#6A2E00] leading-relaxed [text-wrap:balance]">
            {websiteText(
              "mission.description",
              "Trang bị và tiếp sức cho các tín hữu sống đời sống đầy quyền năng Thánh Linh qua sự giảng dạy Kinh Thánh, huấn luyện thực hành và cơ hội phục vụ.",
              "To equip and empower believers to live a Spirit-empowered life through biblical teaching, practical training, and ministry opportunities.",
            )}
          </p>
        </ScrollReveal>
      </section>

      {/* 3. CHÚNG TÔI LÀM GÌ (What we do) */}
      <section className="w-full pb-10 sm:pb-14 px-4 sm:px-6 md:px-8">
        <div className="max-w-6xl mx-auto">
          <ScrollReveal variant="slide-up" delay={50}>
            <h2 className="font-scripture text-3xl sm:text-4xl font-bold text-[#6A2E00] text-center mb-6">
              {websiteText("services.heading", "Chúng Tôi Làm Gì", "What We Do")}
            </h2>
          </ScrollReveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {whatWeDo.map((item, idx) => {
              const Icon = item.icon;
              return (
                <ScrollReveal key={idx} variant="slide-up" delay={idx * 100} className="h-full">
                  <article className="group h-full rounded-3xl overflow-hidden bg-white/95 backdrop-blur-xl border border-[#F2B277]/45 hover:border-[#D96C00]/65 shadow-md hover:shadow-2xl hover:shadow-[#D96C00]/15 hover:-translate-y-1.5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 flex flex-col text-left">
                    {/* Khung ảnh thực tế phía trên: phủ sương ấm nhẹ, khi hover sẽ sáng rõ và phóng nhẹ */}
                    <div className="relative h-48 sm:h-52 w-full overflow-hidden bg-[#FFF1E6]">
                      <Image
                        src={item.image}
                        alt=""
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        className="object-cover object-center opacity-85 brightness-95 saturate-90 scale-100 group-hover:opacity-100 group-hover:brightness-108 group-hover:saturate-110 group-hover:scale-110 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                      />
                      {/* Lớp sương ngà mềm tan ra khi hover để ảnh hiện sắc nét hơn */}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[#FFF8F2]/25 group-hover:bg-transparent transition-colors duration-500 pointer-events-none"
                      />
                      {/* Vệt nắng vàng lướt nhẹ khi hover */}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/35 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out pointer-events-none motion-reduce:hidden"
                      />
                      {/* Mép hòa nhẹ xuống nền trắng của thẻ */}
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white/90 via-white/30 to-transparent pointer-events-none"
                      />
                    </div>

                    {/* Phần nội dung sáng rõ bên dưới */}
                    <div className="relative flex-1 px-5 pb-5 pt-1 flex flex-col space-y-2.5 bg-gradient-to-b from-white to-[#FFFBF7]">
                      <div className="-mt-7 mb-1 flex items-center justify-between">
                        <div className="w-11 h-11 rounded-2xl bg-white border border-[#F2B277]/60 text-[#D96C00] flex items-center justify-center shadow-md group-hover:bg-[#D96C00] group-hover:text-white group-hover:border-[#D96C00] group-hover:scale-105 group-hover:-translate-y-0.5 transition-all duration-300">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="mt-6 font-serif text-[11px] font-bold tracking-widest text-[#9C3F00]/65 group-hover:text-[#D96C00] transition-colors duration-300">
                          0{idx + 1}
                        </span>
                      </div>

                      <div className="h-0.5 w-8 group-hover:w-14 rounded-full bg-[#F2B277] group-hover:bg-[#D96C00] transition-all duration-500" />
                      <h3 className="font-scripture text-lg font-bold text-[#6A2E00] group-hover:text-[#9C3F00] transition-colors duration-300">
                        {item.title}
                      </h3>
                      <p className="text-sm text-slate-700 leading-relaxed [text-wrap:pretty]">
                        {item.desc}
                      </p>
                    </div>
                  </article>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. ĐỐI TÁC MỤC VỤ (Partners) */}
      <section
        id="partners"
        className="relative w-full border-y border-[#EADCCB] bg-[#FBF9F5] py-10 text-center sm:py-12"
      >
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6 md:px-8">
          <h2 className="font-scripture text-xl font-semibold leading-snug text-[#3D1900] sm:text-2xl">
            {websiteText(
              "partners.heading",
              "Đồng Hành Cùng Các Đối Tác Mục Vụ & Học Viện Thần Học",
              "Partnering with Christian Ministries & Seminaries",
            )}
          </h2>
          <div className="mx-auto flex max-w-5xl flex-wrap justify-center gap-x-5 gap-y-6 sm:gap-x-8 sm:gap-y-8">
            {partnerLogos.map((partner, index) => (
              <div
                key={partner.name}
                className="flex min-h-24 w-40 flex-col items-center justify-center gap-3 px-1 py-2 text-center sm:w-48 lg:w-40"
              >
                <div className="relative h-11 w-11 shrink-0">
                  <Image
                    src={partner.src}
                    alt={partner.name}
                    fill
                    className="object-contain drop-shadow-[0_2px_4px_rgba(61,25,0,0.16)]"
                  />
                </div>
                <span className="max-w-44 font-serif text-sm font-semibold leading-snug text-[#3D1900] text-balance sm:text-[15px]">
                  {websiteText(`partners.names.${index + 1}`, partner.name)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
