import { notFound } from "next/navigation";

import { AdminUsersManager } from "@/components/admin/admin-users-manager";
import { EntityManager } from "@/components/admin/entity-manager";
import { HomepageCategoriesManager } from "@/components/admin/homepage-categories-manager";
import { HomepageContentManager } from "@/components/admin/homepage-content-manager";
import { HomepageFooterManager } from "@/components/admin/homepage-footer-manager";
import { HomepageLimitedOfferManager } from "@/components/admin/homepage-limited-offer-manager";
import { HomepageNewArrivalManager } from "@/components/admin/homepage-new-arrival-manager";
import { HomepageProductManager } from "@/components/admin/homepage-product-manager";
import { HomepageSliderManager } from "@/components/admin/homepage-slider-manager";
import { MediaLibraryPage } from "@/components/admin/media-library-page";
import { MarcafePagesManager } from "@/components/admin/marcafe-pages-manager";
import { NavigationMenuManager } from "@/components/admin/navigation-menu-manager";
import { PageContentEditor } from "@/components/admin/page-content-editor";
import { PageHeroTemplateManager } from "@/components/admin/page-hero-template-manager";
import { ProductRatingsManager } from "@/components/admin/product-ratings-manager";
import { ServicesPageManager } from "@/components/admin/services-page-manager";
import { TrainingEnrollmentRequests } from "@/components/admin/training-enrollment-requests";
import { TrainingImageUploader } from "@/components/admin/training-image-uploader";
import { contentPages } from "@/lib/admin/content-pages";
import { adminPageImageFolders } from "@/lib/admin/page-image-folders";
import { isNavigationMenuKey } from "@/lib/navigation-menu-content";
import { isPageHeroSlug } from "@/lib/cms/page-hero";

export default async function AdminContentPage({
  params,
  searchParams,
}: {
  params: Promise<{ path: string[] }>;
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { path } = await params;
  const route = path.join("/");

  if (route === "users") {
    return <AdminUsersManager />;
  }

  if (route === "homepage/images") {
    return (
      <MediaLibraryPage
        searchParams={searchParams}
        initialFolder="homepage"
      />
    );
  }

  if (route === "marcafe-pages/coffee") {
    return <MarcafePagesManager />;
  }

  if (route === "services") {
    return <ServicesPageManager />;
  }

  if (route === "reviews") {
    return <ProductRatingsManager />;
  }

  if (path[0] === "hero-templates") {
    if (path.length !== 2 || !isPageHeroSlug(path[1])) notFound();
    return <PageHeroTemplateManager key={path[1]} pageSlug={path[1]} />;
  }

  if (path[0] === "page-images") {
    if (path.length !== 2) notFound();
    const page = adminPageImageFolders.find((item) => item.slug === path[1]);
    if (!page) notFound();
    return (
      <MediaLibraryPage
        searchParams={searchParams}
        initialFolder={page.folder}
      />
    );
  }

  if (path[0] === "page-editor") {
    if (path.length !== 2) notFound();
    const page = adminPageImageFolders.find((item) => item.slug === path[1]);
    if (!page) notFound();
    return <PageContentEditor pageSlug={page.slug} pageLabel={page.label} />;
  }

  if (route === "homepage/categories") {
    return <HomepageCategoriesManager />;
  }

  if (route === "homepage/content") {
    return <HomepageContentManager />;
  }

  if (route === "homepage/sliders") {
    return <HomepageSliderManager />;
  }

  if (route === "homepage/footer-details") {
    return <HomepageFooterManager />;
  }

  if (route === "homepage/limited-offer") {
    return <HomepageLimitedOfferManager />;
  }

  if (route === "homepage/packages") {
    return <HomepageProductManager mode="packages" />;
  }

  if (route === "homepage/top-sellers") {
    return <HomepageProductManager mode="top-sellers" />;
  }

  if (route === "homepage/new-arrival") {
    return <HomepageNewArrivalManager />;
  }

  const navigationMenuKey = route.startsWith("navigation/")
    ? route.slice("navigation/".length)
    : "";
  if (isNavigationMenuKey(navigationMenuKey)) {
    return (
      <NavigationMenuManager
        key={navigationMenuKey}
        menuKey={navigationMenuKey}
      />
    );
  }

  const page = contentPages[route];
  if (!page) notFound();

  if (route === "training") {
    return (
      <div className="space-y-6">
        <TrainingEnrollmentRequests />
        <TrainingImageUploader />
        <EntityManager key={route} {...page} />
      </div>
    );
  }

  return <EntityManager key={route} {...page} />;
}
