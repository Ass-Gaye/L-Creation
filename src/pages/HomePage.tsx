import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Award, Expand, MapPin, Scissors } from 'lucide-react';
import { motion } from 'motion/react';
import { useStorefront } from '../context/StorefrontContext.tsx';
import { ImageWithFallback } from '../components/ImageWithFallback.tsx';
import { LightboxModal } from '../components/LightboxModal.tsx';
import { SocialLinks } from '../components/Footer.tsx';
import { formatPhoneDisplay } from '../utils/whatsapp.ts';

const HERO_SPOTLIGHTS = [
  {
    id: 'monogram-blouson',
    index: '01',
    title: 'Monogram Zip Blouson & Wide Trousers',
    category: 'Suits & Formalwear',
    caption: 'Structured ivory zip blouson paired with shirt, tie, and wide-leg metallic statement trousers.',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.01_ea94608b.jpeg',
    alt: 'Man in espresso panelled studio wearing ivory patterned zip jacket over shirt and tie with wide dark brown statement trousers by L Creation',
  },
  {
    id: 'crystal-wrap-suit',
    index: '02',
    title: 'Crystal-Lapel Wrap Suit',
    category: 'Suits & Formalwear',
    caption: 'Tailored black wrap jacket finished with hand-beaded crystal lapels and wide flowing trousers.',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.03.46_9739f3e2.jpeg',
    alt: 'Woman wearing a black crystal-lapel tailored wrap blazer suit by L Creation',
  },
  {
    id: 'gold-shawl-tuxedo',
    index: '03',
    title: 'Gold-Shawl Jacquard Tuxedo',
    category: 'Wedding & Occasion',
    caption: 'Bespoke evening jacquard tuxedo with woven gold shawl lapel and chain-trimmed hems.',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.07_88f5fd8e.jpeg',
    alt: 'Bespoke jacquard tuxedo with gold-mesh shawl lapel by L Creation',
  },
];

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Concept & Design Brief',
    description:
      'Every piece begins with your idea, fabric preference, measurements, and reference inspiration shaped around your personal expression.',
  },
  {
    step: '02',
    title: 'Fabric Selection',
    description:
      'Choosing brocade, velvet, suiting wool, cotton fleece, or hand-sourced textiles suited to the garment structure.',
  },
  {
    step: '03',
    title: 'Cutting & Sewing',
    description:
      'Drafting patterns, cutting, and assembling each panel by hand with careful attention to seams and finishing.',
  },
  {
    step: '04',
    title: 'Refinement & Finishing',
    description:
      'Detailed adjustments, embroidery or trim placement, and final pressing until the garment moves effortlessly.',
  },
];

const MARQUEE_PHRASES = [
  'Bespoke African Tailoring',
  'Contemporary European Silhouettes',
  'Custom Order Requests',
  'Crafted in Mandinari, The Gambia',
  'Brand of the Year 2026',
  'L Creation by Lamin Marega',
];

