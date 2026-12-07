import { PublicWebsitePage, type WebsitePageProps } from "@/components/website/public-website-page";
import IsomVietnamContent from "./isomvn-content";

export default function IsomVietnamPage({ searchParams }: WebsitePageProps) {
  return (
    <PublicWebsitePage page="isomvn" searchParams={searchParams}>
      <IsomVietnamContent />
    </PublicWebsitePage>
  );
}
