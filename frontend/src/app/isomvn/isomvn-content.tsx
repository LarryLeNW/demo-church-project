"use client";

import Image from "next/image";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { useWebsitePreview, websiteText } from "@/components/website/website-content-provider";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { FacebookIcon } from "@/components/ui/facebook-icon";

const ISOMVN_FACEBOOK_URL = "https://www.facebook.com/profile.php?id=61569382044232&sk=photos";

export default function IsomVietnamContent() {
  const preview = useWebsitePreview();

  const benefits = [
    websiteText("benefits.1", "Đăng ký học ISOM tiếng Việt dễ dàng", "Access ISOM Vietnamese programs and register for classes more easily"),
    websiteText(
      "benefits.2",
      "Kết nối tạo nên mạng lưới hỗ trợ và cầu thay cho nhau",
      "Build connections with students and class coordinators for mutual support, encouragement, and intercessory prayer",
    ),
    websiteText(
      "benefits.3",
      "Tăng trưởng trong Lời Chúa để trở thành những người lãnh đạo thuộc linh kết quả",
      "Grow in God's Word and be equipped to become spiritually mature and fruitful leaders",
    ),
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#FBF9F5] text-slate-900">
      <PublicHeader inert={preview || undefined} />

      <main className="w-full flex-1">
        <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-8 sm:pt-8">
          <Breadcrumb
            items={[{ label: "ISOM Vietnam" }]}
            className="mb-4 [&_a]:min-h-12 sm:mb-5"
          />

          <header className="grid overflow-hidden rounded-3xl bg-[#212334] text-[#FBF9F5] lg:grid-cols-[1fr_1.05fr]">
            <div className="self-center px-6 py-9 sm:px-10 sm:py-12 xl:px-14 xl:py-14">
              <h1 className="text-[clamp(2.25rem,4.7vw,4.25rem)] font-semibold leading-[1.06] tracking-[-0.035em]">
                {websiteText("hero.title", "ISOM Vietnam")}{" "}
                <span className="mt-2 block text-xl font-medium tracking-normal text-soft-apricot sm:text-2xl">
                  {websiteText("hero.abbreviation", "(ISOMVN)")}
                </span>
              </h1>
              <p className="mt-5 max-w-[56ch] text-base leading-[1.8] text-[#F0EBE6]">
                {websiteText(
                  "hero.description",
                  "ISOMVN là nơi kết nối các sinh viên và cựu sinh viên của Trường Mục Vụ Quốc Tế (International School of Ministry - ISOM), đồng thời kết nối các Hội thánh, trung tâm và lãnh đạo nhằm tạo nên một mạng lưới hỗ trợ việc tổ chức và triển khai chương trình học ISOM bằng tiếng Việt một cách có hệ thống.",
                  "ISOMVN is an initiative that connects current students and alumni of the International School of Ministry (ISOM), while also bringing together churches, ministry centers, and Christian leaders to establish a coordinated support network for organizing and delivering ISOM programs in Vietnamese.",
                )}
              </p>

              <div className="mt-7">
                <a
                  href={ISOMVN_FACEBOOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 max-w-full items-center justify-center gap-2.5 rounded-xl bg-soft-apricot px-4 py-2.5 text-sm font-semibold leading-snug text-[#212334] transition-colors hover:bg-[#F9C99D] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-soft-apricot"
                >
                  <FacebookIcon className="size-4 shrink-0" />
                  <span>{websiteText("hero.facebook", "Facebook ISOM Vietnam", "ISOM Vietnam on Facebook")}</span>
                  <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                </a>
              </div>
            </div>

            <div className="relative aspect-[16/10] bg-slate-800 sm:aspect-[2/1] lg:aspect-auto">
              <Image
                src="/ministry/bible-study-pews.jpg"
                alt=""
                fill
                fetchPriority="high"
                sizes="(min-width: 1280px) 630px, (min-width: 1024px) 52vw, 100vw"
                className="object-cover object-[64%_50%]"
              />
            </div>
          </header>
        </div>

        <section aria-labelledby="isomvn-benefits" className="mx-auto grid max-w-7xl gap-6 px-4 py-12 sm:px-8 sm:py-16 md:grid-cols-[0.75fr_1.25fr] md:gap-10 lg:gap-16 lg:py-20">
          <h2 id="isomvn-benefits" className="max-w-[18ch] text-3xl font-semibold leading-tight tracking-tight lg:text-4xl">
            {websiteText("benefits.heading", "Thông qua ISOMVN, người tham gia sẽ:", "Through ISOMVN, participants can:")}
          </h2>
          <ul role="list" className="divide-y divide-[#DFD1C1] border-y border-[#DFD1C1]">
            {benefits.map((benefit) => (
              <li key={benefit.key} className="flex items-start gap-3 py-4 text-base leading-relaxed text-slate-700 sm:text-lg">
                <CheckCircle2 aria-hidden="true" className="mt-1 size-5 shrink-0 text-burnt-orange" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="isomvn-mission" className="border-t border-[#E6D9C9] bg-[#F3EBE0]">
          <div className="mx-auto grid max-w-7xl gap-7 px-4 py-12 sm:px-8 sm:py-16 md:grid-cols-[0.85fr_1.15fr] md:items-center md:gap-10 lg:gap-16 lg:py-20">
            <div className="md:col-start-2 md:row-start-1">
              <h2 id="isomvn-mission" className="text-3xl font-semibold tracking-tight lg:text-4xl">
                {websiteText("mission.heading", "Mục tiêu:", "Mission:")}
              </h2>
              <p className="mt-4 max-w-[65ch] text-base leading-[1.8] text-slate-700">
                {websiteText(
                  "mission.description",
                  "Nâng cao chất lượng quản lý và học ISOM hướng đến sự biến đổi thuộc linh cho mỗi sinh viên, đồng thời phát triển những người lãnh đạo thuộc linh trong sự dẫn dắt của Chúa Thánh Linh.",
                  "To enhance the quality of ISOMVN management and learning, focusing on spiritual transformation for each student and developing new leaders under the guidance of the Holy Spirit.",
                )}
              </p>
              <blockquote className="mt-5 border-t border-[#D8C8B5] pt-4 font-scripture text-lg italic leading-relaxed text-burnt-orange sm:text-xl">
                {websiteText(
                  "mission.quote",
                  "“Vì sự nhận biết vinh quang Đức Giê-hô-va sẽ đầy dẫy khắp đất như nước đầy tràn biển.” – Ha-ba-cúc 2:14",
                  "“For the earth will be filled with the knowledge of the glory of the Lord as the waters cover the sea.” – Habakkuk 2:14",
                )}
              </blockquote>
            </div>

            <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-[#DFD1C1] md:col-start-1 md:row-start-1 md:aspect-[4/3] lg:aspect-[16/10]">
              <Image
                src="/ministry/biblical-teaching.jpg"
                alt=""
                fill
                sizes="(min-width: 1280px) 490px, (min-width: 768px) 43vw, 100vw"
                className="object-cover object-[50%_43%]"
              />
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
