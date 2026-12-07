"use client";

import Image from "next/image";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { useLanguage } from "@/lib/i18n/language-context";
import { useWebsitePreview, websiteText } from "@/components/website/website-content-provider";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { CheckCircle2 } from "lucide-react";

// Nội dung theo tài liệu "SAM Vision.Mission.Core Beliefs&Values" & "CẤU TRÚC & NỘI DUNG WEBSITE SAM"
export default function AboutContent() {
  const preview = useWebsitePreview();
  const { bilingual } = useLanguage();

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

  // Hình ảnh minh họa tạm cho President & Partners (sẽ thay bằng ảnh chính thức do SAM cung cấp)
  const ministryPartners = [
    {
      role: websiteText("partners.mentors.role", "Cố Vấn & Mục Sư Đồng Hành", "Pastoral Advisors & Mentors"),
      subtitle: websiteText("partners.mentors.subtitle", "Đồng hành thuộc linh 1-kèm-1", "One-on-One Spiritual Mentoring"),
      desc: websiteText(
        "partners.mentors.description",
        "Các mục sư và người cố vấn giàu kinh nghiệm nâng đỡ, cầu thay và đồng hành cùng tín hữu trên hành trình tăng trưởng trong Chúa.",
        "Seasoned pastors and mentors encouraging, praying with, and guiding believers toward spiritual maturity.",
      ),
      image: "/ministry/coaching.jpg",
    },
    {
      role: websiteText("partners.faculty.role", "Ban Giảng Huấn & Điều Phối ISOMVN", "ISOMVN Faculty & Coordinators"),
      subtitle: websiteText("partners.faculty.subtitle", "Đào tạo Trường Mục Vụ Quốc Tế", "International School of Ministry"),
      desc: websiteText(
        "partners.faculty.description",
        "Đội ngũ giảng dạy Kinh Thánh và điều phối các lớp học ISOM tiếng Việt, trang bị kiến thức Thánh Kinh vững vàng cho tôi tớ Chúa.",
        "Dedicated biblical teachers and coordinators leading Vietnamese ISOM classes to equip faithful servants of Christ.",
      ),
      image: "/ministry/practical-training.jpg",
    },
    {
      role: websiteText("partners.outreach.role", "Đối Tác Truyền Giáo & Phục Vụ", "Outreach & Ministry Partners"),
      subtitle: websiteText("partners.outreach.subtitle", "Good Shepherd Ministries International", "Good Shepherd Ministries International"),
      desc: websiteText(
        "partners.outreach.description",
        "Hiệp tác mở rộng chương trình ISOM và phục vụ cộng đồng người Việt tại Việt Nam cũng như khắp nơi trên thế giới.",
        "Partnering together to expand ISOM and serve Vietnamese communities in Vietnam and around the globe.",
      ),
      image: "/ministry/outreach.jpg",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#FBF9F5] text-slate-900">
      <PublicHeader inert={preview || undefined} />

      <main className="w-full flex-1">
        <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-8 sm:pt-8">
          <Breadcrumb
            items={[{ label: bilingual("Giới Thiệu", "About") }]}
            className="mb-4 [&_a]:min-h-12 sm:mb-5"
          />

          <header className="grid overflow-hidden rounded-3xl bg-[#212334] text-[#FBF9F5] lg:grid-cols-[0.95fr_1.05fr] lg:grid-rows-[1fr_auto]">
            <div className="px-6 pb-7 pt-9 sm:px-10 sm:pb-9 sm:pt-12 lg:col-start-1 lg:row-start-1 xl:px-14 xl:pt-16">
              <h1 className="max-w-[13ch] text-[clamp(2.5rem,5.1vw,4.5rem)] font-semibold leading-[1.06] tracking-[-0.035em]">
                {websiteText("hero.title", "Spiritual Advance Ministry")}
              </h1>
              <p className="mt-5 flex items-center gap-3 text-xs font-semibold uppercase leading-relaxed tracking-[0.12em] text-soft-apricot">
                <span aria-hidden="true" className="h-px w-6 shrink-0 bg-soft-apricot" />
                {websiteText("hero.subtitle", "Về Chúng Tôi • Bản Sắc Mục Vụ", "About Us • Ministry Identity")}
              </p>
              <p className="mt-5 max-w-[49ch] text-base leading-[1.8] text-[#F0EBE6] sm:text-lg">
                {websiteText(
                  "hero.description",
                  "Mục vụ trang bị và tiếp sức cho các tín hữu sống đời sống đầy quyền năng Thánh Linh qua sự giảng dạy Kinh Thánh, huấn luyện thực hành và cơ hội phục vụ.",
                  "A ministry equipping and empowering believers to live a Spirit-empowered life through biblical teaching, practical training, and ministry opportunities.",
                )}
              </p>
            </div>

            <div className="relative aspect-[16/10] bg-slate-800 sm:aspect-[2/1] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:aspect-auto">
              <Image
                src="/church-service-photo.jpg"
                alt="Spiritual Advance Ministry Congregation"
                fill
                fetchPriority="high"
                sizes="(min-width: 1280px) 640px, (min-width: 1024px) 53vw, 100vw"
                className="object-cover object-[72%_63%]"
              />
            </div>

            <blockquote className="mx-6 mb-8 mt-6 border-t border-[#FAE2CF]/25 pt-5 sm:mx-10 sm:mb-10 lg:col-start-1 lg:row-start-2 lg:mt-0 xl:mx-14 xl:mb-12">
              <p className="max-w-[44ch] font-scripture text-lg italic leading-relaxed text-[#FBF9F5]">
                {websiteText(
                  "scripture.quote",
                  "“Ấy chẳng phải là bởi quyền thế, cũng chẳng phải là bởi năng lực, bèn là bởi Thần Ta.”",
                  "“Not by might nor by power, but by My Spirit.”",
                )}
              </p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-soft-apricot">
                {websiteText("scripture.reference", "Xa-cha-ri 4:6", "Zechariah 4:6 (NKJV)")}
              </p>
            </blockquote>
          </header>
        </div>

        <div className="mx-auto grid max-w-7xl gap-7 px-4 py-10 sm:px-8 sm:py-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 xl:gap-16">
          <section aria-labelledby="about-vision">
            <h2 id="about-vision" className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {websiteText("vision.label", "Tầm Nhìn", "Vision")}
            </h2>
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-burnt-orange">
              {websiteText("vision.heading", "Khải Tượng", "Our Vision")}
            </p>
            <p className="mt-4 max-w-[54ch] text-base leading-[1.8] text-slate-700">
              {websiteText(
                "vision.description",
                "Chúng tôi mong thấy các tín hữu không ngừng được Đức Thánh Linh làm mới, chữa lành và biến đổi để trở nên giống Đấng Christ và sống cho mục đích Nước Trời.",
                "We envision believers continually renewed, healed and transformed by the Holy Spirit into Christlikeness and Kingdom purpose.",
              )}
            </p>
            <figure className="mt-4">
              <div className="relative aspect-[16/8] overflow-hidden rounded-2xl bg-[#EEE6DB]">
                <Image
                  src="/ministry/small-group-hands.jpg"
                  alt=""
                  fill
                  sizes="(min-width: 1280px) 510px, (min-width: 1024px) 45vw, 100vw"
                  className="object-cover object-[50%_64%]"
                />
              </div>
              <figcaption className="mt-2 font-scripture text-base italic text-burnt-orange">
                {websiteText("vision.purpose", "Trở nên giống Đấng Christ", "Christlikeness & Kingdom Purpose")}
              </figcaption>
            </figure>
          </section>

          <section aria-labelledby="about-mission" className="border-t border-[#DFD1C1] pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0 xl:pl-12">
            <h2 id="about-mission" className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {websiteText("mission.label", "Sứ Mạng", "Mission")}
            </h2>
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-burnt-orange">
              {websiteText("mission.heading", "Sứ Điệp Hành Động", "Our Mission")}
            </p>
            <p className="mt-4 max-w-[65ch] text-base leading-[1.8] text-slate-700">
              {websiteText(
                "mission.description",
                "Trang bị và tiếp sức cho các tín hữu sống đời sống đầy quyền năng Thánh Linh qua sự giảng dạy Kinh Thánh, huấn luyện thực hành và cơ hội phục vụ.",
                "Our mission is to equip and empower believers to live a Spirit-empowered life through biblical teaching, practical training, and ministry opportunities.",
              )}
            </p>
            <p className="mt-5 text-sm font-semibold text-burnt-orange">
              {websiteText("mission.aimsHeading", "Chúng tôi hướng đến:", "We aim to:")}
            </p>
            <ul role="list" className="mt-2 divide-y divide-[#DFD1C1]">
              {missionAims.map((aim) => (
                <li key={aim.key} className="flex items-start gap-3 py-2.5 text-base leading-relaxed text-slate-700">
                  <CheckCircle2 aria-hidden="true" className="mt-1 size-4 shrink-0 text-burnt-orange" />
                  <span>{aim}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section aria-labelledby="about-beliefs" className="bg-[#F3EBE0]">
          <div className="mx-auto grid max-w-7xl gap-7 px-4 py-14 sm:px-8 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 xl:gap-24">
            <div>
              <h2 id="about-beliefs" className="text-3xl font-semibold tracking-tight sm:text-5xl">
                {websiteText("beliefs.label", "Niềm Tin Cốt Lõi", "Core Beliefs")}
              </h2>
              <p className="mt-3 text-xs font-semibold uppercase leading-relaxed tracking-[0.12em] text-burnt-orange">
                {websiteText("beliefs.heading", "Đức Tin Nền Tảng • Chúng Tôi Tin", "Foundational Doctrine • We Believe")}
              </p>
              <div className="relative mt-6 aspect-[2/1] overflow-hidden rounded-2xl bg-[#DFD1C1] lg:mt-8 lg:aspect-[5/4]">
                <Image
                  src="/ministry/devotional-bible.jpg"
                  alt=""
                  fill
                  sizes="(min-width: 1280px) 450px, (min-width: 1024px) 40vw, 100vw"
                  className="object-cover object-[50%_46%]"
                />
              </div>
            </div>

            <ul role="list" className="min-w-0 self-start divide-y divide-[#D8C8B5] border-y border-[#D8C8B5]">
              {coreBeliefs.map((belief) => (
                <li key={belief.ref.key} className="py-4 sm:grid sm:grid-cols-[minmax(0,1fr)_9rem] sm:items-baseline sm:gap-6">
                  <p className="text-base leading-relaxed text-slate-800">{belief.text}</p>
                  <p className="mt-1.5 font-scripture text-base italic leading-snug text-burnt-orange sm:mt-0 sm:text-right">
                    {belief.ref}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="about-values" className="mx-auto max-w-7xl px-4 py-10 sm:px-8 sm:py-14">
          <div className="sm:text-center">
            <h2 id="about-values" className="text-3xl font-semibold tracking-tight sm:text-5xl">
              {websiteText("values.label", "Giá Trị Cốt Lõi", "Core Values")}
            </h2>
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-burnt-orange">
              {websiteText("values.heading", "Nguyên Tắc Phục Sự", "Ministry Ethos")}
            </p>
          </div>

          <ul role="list" className="mt-6 grid gap-x-6 gap-y-4 sm:mt-8 sm:auto-rows-fr sm:grid-cols-4 sm:gap-y-5 lg:grid-cols-6 lg:gap-x-8">
            {coreValues.map(({ title, desc, ref }) => (
              <li
                key={ref.key}
                className="flex min-w-0 flex-col border-t border-[#DFD1C1] pt-4 sm:col-span-2 sm:last:col-start-2 lg:[&:nth-child(4)]:col-start-2 lg:last:col-start-4"
              >
                <h3 className="text-xl font-semibold leading-snug">{title}</h3>
                <p className="mt-2 text-base leading-relaxed text-slate-700">{desc}</p>
                <p className="mt-auto pt-2 font-scripture text-base italic text-burnt-orange">{ref}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="about-leadership" className="border-t border-[#E6D9C9] bg-[#F6EFE6]">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-8 sm:py-20">
            <h2 id="about-leadership" className="text-3xl font-semibold tracking-tight sm:text-5xl">
              {websiteText("partners.label", "Chủ Tịch & Đối Tác Mục Vụ", "President & Partners")}
            </h2>
            <p className="mt-3 text-xs font-semibold uppercase leading-relaxed tracking-[0.12em] text-burnt-orange">
              {websiteText("partners.heading", "Những Người Đồng Công Phục Sự", "Co-Laborers for Kingdom Purpose")}
            </p>

            <article className="mt-7 grid overflow-hidden rounded-3xl bg-[#FEFCF8] sm:mt-9 md:grid-cols-[0.82fr_1.18fr]">
              <div className="relative aspect-[4/3] bg-[#EEE6DB] md:aspect-auto md:min-h-80">
                <Image
                  src="/people/sam-president.jpg"
                  alt={bilingual("Chủ Tịch Spiritual Advance Ministry", "President of Spiritual Advance Ministry")}
                  fill
                  sizes="(min-width: 1280px) 500px, (min-width: 768px) 41vw, 100vw"
                  className="object-cover object-[46%_22%]"
                />
              </div>

              <div className="self-center px-6 py-7 sm:p-9 xl:p-12">
                <h3 className="text-2xl font-semibold leading-tight sm:text-3xl">
                  {websiteText("president.organization", "Spiritual Advance Ministry Inc.")}
                </h3>
                <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-burnt-orange">
                  {websiteText("president.role", "Chủ Tịch & Người Sáng Lập", "Founder & President")}
                </p>
                <p className="mt-2 font-scripture text-base italic text-slate-700">
                  {websiteText(
                    "president.subtitle",
                    "Lãnh đạo mục vụ & định hướng khải tượng",
                    "Ministry Leadership & Vision Stewardship",
                  )}
                </p>
                <p className="mt-4 max-w-[64ch] text-base leading-[1.8] text-slate-700">
                  {websiteText(
                    "president.description",
                    "Mang khải tượng dẫn dắt các tín hữu vào mối tương giao sâu nhiệm hơn với Đức Thánh Linh, đồng thời kết nối các Hội thánh, ban giảng huấn và đối tác mục vụ để trang bị tôi tớ Chúa tại Việt Nam và cộng đồng người Việt khắp thế giới.",
                    "Carrying a vision to lead believers into deeper intimacy with the Holy Spirit while connecting churches, faculty, and ministry partners to equip servants of Christ in Vietnam and Vietnamese communities worldwide.",
                  )}
                </p>
                <blockquote className="mt-5 border-t border-[#DFD1C1] pt-4 font-scripture text-lg italic leading-relaxed text-burnt-orange">
                  {websiteText(
                    "president.quote",
                    "“Mọi điều chúng tôi phục vụ đều nương cậy nơi quyền năng và sự dẫn dắt của Đức Thánh Linh.”",
                    "“Everything we serve flows from dependence on the power and guidance of the Holy Spirit.”",
                  )}
                </blockquote>
              </div>
            </article>

            <div className="mt-9 grid gap-x-7 gap-y-9 md:grid-cols-3">
              {ministryPartners.map((partner) => (
                <article key={partner.role.key}>
                  <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-[#EEE6DB]">
                    <Image
                      src={partner.image}
                      alt=""
                      fill
                      sizes="(min-width: 1280px) 390px, (min-width: 768px) 33vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                  <h3 className="mt-4 text-xl font-semibold leading-snug">{partner.role}</h3>
                  <p className="mt-2 text-sm font-semibold leading-relaxed text-burnt-orange">{partner.subtitle}</p>
                  <p className="mt-2 max-w-[64ch] text-base leading-relaxed text-slate-700">{partner.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
