import type { TemplateDefinition, TemplateCategory } from './types';

// We'll import all templates here. For now, start with blog templates.
// As categories are added, they get registered here.

const templates = new Map<string, TemplateDefinition>();
const byCategory = new Map<TemplateCategory, TemplateDefinition[]>();

export function registerTemplate(template: TemplateDefinition) {
  template.fields = template.fields.map((field) => ({
    ...field,
    defaultValue: template.defaults[field.key],
  }));
  templates.set(template.id, template);
  const list = byCategory.get(template.category) || [];
  list.push(template);
  byCategory.set(template.category, list);
}

export function getTemplate(id: string): TemplateDefinition | undefined {
  return templates.get(id);
}

export function getAllTemplates(): TemplateDefinition[] {
  return Array.from(templates.values());
}

export function getTemplatesByCategory(category: TemplateCategory): TemplateDefinition[] {
  return byCategory.get(category) || [];
}

export function getTemplateCount(): number {
  return templates.size;
}

export function getCategoryCounts(): Record<TemplateCategory, number> {
  const counts = {} as Record<TemplateCategory, number>;
  for (const [cat, list] of byCategory) {
    counts[cat] = list.length;
  }
  return counts;
}

// ──────────────────────────────────────────
// Auto-registration: import all template modules
// ──────────────────────────────────────────

// Blog
import blogMinimalDark from './blog/minimal-dark';
import blogMinimalLight from './blog/minimal-light';
import blogGradientSplit from './blog/gradient-split';
import blogMagazineEditorial from './blog/magazine-editorial';
import blogPhotoOverlay from './blog/photo-overlay';
import blogSidebarAccent from './blog/sidebar-accent';
import blogCodeSnippet from './blog/code-snippet';
import blogNewspaper from './blog/newspaper';
import blogBoldTypography from './blog/bold-typography';
import blogDuotone from './blog/duotone';
import blogGeometric from './blog/geometric';
import blogRetroTerminal from './blog/retro-terminal';
import blogSeriesPart from './blog/series-part';
import blogSummaryCard from './blog/summary-card';
import blogTableOfContents from './blog/table-of-contents';
import blogBenchmark from './blog/benchmark';
import blogUpdatedPost from './blog/updated-post';
import blogBookReview from './blog/book-review';

[
  blogMinimalDark,
  blogMinimalLight,
  blogGradientSplit,
  blogMagazineEditorial,
  blogPhotoOverlay,
  blogSidebarAccent,
  blogCodeSnippet,
  blogNewspaper,
  blogBoldTypography,
  blogDuotone,
  blogGeometric,
  blogRetroTerminal,
  blogSeriesPart,
  blogSummaryCard,
  blogTableOfContents,
  blogBenchmark,
  blogUpdatedPost,
  blogBookReview,
].forEach(registerTemplate);

// Product
import productCenteredHero from './product/centered-hero';
import productSplitScreen from './product/split-screen';
import productGradientWave from './product/gradient-wave';
import productNeonGlow from './product/neon-glow';
import productGlassmorphism from './product/glassmorphism';
import productAppShowcase from './product/app-showcase';
import productFeatureGrid from './product/feature-grid';
import productAnnouncement from './product/announcement';
import productMinimalBadge from './product/minimal-badge';
import productDarkPremium from './product/dark-premium';
import productShortcutTip from './product/shortcut-tip';
import productWaitlist from './product/waitlist';
import productYouAsked from './product/you-asked';
import productSpecSheet from './product/spec-sheet';

[
  productCenteredHero, productSplitScreen, productGradientWave, productNeonGlow,
  productGlassmorphism, productAppShowcase, productFeatureGrid, productAnnouncement,
  productMinimalBadge, productDarkPremium,
  productShortcutTip, productWaitlist, productYouAsked, productSpecSheet,
].forEach(registerTemplate);