export function HomePage() {
  const { settings, services, gallery, navigate } = useStorefront();
  const [activeSpotlightIdx, setActiveSpotlightIdx] = useState(0);
  const [activeProcessIdx, setActiveProcessIdx] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const activeSpotlight = HERO_SPOTLIGHTS[activeSpotlightIdx] ?? HERO_SPOTLIGHTS[0];

  // Ensure the signature attached monogram portrait leads Selected Work alongside top featured looks
  const curatedWorks = useMemo(() => {
    const heroPhotoUrl = HERO_SPOTLIGHTS[0].imageUrl;
    const heroFromGallery = gallery.find((g) => g.imageUrl === heroPhotoUrl);
    const featured = gallery.filter((g) => g.isFeatured && g.imageUrl !== heroPhotoUrl);
    const leadItem = heroFromGallery ?? {
      id: 0,
      title: HERO_SPOTLIGHTS[0].title,
      altText: HERO_SPOTLIGHTS[0].alt,
      description: HERO_SPOTLIGHTS[0].caption,
      category: HERO_SPOTLIGHTS[0].category,
      imageUrl: heroPhotoUrl,
      aspectRatio: 'portrait',
      isFeatured: true,
      isPublished: true,
      displayOrder: 0,
    };
    return [leadItem, ...featured].slice(0, 5);
  }, [gallery]);

  const archivePreview = useMemo(() => {
    const usedIds = new Set(curatedWorks.map((i) => i.id));
    const remaining = gallery.filter((g) => !usedIds.has(g.id));
    return (remaining.length >= 4 ? remaining : gallery).slice(0, 4);
  }, [gallery, curatedWorks]);

  const lightboxItems = useMemo(() => [...curatedWorks, ...archivePreview], [curatedWorks, archivePreview]);

  const phoneDisplay = settings
    ? formatPhoneDisplay(settings.phoneCountryCode, settings.phoneNumber)
    : '877498438';

  return (
    <div>
      {/* 1. Dramatic Espresso-Obsidian Split Fashion Hero */}
      <section className="bg-[#161311] text-[#F5F1E9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-8 pb-12 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Editorial Hierarchy */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-6 flex flex-col justify-between space-y-8 py-2"
            >
              <div className="space-y-6">
                <div className="flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-[#B69A68]">
                  <span>Mandinari, The Gambia</span>
                  <span aria-hidden="true">·</span>
                  <span>Established 2020</span>
                </div>

                <h1 className="font-serif text-4xl sm:text-5xl lg:text-[4.15rem] font-medium leading-[1.03] tracking-[-0.015em] text-[#F5F1E9] max-w-xl">
                  {settings?.heroHeadline || 'Fashion. Identity. Craftsmanship.'}
                </h1>

                <p className="text-base sm:text-lg leading-relaxed text-[#F5F1E9]/80 max-w-xl">
                  {settings?.heroSubheadline ||
                    'Distinctive designs, thoughtful craftsmanship and custom-made fashion inspired by individuality.'}
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <a
                    href="/request"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/request');
                    }}
                    className="inline-flex items-center gap-2.5 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#B69A68] text-[#171717] hover:bg-[#F5F1E9] whitespace-nowrap shrink-0"
                  >
                    <span>Start Your Order</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <a
                    href="/collections"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/collections');
                    }}
                    className="inline-flex items-center gap-2 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] border border-white/25 text-[#F5F1E9] hover:border-[#B69A68] hover:text-[#B69A68] whitespace-nowrap shrink-0"
                  >
                    <span>Explore Our Creations</span>
                  </a>
                </div>
              </div>

              {/* Interactive Runway Spotlight Switcher */}
              <div className="pt-8 border-t border-white/12 space-y-3">
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.16em] text-[#B9AA98]">
                  <span>Featured Runway Looks</span>
                  <span className="tabular-nums text-[#B69A68]">
                    {activeSpotlight.index} / 0{HERO_SPOTLIGHTS.length}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {HERO_SPOTLIGHTS.map((item, idx) => {
                    const active = idx === activeSpotlightIdx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveSpotlightIdx(idx)}
                        className={`group text-left border transition-colors p-2 flex items-center gap-2.5 ${
                          active
                            ? 'border-[#B69A68] bg-white/[0.06]'
                            : 'border-white/12 hover:border-white/35'
                        }`}
                      >
                        <div className="w-10 h-12 shrink-0 overflow-hidden bg-black">
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] uppercase tracking-[0.14em] text-[#B69A68] tabular-nums">
                            {item.index}
                          </p>
                          <p className="text-xs font-medium text-[#F5F1E9] truncate">
                            {item.title}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>

            {/* Right Dominant Runway Portrait Showcase */}
            <div className="lg:col-span-6 relative min-h-[460px] sm:min-h-[560px] lg:min-h-[640px] overflow-hidden border border-white/12 bg-[#231A15]">
              <ImageWithFallback
                key={activeSpotlight.id}
                src={activeSpotlight.imageUrl}
                alt={activeSpotlight.alt}
                loading="eager"
                className="w-full h-full object-cover object-top transition-opacity duration-300"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none"
              />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1.5 max-w-md">
                  <p className="text-xs uppercase tracking-[0.16em] text-[#B69A68] font-semibold">
                    {activeSpotlight.category}
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#F5F1E9] leading-tight">
                    {activeSpotlight.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#F5F1E9]/80 leading-relaxed">
                    {activeSpotlight.caption}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/request?reference=${encodeURIComponent(activeSpotlight.title)}`)
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#F5F1E9] text-[#171717] hover:bg-[#B69A68] whitespace-nowrap shrink-0 self-start sm:self-end"
                >
                  <span>Request This Look</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Atelier Proof Strip Directly Below Hero Split */}
        <div className="border-t border-white/12 bg-[#1D1916]">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/12">
            <div className="py-5 pr-4 lg:pr-6">
              <p className="text-[11px] uppercase tracking-[0.15em] text-[#B69A68]">
                Recognition
              </p>
              <p className="font-serif text-lg sm:text-xl text-[#F5F1E9] mt-1">
                Brand of the Year 2026
              </p>
              <p className="text-xs text-[#F5F1E9]/60 mt-0.5">Gambia Fashion Awards</p>
            </div>
            <div className="py-5 pl-4 lg:px-6">
              <p className="text-[11px] uppercase tracking-[0.15em] text-[#B69A68]">
                Founder &amp; House
              </p>
              <p className="font-serif text-lg sm:text-xl text-[#F5F1E9] mt-1">
                Lamin Marega · Est. 2020
              </p>
              <p className="text-xs text-[#F5F1E9]/60 mt-0.5">Independent Fashion Label</p>
            </div>
            <div className="py-5 pr-4 lg:px-6">
              <p className="text-[11px] uppercase tracking-[0.15em] text-[#B69A68]">
                Craftsmanship
              </p>
              <p className="font-serif text-lg sm:text-xl text-[#F5F1E9] mt-1">
                African &amp; European Fusion
              </p>
              <p className="text-xs text-[#F5F1E9]/60 mt-0.5">Cut &amp; tailored by hand</p>
            </div>
            <div className="py-5 pl-4 lg:pl-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.15em] text-[#B69A68]">
                  Atelier Base
                </p>
                <p className="font-serif text-lg sm:text-xl text-[#F5F1E9] mt-1">
                  Mandinari, The Gambia
                </p>
                <p className="text-xs text-[#F5F1E9]/60 mt-0.5">Bespoke Made-to-Order</p>
              </div>
              <div className="hidden sm:flex items-center gap-1" aria-hidden="true">
                <span className="h-5 w-1 bg-[#CE1126]" />
                <span className="h-5 w-1 bg-[#0C1C8C]" />
                <span className="h-5 w-1 bg-[#3A7728]" />
              </div>
            </div>
          </div>
        </div>

        {/* Animated Editorial Marquee Divider */}
        <div
          aria-hidden="true"
          className="bg-[#B69A68] text-[#171717] py-2.5 overflow-hidden border-y border-[#171717]/15"
        >
          <div className="animate-atelier-marquee text-xs font-semibold uppercase tracking-[0.18em] whitespace-nowrap">
            {[...MARQUEE_PHRASES, ...MARQUEE_PHRASES].map((phrase, idx) => (
              <span key={idx} className="inline-flex items-center">
                <span className="px-5">{phrase}</span>
                <span className="text-[#171717]/45">·</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Featured Editorial Bento Showcase */}
      <section className="py-16 lg:py-24 border-b border-[#171717]/10 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-[#171717]/10">
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-[0.18em] text-[#B69A68] font-semibold">
                Selected Work
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
                Crafted in Mandinari, Worn with Presence
              </h2>
            </div>
            <a
              href="/collections"
              onClick={(e) => {
                e.preventDefault();
                navigate('/collections');
              }}
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#171717] hover:text-[#B69A68] whitespace-nowrap shrink-0"
            >
              <span>View All Collections</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-10">
            {/* Lead Tall Editorial Feature */}
            {curatedWorks[0] && (
              <article className="lg:col-span-6 group flex flex-col">
                <button
                  type="button"
                  onClick={() => setLightboxIndex(0)}
                  className="relative h-full min-h-[440px] lg:min-h-[620px] overflow-hidden bg-[#171717] text-left focus-visible:outline-2 focus-visible:outline-[#B69A68]"
                >
                  <ImageWithFallback
                    src={curatedWorks[0].imageUrl}
                    alt={curatedWorks[0].altText}
                    className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent"
                  />
                  <span className="absolute top-4 right-4 w-9 h-9 bg-white/90 text-[#171717] inline-flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Expand className="w-4 h-4" />
                  </span>
                  <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 space-y-2 text-[#F5F1E9]">
                    <p className="text-xs uppercase tracking-[0.16em] text-[#B69A68]">
                      {curatedWorks[0].category}
                    </p>
                    <h3 className="font-serif text-2xl sm:text-3xl font-medium">
                      {curatedWorks[0].title}
                    </h3>
                    {curatedWorks[0].description && (
                      <p className="text-sm text-[#F5F1E9]/80 max-w-md line-clamp-2">
                        {curatedWorks[0].description}
                      </p>
                    )}
                  </div>
                </button>
              </article>
            )}

            {/* 4 Supporting Lookbook Frames */}
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {curatedWorks.slice(1, 5).map((item, idx) => (
                <article key={item.id} className="group flex flex-col">
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(idx + 1)}
                    className="relative aspect-[3/4] overflow-hidden bg-[#F5F1E9] text-left focus-visible:outline-2 focus-visible:outline-[#B69A68]"
                  >
                    <ImageWithFallback
                      src={item.imageUrl}
                      alt={item.altText}
                      className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <span className="absolute top-3 right-3 w-8 h-8 bg-white/90 text-[#171717] inline-flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Expand className="w-3.5 h-3.5" />
                    </span>
                  </button>
                  <div className="pt-3.5 space-y-1">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#171717]/55">
                      {item.category}
                    </p>
                    <h3 className="font-serif text-xl font-medium text-[#171717] group-hover:text-[#B69A68] transition-colors">
                      {item.title}
                    </h3>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Visual Services Showcase */}
      <section className="py-16 lg:py-24 border-b border-[#171717]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs uppercase tracking-[0.18em] text-[#B69A68] font-semibold">
                Tailoring &amp; Design Services
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
                Six Bespoke Disciplines
              </h2>
            </div>
            <div className="lg:col-span-7 flex flex-col justify-end space-y-4">
              <p className="text-base leading-relaxed text-[#171717]/75 max-w-2xl">
                Every commission is quoted individually based on your design complexity, selected
                textiles, and measurements. Submit a custom order request to receive a personalized
                quotation from our studio.
              </p>
              <div>
                <a
                  href="/services"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/services');
                  }}
                  className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#171717] hover:text-[#B69A68] whitespace-nowrap shrink-0"
                >
                  <span>Explore All Services</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((svc, idx) => (
              <article
                key={svc.id}
                className="group bg-white border border-[#171717]/12 flex flex-col justify-between overflow-hidden"
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden bg-[#171717]">
                    <ImageWithFallback
                      src={svc.coverImageUrl}
                      alt={svc.title}
                      className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-6 sm:p-7 space-y-3">
                    <div className="flex items-center justify-between text-xs uppercase tracking-[0.16em] text-[#171717]/55 tabular-nums">
                      <span>{String(idx + 1).padStart(2, '0')}</span>
                      <span>Custom Quote</span>
                    </div>
                    <h3 className="font-serif text-2xl font-medium text-[#171717]">{svc.title}</h3>
                    <p className="text-sm leading-relaxed text-[#171717]/75">
                      {svc.shortDescription}
                    </p>
                  </div>
                </div>
                <div className="px-6 sm:px-7 pb-6 pt-2">
                  <a
                    href={`/request?service=${encodeURIComponent(svc.slug)}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/request?service=${encodeURIComponent(svc.slug)}`);
                    }}
                    className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#171717] hover:text-[#B69A68] whitespace-nowrap shrink-0"
                  >
                    <span>Request a Quote</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Founder Introduction & Brand of the Year 2026 */}
      <section className="py-16 lg:py-24 bg-[#171717] text-[#F5F1E9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 grid grid-cols-12 gap-4 items-stretch">
              <div className="col-span-7 aspect-[3/4] overflow-hidden bg-black">
                <ImageWithFallback
                  src="/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.03.43_b6e74455.jpeg"
                  alt="Emerald velvet moto jacket on fitting mannequin inside L Creation atelier"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="col-span-5 flex flex-col gap-4">
                <div className="flex-1 overflow-hidden bg-black">
                  <ImageWithFallback
                    src="/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.16_9be2e98f.jpeg"
                    alt="L Creation studio garment rack, certificates, and Gambia Flag tracksuit"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="flex-1 overflow-hidden bg-black">
                  <ImageWithFallback
                    src="/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.14_daffe27a.jpeg"
                    alt="Model holding the flag of The Gambia in L Creation outerwear"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#B69A68]">
                <Award className="w-4 h-4" />
                <span>Brand of the Year 2026 · Gambia Fashion Awards</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-5xl font-medium leading-[1.1] text-[#F5F1E9]">
                From an Apprentice’s Bench to Gambian Fashion Recognition
              </h2>
              <div className="space-y-4 text-base leading-relaxed text-[#F5F1E9]/80">
                <p>
                  Lamin Marega’s relationship with fabric began around age eight in his uncle’s
                  tailoring shop. When financial hardship forced him out of school at sixteen, he
                  committed to mastering traditional African tailoring through apprenticeship before
                  exploring contemporary European silhouettes and reworked garments.
                </p>
                <p>
                  Established in 2020, L Creation continues to grow in Mandinari despite limited
                  equipment and resources—guided by a long-term ambition to open a fashion and
                  skills development centre for young people seeking opportunity.
                </p>
              </div>
              <div className="pt-2">
                <a
                  href="/about"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/about');
                  }}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] border border-[#B69A68] text-[#B69A68] hover:bg-[#B69A68] hover:text-[#171717] whitespace-nowrap shrink-0"
                >
                  <span>Read the Founder’s Story</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Interactive Creative Process Section */}
      <section className="py-16 lg:py-24 border-b border-[#171717]/10 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-6">
              <p className="text-xs uppercase tracking-[0.18em] text-[#B69A68] font-semibold">
                Creative Process
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
                From First Sketch to Final Stitch
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#171717]/75">
                Each garment is built deliberately—moving from concept and textile selection to
                pattern cutting, hand assembly, and detailed refinement.
              </p>
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="aspect-[3/4] overflow-hidden bg-[#F5F1E9]">
                  <ImageWithFallback
                    src="/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.16__1__be416359.jpeg"
                    alt="L Creation finishing detail and Gambian flag neck tag on mannequin"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="aspect-[3/4] overflow-hidden bg-[#F5F1E9]">
                  <ImageWithFallback
                    src="/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.16__2__772dbd08.jpeg"
                    alt="Layered collar construction on L Creation atelier mannequin"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 divide-y divide-[#171717]/12 border-t border-b border-[#171717]/12">
              {PROCESS_STEPS.map((item, idx) => {
                const active = activeProcessIdx === idx;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveProcessIdx(idx)}
                    onMouseEnter={() => setActiveProcessIdx(idx)}
                    className={`w-full text-left py-7 px-4 transition-colors flex flex-col sm:flex-row sm:items-baseline gap-4 sm:gap-8 ${
                      active ? 'bg-[#F5F1E9]/70' : 'hover:bg-[#F5F1E9]/35'
                    }`}
                  >
                    <span
                      className={`font-serif text-3xl tabular-nums shrink-0 transition-colors ${
                        active ? 'text-[#171717] font-semibold' : 'text-[#B69A68]'
                      }`}
                    >
                      {item.step}
                    </span>
                    <div className="space-y-1.5">
                      <h3 className="font-serif text-2xl font-medium text-[#171717]">
                        {item.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[#171717]/75">
                        {item.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Selected Gallery Preview & Custom Order Callout */}
      <section className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.18em] text-[#B69A68] font-semibold">
                Archive &amp; Gallery
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
                Recent Looks from the Studio
              </h2>
            </div>
            <a
              href="/gallery"
              onClick={(e) => {
                e.preventDefault();
                navigate('/gallery');
              }}
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#171717] hover:text-[#B69A68] whitespace-nowrap shrink-0"
            >
              <span>Open Full Gallery ({gallery.length})</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {archivePreview.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxIndex(curatedWorks.length + idx)}
                className="group relative aspect-[3/4] overflow-hidden bg-white text-left focus-visible:outline-2 focus-visible:outline-[#B69A68]"
              >
                <ImageWithFallback
                  src={item.imageUrl}
                  alt={item.altText}
                  className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#B69A68]">
                    {item.category}
                  </p>
                  <p className="font-serif text-lg text-white leading-tight">{item.title}</p>
                </div>
              </button>
            ))}
          </div>

          {/* Custom Order Request & Mandinari Contact Callout */}
          <div className="border border-[#171717]/15 bg-white p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#B69A68] font-semibold">
                <Scissors className="w-4 h-4" />
                <span>Bespoke Commissions &amp; Personalized Quotations</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
                Begin Your Next Garment with L Creation
              </h2>
              <p className="text-sm sm:text-base text-[#171717]/75 max-w-2xl">
                Share your custom garment specifications, measurements, and design references online.
                Every request is reviewed directly by Lamin Marega before preparing a personalized
                quotation.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <a
                  href="/request"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/request');
                  }}
                  className="inline-flex items-center gap-2 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717] whitespace-nowrap shrink-0"
                >
                  <span>Submit Order Request</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="/contact"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/contact');
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] border border-[#171717]/25 hover:border-[#171717] whitespace-nowrap shrink-0"
                >
                  <span>Contact Studio</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 lg:border-l lg:border-[#171717]/10 lg:pl-8 space-y-4 text-sm text-[#171717]/80">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 mt-0.5 text-[#B69A68] shrink-0" />
                <span>{settings?.locationLabel || 'Mandinari, The Gambia'}</span>
              </p>
              <p>
                <span className="text-[#171717]/55">Email: </span>
                <a
                  href={`mailto:${settings?.email || 'laminmarega28@gmail.com'}`}
                  className="hover:text-[#B69A68]"
                >
                  {settings?.email || 'laminmarega28@gmail.com'}
                </a>
              </p>
              <p className="tabular-nums">
                <span className="text-[#171717]/55">Phone: </span>
                <span>{phoneDisplay}</span>
              </p>
              {settings?.mapsUrl && (
                <a
                  href={settings.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#B69A68] hover:underline"
                >
                  <span>View Mandinari Area on Google Maps</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              )}
              <div className="pt-2">
                <SocialLinks />
              </div>
            </div>
          </div>
        </div>
      </section>

      <LightboxModal
        items={lightboxItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
        onRequestDesign={(item) =>
          navigate(`/request?reference=${encodeURIComponent(item.title)}`)
        }
      />
    </div>
  );
}
