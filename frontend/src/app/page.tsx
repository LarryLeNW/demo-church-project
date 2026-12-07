import { PublicWebsitePage, type WebsitePageProps } from "@/components/website/public-website-page";
import HomeContent from "./home-content";

export default function HomePage({ searchParams }: WebsitePageProps) {
  return (
    <PublicWebsitePage page="home" searchParams={searchParams}>
      <HomeContent />
    </PublicWebsitePage>
  );
}