// SaaS
import saasDashboardPreview from './saas/dashboard-preview';
import saasPricingHighlight from './saas/pricing-highlight';
import saasMetricShowcase from './saas/metric-showcase';
import saasTestimonialBanner from './saas/testimonial-banner';
import saasComparison from './saas/comparison';
import saasGradientMesh from './saas/gradient-mesh';
import saasCleanCorporate from './saas/clean-corporate';
import saasStartupBold from './saas/startup-bold';
import saasFeatureSpotlight from './saas/feature-spotlight';
import saasSocialProof from './saas/social-proof';
import saasIntegration from './saas/integration';
import saasUptimeStatus from './saas/uptime-status';
import saasApiEndpoint from './saas/api-endpoint';
import saasRoadmap from './saas/roadmap';
import saasMaintenance from './saas/maintenance';
import saasDeprecation from './saas/deprecation';
import saasIncident from './saas/incident';

[
  saasDashboardPreview, saasPricingHighlight, saasMetricShowcase, saasTestimonialBanner,
  saasComparison, saasGradientMesh, saasCleanCorporate, saasStartupBold,
  saasFeatureSpotlight, saasSocialProof,
  saasIntegration,
  saasUptimeStatus,
  saasApiEndpoint,
  saasRoadmap,
  saasMaintenance,
  saasDeprecation,
  saasIncident,
].forEach(registerTemplate);

// GitHub
import githubRepoCard from './github/repo-card';
import githubContributionGraph from './github/contribution-graph';
import githubReadmeHero from './github/readme-hero';
import githubReleaseNotes from './github/release-notes';
import githubLanguageBars from './github/language-bars';
import githubStarsBanner from './github/stars-banner';
import githubTerminalStyle from './github/terminal-style';
import githubCodeWindow from './github/code-window';
import githubMinimalBadge from './github/minimal-badge';
import githubMatrix from './github/matrix';
import githubContributorsWall from './github/contributors-wall';
import githubIssueCard from './github/issue-card';
import githubPullRequest from './github/pull-request';
import githubGoodFirstIssues from './github/good-first-issues';
import githubMilestone from './github/milestone';
import githubSponsorsGoal from './github/sponsors-goal';
import githubSecurityAdvisory from './github/security-advisory';
import githubMaintainersWanted from './github/maintainers-wanted';
import githubPackageCard from './github/package-card';
import githubDiscussion from './github/discussion';

[
  githubRepoCard, githubContributionGraph, githubReadmeHero, githubReleaseNotes,
  githubLanguageBars, githubStarsBanner, githubTerminalStyle, githubCodeWindow,
  githubMinimalBadge, githubMatrix, githubContributorsWall,
  githubIssueCard,
  githubPullRequest,
  githubGoodFirstIssues,
  githubMilestone,
  githubSponsorsGoal,
  githubSecurityAdvisory,
  githubMaintainersWanted,
  githubPackageCard,
  githubDiscussion,
].forEach(registerTemplate);

// Event
import eventConference from './event/conference';
import eventMeetup from './event/meetup';
import eventWebinar from './event/webinar';
import eventWorkshop from './event/workshop';
import eventHackathon from './event/hackathon';
import eventSpeakerSpotlight from './event/speaker-spotlight';
import eventCountdown from './event/countdown';
import eventVenueMap from './event/venue-map';
import eventTicketCta from './event/ticket-cta';
import eventMultiSpeaker from './event/multi-speaker';
import eventAgenda from './event/agenda';
import eventOfficeHours from './event/office-hours';
import eventWinners from './event/winners';
import eventCallForSpeakers from './event/call-for-speakers';
import eventRescheduled from './event/rescheduled';
import eventRecap from './event/recap';
import eventTimeZones from './event/time-zones';

[
  eventConference, eventMeetup, eventWebinar, eventWorkshop, eventHackathon,
  eventSpeakerSpotlight, eventCountdown, eventVenueMap, eventTicketCta, eventMultiSpeaker,
  eventAgenda, eventOfficeHours, eventWinners,
  eventCallForSpeakers,
  eventRescheduled,
  eventRecap,
  eventTimeZones,
].forEach(registerTemplate);

// Podcast
import podcastEpisodeCard from './podcast/episode-card';
import podcastWaveform from './podcast/waveform';
import podcastGuestSpotlight from './podcast/guest-spotlight';
import podcastConversation from './podcast/conversation';
import podcastSeriesBanner from './podcast/series-banner';
import podcastMinimalPlayer from './podcast/minimal-player';
import podcastVideoThumbnail from './podcast/video-thumbnail';
import podcastAudiogram from './podcast/audiogram';
import podcastShowNotes from './podcast/show-notes';
import podcastListenOn from './podcast/listen-on';
import podcastTopEpisodes from './podcast/top-episodes';
import podcastLiveRecording from './podcast/live-recording';
import podcastTranscript from './podcast/transcript';
import podcastChapters from './podcast/chapters';

