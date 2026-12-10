/**
 * FLOW LINES Modular Content Management System (CMS) Types
 */

export type ModuleId =
  | 'header_hero'
  | 'cinematic_slider'
  | 'ticker_marquee'
  | 'about_directorial'
  | 'services_carousel'
  | 'testimonials_carousel'
  | 'brand_partners'
  | 'featured_promotions'
  | 'blog_feed'
  | 'faq_accordion'
  | 'contact_omnichannel'
  | 'footer_module';

export interface HeaderHeroSettings {
  logoUrl: string;
  facilityNameEn: string;
  facilityNameAr: string;
  sloganEn: string;
  sloganAr: string;
  mainTitleEn: string;
  mainTitleAr: string;
  subtitleEn: string;
  subtitleAr: string;
  bgImageUrl: string;
  recommendedDimensions: string;
  enableCollapsingOnScroll: boolean;
}

export interface CinematicSlide {
  id: string;
  titleEn: string;
  titleAr: string;
  subtitleEn: string;
  subtitleAr: string;
  bgImageUrl: string;
  ctaTextEn: string;
  ctaTextAr: string;
  ctaLink: string;
  aiPrompt?: string;
}

export interface CinematicSliderSettings {
  aspectRatio: 'mobile_vertical' | 'standard_16_9' | 'responsive';
  autoplayDurationMs: number;
  slides: CinematicSlide[];
}

export interface TickerItem {
  id: string;
  textEn: string;
  textAr: string;
  category: 'news' | 'special_offer' | 'announcement' | 'marketing' | 'general';
  link?: string;
}

export interface TickerMarqueeSettings {
  speedSeconds: number;
  direction: 'rtl' | 'ltr';
  items: TickerItem[];
}

export interface DirectorialAccordionItem {
  id: string;
  titleEn: string;
  titleAr: string;
  contentEn: string;
  contentAr: string;
}

export interface AboutDirectorialSettings {
  headingEn: string;
  headingAr: string;
  directorNameEn: string;
  directorNameAr: string;
  directorTitleEn: string;
  directorTitleAr: string;
  directorPhotoUrl: string;
  directorStatementEn: string;
  directorStatementAr: string;
  profilePdfUrl: string;
  accordionItems: DirectorialAccordionItem[];
}

export interface ServicesCarouselSettings {
  headingEn: string;
  headingAr: string;
  subheadingEn: string;
  subheadingAr: string;
  showCustomServiceCard: boolean;
  customServiceTitleEn: string;
  customServiceTitleAr: string;
  customServiceDescEn: string;
  customServiceDescAr: string;
}

export interface TestimonialItem {
  id: string;
  clientName: string;
  clientRole: string;
  clientCompany?: string;
  clientPhotoUrl?: string;
  rating: number; // 1 to 5
  commentEn: string;
  commentAr: string;
  status: 'approved' | 'pending' | 'rejected';
  createdAt: string;
}

export interface TestimonialsSettings {
  headingEn: string;
  headingAr: string;
  subheadingEn: string;
  subheadingAr: string;
  displayStyle: 'rating_photo_text' | 'photo_name_text' | 'name_text_only' | 'stars_only';
  allowPublicSubmissions: boolean;
  items: TestimonialItem[];
}

export interface BrandPartnerItem {
  id: string;
  name: string;
  logoUrl: string;
  rating?: number;
  subtitle?: string;
  websiteUrl?: string;
}

export interface BrandPartnersSettings {
  headingEn: string;
  headingAr: string;
  colorMode: 'color' | 'grayscale';
  cardStyle: 'logo_only' | 'logo_with_name' | 'logo_with_rating' | 'logo_with_text_and_rating';
  autoScrollSpeed: number;
  partners: BrandPartnerItem[];
}

export interface PromotionItem {
  id: string;
  titleEn: string;
  titleAr: string;
  subtitleEn: string;
  subtitleAr: string;
  bgImageUrl: string;
  ctaTextEn: string;
  ctaTextAr: string;
  ctaLink: string;
  badgeEn?: string;
  badgeAr?: string;
}

