import React from 'react';
import { ArrowRight, Award } from 'lucide-react';
import { useStorefront } from '../context/StorefrontContext.tsx';
import { ImageWithFallback } from '../components/ImageWithFallback.tsx';

const TIMELINE = [
  {
    period: 'Age 8',
    title: 'First Fabric Experiments',
    text: 'Lamin Marega’s interest in fashion began around age eight, spending hours experimenting with leftover fabrics in his uncle’s tailoring shop.',
  },
  {
    period: 'Age 16',
    title: 'Apprenticeship in Traditional Tailoring',
    text: 'When financial difficulties forced him to leave school at sixteen, Lamin turned fully to craftsmanship—entering an apprenticeship in another uncle’s shop where he learned traditional African tailoring.',
  },
  {
    period: '2020',
    title: 'Founding L Creation',
    text: 'Establishing L Creation in Mandinari, The Gambia, Lamin began uniting traditional African garment mastery with contemporary European-inspired cuts and reworked silhouettes.',
  },
  {
    period: '2026',
    title: 'Brand of the Year — Gambia Fashion Awards',
    text: 'L Creation was honoured as Brand of the Year at the 2026 Gambia Fashion Awards—recognizing persistence, originality, and disciplined finishing.',
  },
  {
    period: 'Looking Ahead',
    title: 'Fashion & Skills Development Centre',
    text: 'Lamin’s long-term ambition is to establish a dedicated fashion and skills development centre where young people, especially those with limited opportunities, can learn tailoring and build creative livelihoods.',
  },
];

export function AboutPage() {
  const { navigate } = useStorefront();

  return (
    <div className="pb-20">
      {/* Header */}
      <section className="border-b border-[#171717]/10 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs uppercase tracking-[0.2em] text-[#B69A68] font-semibold">
              The Brand Story
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.06] text-[#171717]">
              Crafted Through Persistence. Guided by Purpose.
            </h1>
            <p className="text-base sm:text-lg leading-relaxed text-[#171717]/80">
              Founded in 2020 by Gambian fashion designer Lamin Marega, L Creation stands for more
              than clothing—it embodies creativity, discipline, opportunity, and the determination
              to build something lasting from Mandinari, The Gambia.
            </p>
          </div>
          <div className="lg:col-span-6 grid grid-cols-12 gap-4">
            <div className="col-span-7 aspect-[3/4] overflow-hidden bg-white">
              <ImageWithFallback
                src="/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.03.43_b6e74455.jpeg"
                alt="Emerald velvet custom jacket inside Lamin Marega's Mandinari tailoring workshop"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="col-span-5 aspect-[3/4] overflow-hidden bg-white">
              <ImageWithFallback
                src="/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.54_6b5b836b.jpeg"
                alt="L Creation garments photographed beneath framed recognition certificates and the Gambian flag"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Narrative Timeline */}
      <section className="py-16 lg:py-24 bg-white border-b border-[#171717]/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-8">
          <div className="space-y-3 pb-12">
            <p className="text-xs uppercase tracking-[0.18em] text-[#B69A68] font-semibold">
              Journey
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
              Lamin Marega &amp; L Creation
            </h2>
          </div>

          <div className="divide-y divide-[#171717]/12 border-t border-b border-[#171717]/12">
            {TIMELINE.map((entry) => (
              <div
                key={entry.period}
                className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-baseline"
              >
                <p className="md:col-span-3 font-serif text-2xl font-medium text-[#B69A68]">
                  {entry.period}
                </p>
                <div className="md:col-span-9 space-y-2">
                  <h3 className="font-serif text-2xl font-medium text-[#171717]">{entry.title}</h3>
                  <p className="text-sm sm:text-base leading-relaxed text-[#171717]/75">
                    {entry.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Philosophy, Challenges & Future Centre */}
      <section className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 aspect-[3/4] overflow-hidden bg-white">
            <ImageWithFallback
              src="/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.14_daffe27a.jpeg"
              alt="Custom L Creation outerwear paired with the Flag of The Gambia"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="lg:col-span-7 space-y-8">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#B69A68] font-semibold">
              <Award className="w-4 h-4" />
              <span>Creative Philosophy &amp; Future Vision</span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
              Building Skill, Character, and Opportunity
            </h2>
            <div className="space-y-4 text-base leading-relaxed text-[#171717]/80">
              <p>
                Running an independent fashion house comes with real constraints—from limited
                machinery and equipment to sourcing specialized materials. Rather than slowing the
                work, those realities sharpen every decision: from developing an original concept to
                selecting the right fabric, cutting with precision, sewing, and refining until a
                garment feels unmistakable.
              </p>
              <p>
                Winning <strong>Brand of the Year 2026</strong> at the Gambia Fashion Awards affirms
                what consistent dedication can achieve. Looking forward, Lamin’s defining ambition
                is to build a fashion and skills development centre in The Gambia so young people
                who face barriers to formal education can gain practical tailoring mastery and a
                creative future.
              </p>
            </div>
            <div className="flex flex-wrap gap-4 pt-2">
              <a
                href="/collections"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/collections');
                }}
                className="inline-flex items-center gap-2 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717]"
              >
                <span>Explore the Work</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="/request"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/request');
                }}
                className="inline-flex items-center gap-2 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] border border-[#171717]/30 hover:border-[#171717]"
              >
                <span>Request a Custom Design</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