[
  podcastEpisodeCard, podcastWaveform, podcastGuestSpotlight, podcastConversation, podcastSeriesBanner,
  podcastMinimalPlayer, podcastVideoThumbnail, podcastAudiogram, podcastShowNotes, podcastTopEpisodes,
  podcastListenOn, podcastLiveRecording,
  podcastTranscript,
  podcastChapters,
].forEach(registerTemplate);

// Developer
import developerPortfolioCard from './developer/portfolio-card';
import developerTechStack from './developer/tech-stack';
import developerTerminalBio from './developer/terminal-bio';
import developerGradientProfile from './developer/gradient-profile';
import developerSkillsRadar from './developer/skills-radar';
import developerGithubStyle from './developer/github-style';
import developerResumeHeader from './developer/resume-header';
import developerVscodeTheme from './developer/vscode-theme';
import developerLinkTree from './developer/link-tree';
import developerOpenToWork from './developer/open-to-work';
import developerDayStreak from './developer/day-streak';
import developerNow from './developer/now';
import developerYearReview from './developer/year-review';
import developerBuildInPublic from './developer/build-in-public';

[
  developerPortfolioCard, developerTechStack, developerTerminalBio, developerGradientProfile,
  developerSkillsRadar, developerGithubStyle, developerResumeHeader, developerVscodeTheme,
  developerLinkTree, developerOpenToWork, developerDayStreak,
  developerNow,
  developerYearReview,
  developerBuildInPublic,
].forEach(registerTemplate);

// Newsletter
import newsletterIssueCard from './newsletter/issue-card';
import newsletterDigestBanner from './newsletter/digest-banner';
import newsletterPreviewText from './newsletter/preview-text';
import newsletterEditorial from './newsletter/editorial';
import newsletterCuratedLinks from './newsletter/curated-links';
import newsletterMinimalNumber from './newsletter/minimal-number';
import newsletterNewspaperFold from './newsletter/newspaper-fold';
import newsletterSubscriberCount from './newsletter/subscriber-count';
import newsletterSubscribeCard from './newsletter/subscribe-card';
import newsletterSponsor from './newsletter/sponsor';
import newsletterPoll from './newsletter/poll';
import newsletterWelcome from './newsletter/welcome';
import newsletterMembersOnly from './newsletter/members-only';
import newsletterMailbag from './newsletter/mailbag';

[
  newsletterIssueCard, newsletterDigestBanner, newsletterPreviewText, newsletterEditorial,
  newsletterCuratedLinks, newsletterMinimalNumber, newsletterNewspaperFold, newsletterSubscriberCount,
  newsletterSubscribeCard, newsletterSponsor, newsletterPoll,
  newsletterWelcome, newsletterMembersOnly, newsletterMailbag,
].forEach(registerTemplate);

// Quote
import quoteCenteredSerif from './quote/centered-serif';
import quoteGradientCard from './quote/gradient-card';
import quoteSpeechBubble from './quote/speech-bubble';
import quoteTwitterStyle from './quote/twitter-style';
import quoteBookPage from './quote/book-page';
import quoteBoldHighlight from './quote/bold-highlight';
import quoteMinimalDash from './quote/minimal-dash';
import quotePhotoBackground from './quote/photo-background';
import quoteStickyNote from './quote/sticky-note';
import quoteCodeComment from './quote/code-comment';
import quoteSubtitle from './quote/subtitle';
import quoteArticleExcerpt from './quote/article-excerpt';
import quoteInterview from './quote/interview';
import quoteTwoTakes from './quote/two-takes';

[
  quoteCenteredSerif, quoteGradientCard, quoteSpeechBubble, quoteTwitterStyle,
  quoteBookPage, quoteBoldHighlight, quoteMinimalDash, quotePhotoBackground, quoteStickyNote,
  quoteCodeComment, quoteSubtitle, quoteArticleExcerpt, quoteInterview, quoteTwoTakes,
].forEach(registerTemplate);