export interface FeaturedPromotionsSettings {
  headingEn: string;
  headingAr: string;
  layoutMode: 'carousel' | 'quad_grid' | 'double_horizontal' | 'double_vertical' | 'triple_split';
  items: PromotionItem[];
}

export interface BlogPostItem {
  id: string;
  titleEn: string;
  titleAr: string;
  category: 'supply' | 'logistics' | 'energy' | 'cold_chain' | 'procurement';
  author: string;
  publishDate: string;
  readTimeMinutes: number;
  imageUrl: string;
  summaryEn: string;
  summaryAr: string;
  contentEn: string;
  contentAr: string;
  featured?: boolean;
}

export interface BlogFeedSettings {
  headingEn: string;
  headingAr: string;
  subheadingEn: string;
  subheadingAr: string;
  displayLimit: number; // 5 or 10
  layoutStyle: 'carousel' | 'grid';
  showCategoryFilters: boolean;
  posts: BlogPostItem[];
}

export interface FaqItem {
  id: string;
  category: 'procurement' | 'logistics' | 'quality' | 'general';
  questionEn: string;
  questionAr: string;
  answerEn: string;
  answerAr: string;
}

export interface FaqSettings {
  headingEn: string;
  headingAr: string;
  subheadingEn: string;
  subheadingAr: string;
  items: FaqItem[];
}

export interface ContactMessageRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  serviceInterest?: string;
  status: 'new' | 'reviewed' | 'resolved';
  createdAt: string;
}

export interface ContactOmnichannelSettings {
  headingEn: string;
  headingAr: string;
  subheadingEn: string;
  subheadingAr: string;
  whatsappNumber: string;
  whatsappMessage: string;
  messengerUsername: string;
  directPhone: string;
  officialEmail: string;
  liveChatEnabled: boolean;
  bgImageUrl?: string;
}

export interface FooterModuleSettings {
  logoUrl: string;
  facilityNameEn: string;
  facilityNameAr: string;
  sloganEn: string;
  sloganAr: string;
  descriptionEn: string;
  descriptionAr: string;
  phone: string;
  generalEmail: string;
  procurementEmail: string;
  websiteUrl: string;
  headquartersAddressEn: string;
  headquartersAddressAr: string;
  branches: { cityEn: string; cityAr: string; countryEn: string; countryAr: string }[];
  socialLinks: {
    tiktok?: string;
    facebook?: string;
    youtube?: string;
    instagram?: string;
    whatsappChannel?: string;
    telegram?: string;
    snapchat?: string;
  };
  copyrightTextEn: string;
  copyrightTextAr: string;
  poweredByTextEn: string;
  poweredByTextAr: string;
}

export interface HomeModuleDefinition {
  id: ModuleId;
  nameEn: string;
  nameAr: string;
  enabled: boolean;
  order: number;
  settings:
    | HeaderHeroSettings
    | CinematicSliderSettings
    | TickerMarqueeSettings
    | AboutDirectorialSettings
    | ServicesCarouselSettings
    | TestimonialsSettings
    | BrandPartnersSettings
    | FeaturedPromotionsSettings
    | BlogFeedSettings
    | FaqSettings
    | ContactOmnichannelSettings
    | FooterModuleSettings;
}

export interface HomeModulesRegistry {
  header_hero: HeaderHeroSettings;
  cinematic_slider: CinematicSliderSettings;
  ticker_marquee: TickerMarqueeSettings;
  about_directorial: AboutDirectorialSettings;
  services_carousel: ServicesCarouselSettings;
  testimonials_carousel: TestimonialsSettings;
  brand_partners: BrandPartnersSettings;
  featured_promotions: FeaturedPromotionsSettings;
  blog_feed: BlogFeedSettings;
  faq_accordion: FaqSettings;
  contact_omnichannel: ContactOmnichannelSettings;
  footer_module: FooterModuleSettings;
  modulesOrder: { id: ModuleId; enabled: boolean; order: number }[];
}
