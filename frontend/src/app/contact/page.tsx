"use client";

import React, { useState } from "react";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { FixedWorldMapBackground } from "@/components/fixed-world-map-background";
import { useLanguage } from "@/lib/i18n/language-context";
import { TactileButton } from "@/components/ui/tactile-button";
import { TactileInput } from "@/components/ui/tactile-input";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  MessageSquare,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";

export default function ContactPage() {
  const { bilingual } = useLanguage();

  // Form states
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen flex flex-col relative text-slate-800 bg-transparent">
      <FixedWorldMapBackground />
      <PublicHeader />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-14 space-y-12 sm:space-y-16">
        {/* Breadcrumb Navigation & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F2B277]/40 animate-fade-in text-[#6A2E00]">
          <Breadcrumb
            items={[
              { label: bilingual("Liên Hệ", "Contact") },
            ]}
          />
          <span className="text-xs font-serif text-[#6A2E00] font-semibold hidden sm:inline px-3.5 py-1 rounded-full bg-white/80 backdrop-blur-md border border-[#F2B277]/40 shadow-2xs">
            {bilingual("Dallas Main Campus (Hoa Kỳ) & Văn phòng Việt Nam", "Dallas Main Campus (USA) & Vietnam Office")}
          </span>
        </div>

        {/* ============================================================== */}
        {/* 2. TWO-COLUMN SANCTUARY: Info Directory (Left) + Prayer Form (Right) */}
        {/* ============================================================== */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 text-left items-start">
          {/* CỘT TRÁI (5 cols): Bright Warm Frosted Glass Directory */}
          <div className="lg:col-span-5 rounded-3xl sm:rounded-[40px] bg-white/95 backdrop-blur-xl border border-[#F2B277]/40 p-5 sm:p-8 text-[#2B1200] space-y-6 sm:space-y-7 shadow-xl animate-fade-up">
            <div className="border-b border-[#F2B277]/30 pb-4">
              <span className="text-xs font-bold text-[#6A2E00] uppercase tracking-widest font-serif block">
                {bilingual("Trụ Sở & Kênh Liên Lạc", "Official Presence & Contact")}
              </span>
              <h2 className="font-scripture text-2xl font-bold text-[#6A2E00] mt-1">
                {bilingual("Thông Tin Trực Thuộc", "Ministry Offices")}
              </h2>
            </div>

            <div className="space-y-5 text-xs font-sans">
              {/* Dallas Campus */}
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-full bg-[#FFF5ED] border border-[#F2B277]/40 text-[#D96C00] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-[#6A2E00] block font-serif text-sm">
                    {bilingual("Trụ sở Dallas (USA):", "Dallas Headquarters:")}
                  </span>
                  <span className="text-slate-700">Dallas Main Campus, Texas, United States</span>
                </div>
              </div>

              {/* Vietnam Office */}
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-full bg-[#FFF5ED] border border-[#F2B277]/40 text-[#D96C00] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-[#6A2E00] block font-serif text-sm">
                    {bilingual("Văn phòng kết nối Việt Nam:", "Vietnam Office:")}
                  </span>
                  <span className="text-slate-700">TP. Hồ Chí Minh & mạng lưới mục vụ toàn quốc</span>
                </div>
              </div>

              {/* Hotline */}
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-full bg-[#FFF5ED] border border-[#F2B277]/40 text-[#D96C00] flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-[#6A2E00] block font-serif text-sm">
                    {bilingual("Hotline Mục Vụ:", "Pastoral Care Hotline:")}
                  </span>
                  <span className="text-[#6A2E00] font-mono font-bold">+1 (214) 555-SAM1 / +84 (028) 3888-SAM</span>
                </div>
              </div>

              {/* Email */}
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-full bg-[#FFF5ED] border border-[#F2B277]/40 text-[#D96C00] flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-[#6A2E00] block font-serif text-sm">Email:</span>
                  <a href="mailto:contact@saministry.org" className="text-[#D96C00] font-semibold hover:underline">
                    contact@saministry.org
                  </a>
                </div>
              </div>

              {/* Office Hours */}
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-full bg-[#FFF5ED] border border-[#F2B277]/40 text-[#D96C00] flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-[#6A2E00] block font-serif text-sm">
                    {bilingual("Giờ làm việc & Tương giao:", "Ministry Hours:")}
                  </span>
                  <span className="text-slate-700">Thứ Hai – Thứ Bảy: 8:00 AM – 6:00 PM (CST)</span>
                </div>
              </div>
            </div>

            {/* Cathedral Arched Map Frame */}
            <div className="pt-2">
              <div className="rounded-t-[32px] rounded-b-2xl bg-[#FFF5ED] border border-[#F2B277]/40 overflow-hidden shadow-xs p-5 text-center space-y-2">
                <MapPin className="w-6 h-6 text-[#D96C00] mx-auto" />
                <span className="text-xs font-bold text-[#6A2E00] block font-serif">Spiritual Advance Ministry</span>
                <span className="text-xs text-slate-500 block">Dallas, TX 75201, United States</span>
                <a
                  href="https://maps.google.com/?q=Dallas,Texas"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[#D96C00] font-bold pt-1 hover:underline"
                >
                  <span>{bilingual("Xem trên Google Maps", "Open in Google Maps")}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* CỘT PHẢI (7 cols): Frosted Warm Single Direct Contact Sanctuary */}
          <div className="lg:col-span-7 bg-white/95 backdrop-blur-xl rounded-3xl sm:rounded-[40px] border border-[#F2B277]/40 shadow-xl p-5 sm:p-10 space-y-6 sm:space-y-7 text-[#2B1200] animate-fade-up delay-75">
            {/* Direct Form Header */}
            <div className="border-b border-[#F2B277]/30 pb-4 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-[#6A2E00] uppercase tracking-widest font-serif block">
                  {bilingual("Hộp Thư Trực Tiếp", "Direct Inquiry")}
                </span>
                <h2 className="font-scripture text-2xl font-bold text-[#6A2E00] mt-1">
                  {bilingual("Gửi Tin Nhắn Cho SAM", "Send Us a Message")}
                </h2>
              </div>
              <div className="w-10 h-10 rounded-full bg-[#FFF5ED] border border-[#F2B277]/40 text-[#D96C00] flex items-center justify-center shrink-0">
                <MessageSquare className="w-5 h-5" />
              </div>
            </div>

            {submitted ? (
              <div className="p-8 rounded-3xl bg-[#FFF5ED] border border-[#D96C00]/40 text-center space-y-4 animate-scale-in text-[#2B1200]">
                <div className="w-16 h-16 rounded-full bg-gradient-to-r from-[#D96C00] to-[#9C3F00] text-white mx-auto flex items-center justify-center shadow-lg">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h3 className="font-scripture text-2xl font-bold text-[#6A2E00]">
                  {bilingual("Cảm Tạ Ơn Chúa, Chúng Tôi Đã Nhận Tin Nhắn!", "Message Received! Praise The Lord!")}
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 max-w-md mx-auto leading-relaxed [text-wrap:pretty]">
                  {bilingual(
                    "Ban điều hành SAM sẽ phản hồi qua email hoặc số điện thoại của quý vị trong vòng 24 giờ làm việc.",
                    "Our leadership team will reach out to you via email or phone within 24 business hours."
                  )}
                </p>
                <div className="pt-2">
                  <TactileButton variant="primary" size="md" onClick={() => setSubmitted(false)} className="rounded-full">
                    <span>{bilingual("Gửi Tin Nhắn Khác", "Send Another Message")}</span>
                  </TactileButton>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TactileInput
                    variant="default"
                    label={bilingual("Họ và tên của bạn", "Your Full Name")}
                    placeholder={bilingual("Nguyễn Văn A", "Full Name")}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                  <TactileInput
                    variant="default"
                    label={bilingual("Địa chỉ Email", "Email Address")}
                    type="email"
                    placeholder="email@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TactileInput
                    variant="default"
                    label={bilingual("Số điện thoại (Nhận tin nhắn / Zalo)", "Phone Number")}
                    type="tel"
                    placeholder="+1 (214) ... hoặc 090..."
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                  <TactileInput
                    variant="default"
                    label={bilingual("Tiêu đề tin nhắn", "Subject")}
                    placeholder={bilingual("Tiêu đề liên hệ...", "Subject...")}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                  />
                </div>

                {/* Textarea */}
                <div className="flex flex-col gap-1.5 w-full">
                  <label className="text-xs font-semibold text-[#6A2E00] tracking-wide font-serif">
                    {bilingual("Nội dung tin nhắn:", "Your Message:")}
                  </label>
                  <textarea
                    rows={5}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder={bilingual("Nội dung chi tiết...", "Details...")}
                    className="w-full px-4 py-3 text-xs bg-white text-[#2B1200] rounded-2xl border border-[#F2B277]/50 placeholder:text-slate-500 focus:outline-none focus:border-[#D96C00] focus:ring-1 focus:ring-[#D96C00]/40 min-h-[120px]"
                    required
                  />
                </div>

                {/* Microcopy with stable geometry */}
                <div className="min-h-[24px] flex items-center">
                  <div className="text-[11px] text-slate-600 italic">
                    {bilingual(
                      "Mọi thông tin liên hệ được bảo mật theo tiêu chuẩn an toàn SAM.",
                      "All communication is kept secure and confidential by SAM."
                    )}
                  </div>
                </div>

                <div className="pt-2">
                  <TactileButton variant="primary" size="lg" type="submit" withCross className="w-full rounded-full min-h-[50px] shadow-lg">
                    <span>{bilingual("Gửi Tin Nhắn", "Send Message")}</span>
                  </TactileButton>
                </div>
              </form>
            )}
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