// E-commerce
import ecommerceProductCard from './ecommerce/product-card';
import ecommerceSaleBanner from './ecommerce/sale-banner';
import ecommerceCollection from './ecommerce/collection';
import ecommerceReviewHighlight from './ecommerce/review-highlight';
import ecommercePriceDrop from './ecommerce/price-drop';
import ecommerceNewArrival from './ecommerce/new-arrival';
import ecommerceComparisonGrid from './ecommerce/comparison-grid';
import ecommerceBrandStory from './ecommerce/brand-story';
import ecommerceCouponCode from './ecommerce/coupon-code';
import ecommerceBundleDeal from './ecommerce/bundle-deal';
import ecommerceOrderStatus from './ecommerce/order-status';
import ecommerceGiftCard from './ecommerce/gift-card';
import ecommerceBackInStock from './ecommerce/back-in-stock';
import ecommerceRatingBreakdown from './ecommerce/rating-breakdown';
import ecommerceShippingCutoff from './ecommerce/shipping-cutoff';

[
  ecommerceProductCard, ecommerceSaleBanner, ecommerceCollection, ecommerceReviewHighlight,
  ecommercePriceDrop, ecommerceNewArrival, ecommerceComparisonGrid, ecommerceBrandStory,
  ecommerceCouponCode, ecommerceOrderStatus, ecommerceBundleDeal, ecommerceGiftCard,
  ecommerceBackInStock,
  ecommerceRatingBreakdown,
  ecommerceShippingCutoff,
].forEach(registerTemplate);

// Job
import jobListingCard from './job/listing-card';
import jobTechStackRole from './job/tech-stack-role';
import jobRemoteBadge from './job/remote-badge';
import jobCompanyCulture from './job/company-culture';
import jobSalaryHighlight from './job/salary-highlight';
import jobTeamPhoto from './job/team-photo';
import jobStartupHiring from './job/startup-hiring';
import jobDeveloperRole from './job/developer-role';
import jobOpenRoles from './job/open-roles';
import jobInterviewProcess from './job/interview-process';
import jobBenefits from './job/benefits';
import jobInternship from './job/internship';
import jobReferral from './job/referral';
import jobNewHire from './job/new-hire';
import jobRoleBrief from './job/role-brief';

[
  jobListingCard, jobTechStackRole, jobRemoteBadge, jobCompanyCulture,
  jobSalaryHighlight, jobTeamPhoto, jobStartupHiring, jobDeveloperRole,
  jobOpenRoles, jobInterviewProcess, jobBenefits, jobInternship, jobReferral, jobNewHire, jobRoleBrief,
].forEach(registerTemplate);

// Tutorial
import tutorialCourseCard from './tutorial/course-card';
import tutorialStepByStep from './tutorial/step-by-step';
import tutorialVideoLesson from './tutorial/video-lesson';
import tutorialDifficultyBadge from './tutorial/difficulty-badge';
import tutorialPlatformBranded from './tutorial/platform-branded';
import tutorialCodeTutorial from './tutorial/code-tutorial';
import tutorialWorkshopBanner from './tutorial/workshop-banner';
import tutorialCertification from './tutorial/certification';
import tutorialQuizCard from './tutorial/quiz-card';
import tutorialCheatSheet from './tutorial/cheat-sheet';
import tutorialBeforeAfter from './tutorial/before-after';
import tutorialGlossary from './tutorial/glossary';
import tutorialPrerequisites from './tutorial/prerequisites';
import tutorialErrorExplained from './tutorial/error-explained';
import tutorialTil from './tutorial/til';
import tutorialDoDont from './tutorial/do-dont';

[
  tutorialCourseCard, tutorialStepByStep, tutorialVideoLesson, tutorialDifficultyBadge,
  tutorialPlatformBranded, tutorialCodeTutorial, tutorialWorkshopBanner, tutorialCertification,
  tutorialQuizCard, tutorialCheatSheet, tutorialBeforeAfter, tutorialGlossary, tutorialPrerequisites,
  tutorialErrorExplained, tutorialTil, tutorialDoDont,
].forEach(registerTemplate);
