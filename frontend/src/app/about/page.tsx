import { PublicWebsitePage, type WebsitePageProps } from "@/components/website/public-website-page";
import AboutContent from "./about-content";

export default function AboutPage({ searchParams }: WebsitePageProps) {
  return (
    <PublicWebsitePage page="about" searchParams={searchParams}>
      <AboutContent />
    </PublicWebsitePage>
  );
}
