"use client";

import React from "react";
import { websiteText } from "@/components/website/website-content-provider";
import { ScrollReveal } from "@/components/ui/scroll-reveal";

export function SamFoundationSection() {
  const missionAims = [
    websiteText(
      "mission.aims.1",
      "Dẫn dắt tín hữu vào mối tương giao sâu nhiệm hơn với Đức Thánh Linh.",
      "Lead believers into deeper intimacy with the Holy Spirit.",
    ),
    websiteText(
      "mission.aims.2",
      "Trang bị tín hữu kinh nghiệm sự đột phá và tấn tới thuộc linh trong mọi lĩnh vực đời sống.",
      "Equip believers to experience spiritual breakthrough and advancement in every area of life.",
    ),
    websiteText(
      "mission.aims.3",
      "Hợp tác với Good Shepherd Ministries International để mở rộng chương trình Trường Mục Vụ Quốc Tế (ISOM) tại Việt Nam và đến cộng đồng người Việt khắp thế giới.",
      "Partner with Good Shepherd Ministries International to expand the International School of Ministry (ISOM) program in Vietnam and to Vietnamese communities around the world.",
    ),
  ];

  const coreBeliefs = [
    {
      text: websiteText(
        "beliefs.1.text",
        "Có một Đức Chúa Trời duy nhất, hằng hữu trong ba thân vị: Đức Cha, Đức Con (Chúa Jesus Christ) và Đức Thánh Linh.",
        "There is one God, eternally existing in three persons: Father, Son (Jesus Christ), and Holy Spirit.",
      ),
      ref: websiteText("beliefs.1.reference", "Ma-thi-ơ 28:19", "Matthew 28:19"),
    },
    {
      text: websiteText(
        "beliefs.2.text",
        "Kinh Thánh là Lời được Đức Chúa Trời soi dẫn và có thẩm quyền.",
        "The Bible is the inspired and authoritative Word of God.",
      ),
      ref: websiteText("beliefs.2.reference", "2 Ti-mô-thê 3:16", "2 Timothy 3:16"),
    },
    {
      text: websiteText(
        "beliefs.3.text",
        "Sự cứu rỗi là bởi ân điển, qua đức tin nơi một mình Chúa Jesus Christ.",
        "Salvation is by grace through faith in Jesus Christ alone.",
      ),
      ref: websiteText("beliefs.3.reference", "Ê-phê-sô 2:8", "Ephesians 2:8"),
    },
    {
      text: websiteText(
        "beliefs.4.text",
        "Sự chữa lành và giải cứu là một phần trong công tác cứu chuộc của Đức Chúa Trời qua Đấng Christ.",
        "Healing and deliverance are part of God's redemptive work through Christ.",
      ),
      ref: websiteText("beliefs.4.reference", "Ê-sai 53:5", "Isaiah 53:5"),
    },
    {
      text: websiteText(
        "beliefs.5.text",
        "Đức Thánh Linh ban năng lực để tín hữu sống đời sống đầy quyền năng, được Thánh Linh dẫn dắt vì mục đích Nước Trời.",
        "The Holy Spirit empowers believers to live a powerful Spirit-led life for Kingdom purpose.",
      ),
      ref: websiteText("beliefs.5.reference", "Công vụ 1:8", "Acts 1:8"),
    },
  ];

  const coreValues = [
    {
      title: websiteText("values.1.title", "Nương cậy Đức Thánh Linh", "Dependence on the Holy Spirit"),
      desc: websiteText(
        "values.1.description",
        "Chúng tôi nương cậy Đức Thánh Linh trong mọi việc, vì biết rằng sự biến đổi thật và chức vụ đến từ quyền năng của Ngài, không phải sức người.",
        "We rely on the Holy Spirit in everything we do, knowing that true transformation and ministry flow from His power, not human strength.",
      ),
      ref: websiteText("values.1.reference", "Xa-cha-ri 4:6", "Zechariah 4:6"),
    },
    {
      title: websiteText("values.2.title", "Tương giao mật thiết với Chúa", "Intimacy with God"),
      desc: websiteText(
        "values.2.description",
        "Chúng tôi quý trọng mối liên hệ sâu nhiệm, riêng tư với Chúa Jesus Christ và Đức Thánh Linh hơn mọi hoạt động và thành công trong chức vụ.",
        "We value a deep, personal relationship with Jesus Christ and the Holy Spirit above all ministry activity and success.",
      ),
      ref: websiteText("values.2.reference", "Giăng 15:4-5", "John 15:4-5"),
    },
    {
      title: websiteText("values.3.title", "Biến đổi", "Transformation"),
      desc: websiteText(
        "values.3.description",
        "Chúng tôi tin Đức Chúa Trời làm mới tâm linh, chữa lành tấm lòng và thay đổi đời sống bởi Thánh Linh Ngài.",
        "We believe God renews spirit, heals heart and changes life by His Spirit.",
      ),
      ref: websiteText("values.3.reference", "Rô-ma 8:11", "Romans 8:11"),
    },
    {
      title: websiteText("values.4.title", "Chính trực", "Integrity"),
      desc: websiteText(
        "values.4.description",
        "Chúng tôi cam kết sống và phục vụ với sự trung thực, khiêm nhường và chân lý Kinh Thánh.",
        "We commit to live and minister with honesty, humility, and biblical truth.",
      ),
      ref: websiteText("values.4.reference", "Châm ngôn 11:3", "Proverbs 11:3"),
    },
    {
      title: websiteText("values.5.title", "Hiệp một trong phục vụ", "Unity in Serving"),
      desc: websiteText(
        "values.5.description",
        "Chúng tôi quý trọng sự thông công, môn đồ hóa và cùng nhau phục vụ để giữ sự hiệp một của Thánh Linh và mở mang Nước Đức Chúa Trời.",
        "We value fellowship, discipleship, and serving together to keep the unity of the Holy Spirit and advance God's Kingdom.",
      ),
      ref: websiteText("values.5.reference", "Ê-phê-sô 4:1-6", "Ephesians 4:1-6"),
    },
  ];

  return (
    <section className="w-full pb-10 sm:pb-14 px-4 sm:px-6 md:px-8">
      <div className="max-w-6xl mx-auto">
        <ScrollReveal variant="slide-up" delay={50}>
          <h2 className="font-scripture text-3xl sm:text-4xl font-bold text-[#6A2E00] text-center mb-6 [text-wrap:balance]">
            {websiteText("foundation.heading", "Tầm Nhìn, Sứ Mạng & Giá Trị Cốt Lõi", "Vision, Mission & Core Values")}
          </h2>
        </ScrollReveal>
        <div className="p-4 sm:p-6 rounded-3xl sm:rounded-[36px] bg-white/95 backdrop-blur-xl border border-[#F2B277]/45 shadow-xl">
          {/* Bento 2 cột bất đối xứng: Trái (Vision + Mission) | Phải (Core Beliefs + Core Values) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch text-left">
          {/* Cột trái */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* 1. VISION */}
            <ScrollReveal variant="slide-up" delay={100}>
              <article className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#F17F34] via-[#DF6B20] to-[#C2520B] text-white shadow-md hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 space-y-3 border border-white/15">
                <div className="inline-flex items-center px-4 py-1.5 rounded-lg bg-gradient-to-r from-[#FFF3C4] via-[#FDE68A]/95 to-[#FCD34D]/80 shadow-xs">
                  <h3 className="font-scripture text-lg sm:text-xl font-bold text-[#6A2E00] tracking-tight">
                    {websiteText("vision.heading", "Tầm Nhìn", "Vision")}
                  </h3>
                </div>
                <p className="text-sm sm:text-[15px] leading-relaxed text-white/95 font-sans [text-wrap:pretty]">
                  {websiteText(
                    "vision.description",
                    "Chúng tôi mong thấy các tín hữu không ngừng được Đức Thánh Linh làm mới, chữa lành và biến đổi để trở nên giống Đấng Christ và sống cho mục đích Nước Trời.",
                    "We envision believers continually renewed, healed and transformed by the Holy Spirit into Christlikeness and Kingdom purpose.",
                  )}
                </p>
              </article>
            </ScrollReveal>

            {/* 2. MISSION */}
            <ScrollReveal variant="slide-up" delay={180} className="flex-1 flex">
              <article className="flex-1 p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#0B6678] via-[#075262] to-[#053D4B] text-white shadow-md hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 space-y-3 border border-white/10">
                <div className="inline-flex items-center px-4 py-1.5 rounded-lg bg-gradient-to-r from-[#99F6E4] via-[#5EEAD4]/95 to-[#2DD4BF]/85 shadow-xs">
                  <h3 className="font-scripture text-lg sm:text-xl font-bold text-[#042F3A] tracking-tight">
                    {websiteText("mission.heading", "Sứ Mạng", "Mission")}
                  </h3>
                </div>
                <div className="space-y-3 text-sm sm:text-[15px] leading-relaxed text-white/95">
                  <p className="[text-wrap:pretty]">
                    {websiteText(
                      "mission.description",
                      "Trang bị và tiếp sức cho các tín hữu sống đời sống đầy quyền năng Thánh Linh qua sự giảng dạy Kinh Thánh, huấn luyện thực hành và cơ hội phục vụ.",
                      "Our mission is to equip and empower believers to live a Spirit-empowered life through biblical teaching, practical training, and ministry opportunities.",
                    )}
                  </p>
                  <p className="font-semibold text-[#CCFBF1] pt-1">
                    {websiteText("mission.aimsHeading", "Chúng tôi hướng đến:", "We aim to:")}
                  </p>
                  <ul className="space-y-2 list-disc pl-5 marker:text-[#5EEAD4]">
                    {missionAims.map((aim, idx) => (
                      <li key={idx} className="[text-wrap:pretty]">
                        {aim}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            </ScrollReveal>
          </div>

          {/* Cột phải */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* 3. CORE BELIEFS */}
            <ScrollReveal variant="slide-up" delay={140}>
              <article className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#0694B3] via-[#0766A8] to-[#053B8E] text-white shadow-md hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 space-y-3 border border-white/15">
                <div className="inline-flex items-center px-4 py-1.5 rounded-lg bg-gradient-to-r from-[#38BDF8]/80 via-[#0284C7]/70 to-[#1D4ED8]/80 shadow-xs">
                  <h3 className="font-scripture text-lg sm:text-xl font-bold text-white tracking-tight">
                    {websiteText("beliefs.heading", "Niềm Tin Cốt Lõi", "Core Beliefs")}
                  </h3>
                </div>
                <div className="space-y-2.5 text-sm leading-relaxed text-white/95">
                  <p className="font-semibold text-[#E0F2FE]">
                    {websiteText("beliefs.intro", "Chúng tôi tin:", "We believe:")}
                  </p>
                  <ol className="space-y-2">
                    {coreBeliefs.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-bold text-[#BAE6FD] shrink-0">{idx + 1}.</span>
                        <span className="[text-wrap:pretty]">
                          {item.text}{" "}
                          <span className="italic text-[#BAE6FD] font-serif whitespace-nowrap">
                            {item.ref}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </article>
            </ScrollReveal>

            {/* 4. CORE VALUES */}
            <ScrollReveal variant="slide-up" delay={220} className="flex-1 flex">
              <article className="flex-1 p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#FFE3C8] via-[#FFD4B0] to-[#FFC294] text-[#3D1900] shadow-md hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 space-y-3 border border-[#F2B277]/60">
                <div className="inline-flex items-center px-4 py-1.5 rounded-lg bg-gradient-to-r from-[#5B1636] via-[#7A2044] to-[#9E3557] shadow-xs">
                  <h3 className="font-scripture text-lg sm:text-xl font-bold text-white tracking-tight">
                    {websiteText("values.heading", "Giá Trị Cốt Lõi", "Core Values")}
                  </h3>
                </div>
                <ul className="space-y-2.5 text-sm leading-relaxed text-[#4A1E04] list-disc pl-5 marker:text-[#9C3F00]">
                  {coreValues.map((item, idx) => (
                    <li key={idx} className="[text-wrap:pretty]">
                      <span className="font-bold text-[#2B1200]">{item.title}</span> – {item.desc}{" "}
                      <span className="italic font-serif text-[#833400] whitespace-nowrap">
                        ({item.ref})
                      </span>
                    </li>
                  ))}
                </ul>
              </article>
            </ScrollReveal>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
