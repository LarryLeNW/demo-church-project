"use client";

import React, { useState } from "react";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { useLanguage } from "@/lib/i18n/language-context";
import { TactileButton } from "@/components/ui/tactile-button";
import { TactileInput } from "@/components/ui/tactile-input";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Building2, Mail, MessageSquare, CheckCircle2 } from "lucide-react";
import { FacebookIcon } from "@/components/ui/facebook-icon";
import { SAM_EMAIL, SAM_FACEBOOK_NAME, SAM_LEGAL_NAME } from "@/lib/sam-contact";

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
    <div className="min-h-screen flex flex-col relative text-slate-800 bg-[#FBF9F5]">
      <PublicHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-8 pt-5 sm:px-8 sm:pb-14 sm:pt-8">
        <Breadcrumb
          items={[{ label: bilingual("Liên Hệ", "Contact") }]}
          className="mb-4 [&_a]:min-h-12 sm:mb-5"
        />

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
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-full bg-[#FFF5ED] border border-[#F2B277]/40 text-[#D96C00] flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-[#6A2E00] block font-serif text-sm">
                    {bilingual("Tổ chức:", "Organization:")}
                  </span>
                  <span className="text-slate-700">{SAM_LEGAL_NAME}</span>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-full bg-[#FFF5ED] border border-[#F2B277]/40 text-[#D96C00] flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-[#6A2E00] block font-serif text-sm">Email:</span>
                  <a href={`mailto:${SAM_EMAIL}`} className="text-[#D96C00] font-semibold hover:underline break-all">
                    {SAM_EMAIL}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-full bg-[#FFF5ED] border border-[#F2B277]/40 text-[#D96C00] flex items-center justify-center shrink-0">
                  <FacebookIcon className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-[#6A2E00] block font-serif text-sm">Facebook:</span>
                  <span className="text-slate-700">{SAM_FACEBOOK_NAME}</span>
                </div>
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
