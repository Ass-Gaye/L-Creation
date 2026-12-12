import { count } from 'drizzle-orm';
import { db } from './index.ts';
import { adminUsers, businessSettings, galleryImages, services } from './schema.ts';

const INITIAL_SETTINGS = {
  brandName: 'L Creation',
  email: 'laminmarega28@gmail.com',
  phoneCountryCode: '',
  phoneNumber: '877498438',
  whatsappCountryCode: '',
  whatsappNumber: '877498438',
  whatsappEnabled: true,
  locationLabel: 'Mandinari, The Gambia',
  locationNote:
    'Located in Mandinari, The Gambia. The map pin indicates the general Mandinari area rather than an exact studio entrance; confirmed collection or fitting directions are shared directly after your order request is reviewed.',
  mapsUrl:
    'https://www.google.com/maps/place/Mandinari/@13.3755054,-16.6057587,17z/data=!4m6!3m5!1s0xec29f6a186a7f7f:0x545bee60a78035a8!8m2!3d13.3703571!4d-16.6022345!16s%2Fg%2F121c4vmk?hl=en',
  mapQuery: '13.3703571,-16.6022345',
  instagramUrl: 'https://www.instagram.com/l_creation___fashions/',
  tiktokUrl: 'https://www.tiktok.com/@l.creation5',
  facebookUrl: 'https://www.facebook.com/share/1RjX5ayTW1/',
  heroHeadline: 'Fashion. Identity. Craftsmanship.',
  heroSubheadline:
    'Distinctive designs, thoughtful craftsmanship and custom-made fashion inspired by individuality.',
  defaultCurrency: 'GMD',
};

const INITIAL_SERVICES = [
  {
    slug: 'bespoke-custom-clothing',
    title: 'Bespoke & Custom-Made Clothing',
    shortDescription:
      'Original garments conceived, cut, and sewn to your exact measurements, fabric preference, and personal style.',
    fullDescription:
      'Every bespoke commission begins with an idea and a careful conversation around proportion, fabric drape, and occasion. From textured velvet outerwear to contemporary two-piece sets, each piece is drafted, cut, sewn, and refined by hand in our Mandinari studio. Pricing is quoted individually based on garment complexity and chosen materials.',
    coverImageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.03.43_b6e74455.jpeg',
    displayOrder: 1,
    isPublished: true,
  },
  {
    slug: 'traditional-african-outfits',
    title: 'Traditional African Outfits',
    shortDescription:
      'Rooted in Gambian and West African tailoring heritage—embroidered kaftans, grand boubous, and brocade sets.',
    fullDescription:
      'Informed by Lamin Marega’s early apprenticeship in traditional African tailoring, our traditional garments honour rich damask, brocade, and embroidered silhouettes while delivering modern comfort and crisp structure. Ideal for naming ceremonies, cultural celebrations, and distinguished formal gatherings.',
    coverImageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.41_9a8bfcc8.jpeg',
    displayOrder: 2,
    isPublished: true,
  },
  {
    slug: 'european-style-suits',
    title: 'European-Style Suits',
    shortDescription:
      'Sharp, structured tailoring combining contemporary European silhouettes with bold African creative character.',
    fullDescription:
      'From sleek minimalist blazer dresses and double-breasted jackets to embellished statement tuxedos, our European-style tailoring prioritizes clean shoulder lines, balanced proportions, and confident structure. Every suit is cut to your submitted measurements and refined until it sits naturally on your frame.',
    coverImageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.07_88f5fd8e.jpeg',
    displayOrder: 3,
    isPublished: true,
  },
  {
    slug: 'wedding-occasion-outfits',
    title: 'Wedding & Occasion Outfits',
    shortDescription:
      'Coordinated bridal, groom, and milestone ceremony ensembles crafted with intricate detailing and presence.',
    fullDescription:
      'For weddings, engagements, receptions, and red-carpet evenings, L Creation designs coordinated couple looks, hand-beaded occasion gowns, and ceremonial robes tailored around your celebration timeline. Submit your outfit specifications and reference inspirations so we can prepare a personalized quotation.',
    coverImageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.52_7f3ff317.jpeg',
    displayOrder: 4,
    isPublished: true,
  },
  {
    slug: 'clothing-alterations',
    title: 'Clothing Alterations',
    shortDescription:
      'Thoughtful garment reshaping, tailoring refinements, and creative garment reworking for an impeccable fit.',
    fullDescription:
      'Whether refining the waist and sleeve length of a structured jacket, adjusting ceremonial wear, or reworking an existing piece into a fresher silhouette, our alteration service treats every garment with the same precision as a new commission.',
    coverImageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.16__1__be416359.jpeg',
    displayOrder: 5,
    isPublished: true,
  },
  {
    slug: 'personal-fashion-consultations',
    title: 'Personal Fashion Consultations',
    shortDescription:
      'One-on-one creative direction covering fabric selection, silhouette planning, and wardrobe curation.',
    fullDescription:
      'Not sure which silhouette or textile suits an upcoming event, campaign, or personal wardrobe refresh? Submit a custom request to share your vision and receive personal design guidance from Lamin Marega alongside a tailored quotation.',
    coverImageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.03.46_9739f3e2.jpeg',
    displayOrder: 6,
    isPublished: true,
  },
];

const INITIAL_GALLERY = [
  {
    title: 'Crystal-Lapel Wrap Blazer Suit',
    altText: 'Woman standing on evening stone stairs wearing a tailored black wrap blazer suit with crystal-embellished lapels and teal headwrap by L Creation',
    description: 'Tailored black wrap jacket with hand-beaded crystal lapel detailing and flowing wide trousers.',
    category: 'Suits & Formalwear',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.03.46_9739f3e2.jpeg',
    aspectRatio: 'portrait',
    isFeatured: true,
    isPublished: true,
    displayOrder: 1,
  },
  {
    title: 'Gold-Shawl Jacquard Tuxedo',
    altText: 'Man in studio wearing a dark patterned jacquard tuxedo with gold-mesh shawl lapel, metallic stud work, and chain-trimmed trousers by L Creation',
    description: 'Bespoke evening tailoring featuring woven gold shawl collar, architectural embellishments, and chain-accented hems.',
    category: 'Suits & Formalwear',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.07_88f5fd8e.jpeg',
    aspectRatio: 'portrait',
    isFeatured: true,
    isPublished: true,
    displayOrder: 2,
  },
  {
    title: 'Royal Ceremonial Couple Ensemble',
    altText: 'Couple wearing a royal blue beaded corset gown and a white embroidered grand boubou with red and blue beadwork by L Creation',
    description: 'Coordinated occasion look pairing a sculpted royal blue gown with a beaded white and crimson ceremonial robe.',
    category: 'Wedding & Occasion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.52_7f3ff317.jpeg',
    aspectRatio: 'portrait',
    isFeatured: true,
    isPublished: true,
    displayOrder: 3,
  },
  {
    title: 'Crimson Brocade Agbada & Tunic',
    altText: 'Man wearing a deep crimson sheen traditional African tunic and matching trousers while holding a geometric embroidered agbada robe',
    description: 'Richly textured crimson traditional tunic and trousers paired with a matching embroidered outer robe.',
    category: 'Traditional African',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.41_9a8bfcc8.jpeg',
    aspectRatio: 'portrait',
    isFeatured: true,
    isPublished: true,
    displayOrder: 4,
  },
  {
    title: 'Emerald Velvet Atelier Jacket',
    altText: 'Deep emerald green velvet moto jacket with silver ring zippers displayed on a mannequin inside the L Creation workshop',
    description: 'Custom emerald velvet outerwear photographed on the fitting mannequin beside the studio sewing table.',
    category: 'Atelier & Heritage',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.03.43_b6e74455.jpeg',
    aspectRatio: 'portrait',
    isFeatured: true,
    isPublished: true,
    displayOrder: 5,
  },
  {
    title: 'Poolside Tasseled Black Kaftan',
    altText: 'Woman smiling beside a palm-lined pool wearing a flowing black kaftan dress with delicate tassel trim by L Creation',
    description: 'Fluid black resort and occasion kaftan edged with rhythmic hand-finished tassels.',
    category: 'Wedding & Occasion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.47_e7290399.jpeg',
    aspectRatio: 'portrait',
    isFeatured: true,
    isPublished: true,
    displayOrder: 6,
  },
  {
    title: 'Mint Damask Embroidered Kaftan',
    altText: 'Man in studio wearing a mint-green damask traditional African tunic and trousers with black butterfly-inspired embroidery',
    description: 'Luminous mint-green woven damask cut cleanly with bespoke black geometric chest and hem embroidery.',
    category: 'Traditional African',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.45_3d5ecf03.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 7,
  },
  {
    title: 'Gambian Ribbon-Placket White Tunic',
    altText: 'Man in crisp white tailored shirt with Gambian flag colour placket and vibrant stitched button pocket details on a yellow backdrop',
    description: 'Contemporary white tailoring accented with Gambian tri-colour placket trim and playful hand-placed buttons.',
    category: 'Traditional African',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.05_8187d2cc.jpeg',
    aspectRatio: 'portrait',
    isFeatured: true,
    isPublished: true,
    displayOrder: 8,
  },
  {
    title: 'Burgundy Tailored Blazer Dress',
    altText: 'Studio portrait of a woman in a structured burgundy tailored blazer dress with crisp white collar and cuffs plus burgundy tie',
    description: 'Sharp European-inspired silhouette combining crisp shirting cuffs and tie with a sculpted burgundy blazer cut.',
    category: 'Suits & Formalwear',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.58_598891d4.jpeg',
    aspectRatio: 'portrait',
    isFeatured: true,
    isPublished: true,
    displayOrder: 9,
  },
  {
    title: 'Burgundy Suit Editorial Study',
    altText: 'Full-length studio portrait leaning on a white plinth wearing the tailored burgundy blazer dress with crisp white cuffs',
    description: 'Second editorial angle highlighting clean collar proportion and tailored skirt-hem lines.',
    category: 'Suits & Formalwear',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.59_6f35909e.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 10,
  },
  {
    title: 'Noir Tuxedo Editorial Portrait',
    altText: 'Overhead studio editorial shot of a woman in a black satin-lapel tuxedo blazer, white dress shirt, and black tie beside a red rose',
    description: 'High-contrast monochrome studio composition centered on a satin-lapel black tuxedo jacket.',
    category: 'Suits & Formalwear',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.02_575e0b90.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 11,
  },
  {
    title: 'Sculpted White Halter Occasion Dress',
    altText: 'Woman in studio wearing a tailored white mini dress with ruffled halter neckline and cut-out strapped arm sleeves',
    description: 'Architectural white occasion piece with ruffled high neckline and custom strapped sleeve construction.',
    category: 'Wedding & Occasion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.11__1__05bfbdd9.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 12,
  },
  {
    title: 'Sleeveless Portrait Shirt & Pleated Culottes',
    altText: 'Man seated on a wooden studio chair in a sleeveless ivory collared top with portrait artwork and wide slate-blue pleated culottes',
    description: 'Relaxed wide-leg pleated culottes balanced with a structured sleeveless collared shirt.',
    category: 'Contemporary Fashion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.03.44_c5c091c9.jpeg',
    aspectRatio: 'portrait',
    isFeatured: true,
    isPublished: true,
    displayOrder: 13,
  },
  {
    title: 'Laced Sleeveless Top & Slate Culottes',
    altText: 'Standing studio portrait showing side lace-up detailing on the ivory sleeveless top paired with wide slate-blue pleated trousers',
    description: 'Side-laced bodice craftsmanship paired with generous architectural trouser pleats.',
    category: 'Contemporary Fashion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.03.43__1__adffcaf2.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 14,
  },
  {
    title: 'Monogram Zip Blouson & Wide Trousers',
    altText: 'Man in studio wearing a cream patterned zip jacket over shirt and tie with dark brown wide-leg patterned trousers',
    description: 'Contemporary menswear pairing tailored shirting and tie under a cropped zip-front blouson.',
    category: 'Suits & Formalwear',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.01_ea94608b.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 15,
  },
  {
    title: 'Metallic-Drape Hooded Silhouette',
    altText: 'Editorial portrait on warm yellow backdrop featuring an oversized black tunic paired with a metallic silver-black draped hood',
    description: 'Avant-garde studio study contrasting matte black volume with a reflective draped headpiece.',
    category: 'Contemporary Fashion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.55_60de220d.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 16,
  },
  {
    title: 'Gold-Textured Shorts & Matching Bag',
    altText: 'Man wearing an oversized black textured tee with embellished metallic gold knee-length shorts and matching duffle bag',
    description: 'Hand-embellished gold velvet shorts paired with a coordinated carryall bag and relaxed black knit.',
    category: 'Contemporary Fashion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.41__1__71730d94.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 17,
  },
  {
    title: 'Embellished Gold Ensemble Profile',
    altText: 'Full-length interior profile of the oversized black textured tee, gold embellished shorts, and custom matching bag',
    description: 'Full silhouette profile displaying shimmer detailing and coordinated accessory craftsmanship.',
    category: 'Contemporary Fashion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.06_f36014ce.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 18,
  },
  {
    title: 'Gambia Flag Heritage Camo Set',
    altText: 'Model in woodland camouflage two-piece jacket and cargo trousers with L Creation badge holding the flag of The Gambia',
    description: 'Made in The Gambia statement set combining structured utility tailoring with national pride.',
    category: 'Atelier & Heritage',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.14_daffe27a.jpeg',
    aspectRatio: 'portrait',
    isFeatured: true,
    isPublished: true,
    displayOrder: 19,
  },
  {
    title: 'Digital Camo Utility Two-Piece',
    altText: 'Studio portrait in digital camouflage cropped utility jacket and grommet-laced flared trousers with L Creation crest',
    description: 'Cropped boxy workwear jacket paired with knee-grommet flared utility trousers.',
    category: 'Contemporary Fashion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.08_6c9c5b4e.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 20,
  },
  {
    title: 'Eyelet-Laced Black Cargo Trousers',
    altText: 'Studio portrait against white paneling wearing an oversized black graphic tee and wide trousers with full-length lacing and buckle straps',
    description: 'Heavyweight statement trousers finished with dual vertical eyelet lacing and buckle tabs.',
    category: 'Contemporary Fashion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.11_88f17ed1.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 21,
  },
  {
    title: 'Contrast Tactical Vest & Cargo Shorts',
    altText: 'Outdoor street portrait in an asymmetric white utility vest over a black hoodie with white cargo shorts',
    description: 'Asymmetric layered streetwear pairing a custom pocketed vest with wide white cargo shorts.',
    category: 'Contemporary Fashion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.03.43__2__b55bffb2.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 22,
  },
  {
    title: 'Airbrushed Cobalt Denim Co-Ord',
    altText: 'Man outdoors in custom airbrushed royal blue and white collared jacket and flared trousers with L Creation emblem',
    description: 'Custom gradient-washed cobalt denim jacket and wide-leg trousers with chest emblem.',
    category: 'Contemporary Fashion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.51_786395a7.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 23,
  },
  {
    title: 'Hand-Painted Yellow & Black Couple Sets',
    altText: 'Couple outdoors at night in hand-painted yellow and black leather-finish jackets with matching shorts and quilted trousers',
    description: 'Custom hand-painted outerwear sets pairing yellow-washed cropped silhouettes with quilted black trousers.',
    category: 'Contemporary Fashion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.44_ddf7afb5.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 24,
  },
  {
    title: 'Art Heals Pain Quilted Capsule',
    altText: 'Four models in studio wearing quilted oversized co-ord sets in sand, charcoal, mustard gold, and cobalt blue by L Creation',
    description: 'Quilted and heavyweight signature sets created in four colourways with L Creation chest crests.',
    category: 'Contemporary Fashion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.03.45_c5f6cca2.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 25,
  },
  {
    title: 'Contrast-Stitch Hoodie Capsule (Group)',
    altText: 'Five models in studio wearing heavyweight hoodies and sweatpants with exposed contrast stitching in red, ivory, mauve, grey, and black',
    description: 'Relaxed unisex fleece capsule highlighting exposed flatlock seams and graphic back-and-front prints.',
    category: 'Contemporary Fashion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.12_333092de.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 26,
  },
  {
    title: 'Contrast-Stitch Hoodie Quartet',
    altText: 'Four models posed in ivory, red, dusty rose, and heather grey L Creation contrast-stitched fleece sets',
    description: 'Studio lookbook frame capturing colour balance across the signature fleece collection.',
    category: 'Contemporary Fashion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.13_ba41adcf.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 27,
  },
  {
    title: 'Flame-Appliqué Sand Tracksuit',
    altText: 'Man along a hedged pathway wearing a sand-coloured hoodie and joggers accented with black flame appliqué panels',
    description: 'Cut-and-sew flame appliqué panelling across the shoulder, sleeve, and ankle cuffs.',
    category: 'Contemporary Fashion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.57_bbc13fb3.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 28,
  },
  {
    title: 'Emerald Contrast-Piping Tracksuit',
    altText: 'Man outdoors in an emerald green sweatshirt and wide joggers with crisp white seam piping and gradient print',
    description: 'Sculpted seam piping accentuating relaxed athletic proportions in emerald green.',
    category: 'Contemporary Fashion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.53_045dcace.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 29,
  },
  {
    title: 'Gradient Streetwear Lineup',
    altText: 'Six models outdoors wearing custom airbrushed gradient tracksuits in grey, red, pink, emerald, and teal',
    description: 'Six-look group campaign showcasing custom hand-finished airbrush effects across matching sets.',
    category: 'Contemporary Fashion',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.43_34e4f6b2.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 30,
  },
  {
    title: 'Gambia Pride Cropped Jerseys (Black & Red)',
    altText: 'Two women in black and crimson Gambia striped cropped tops with hijab styling',
    description: 'Gambia flag-striped shoulder and chest detailing celebrating local pride.',
    category: 'Atelier & Heritage',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.49_1b6a7ec5.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 31,
  },
  {
    title: 'Gambia Pride Cropped Jerseys (White & Cobalt)',
    altText: 'Two women wearing crisp white and cobalt blue Gambia striped cropped jerseys',
    description: 'Companion white and royal blue editions of the Gambia heritage jersey capsule.',
    category: 'Atelier & Heritage',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.48_e522620a.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 32,
  },
  {
    title: 'Atelier Hooded Zip-Mask Sets',
    altText: 'Two models standing inside the L Creation studio wearing cobalt blue and black full-zip masked hoodies beneath framed appreciation certificates and the Gambian flag',
    description: 'Photographed inside the studio beside framed awards and the Gambian flag.',
    category: 'Atelier & Heritage',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.01.54_6b5b836b.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 33,
  },
  {
    title: 'Studio Flag Tracksuit & Recognition Wall',
    altText: 'Black tracksuit with Gambian flag chest crest and tri-colour shoulder stripes inside the L Creation studio beside framed certificates and trophy',
    description: 'Signature Gambian tracksuit set displayed in front of the studio garment rack and recognition wall.',
    category: 'Atelier & Heritage',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.16_9be2e98f.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 34,
  },
  {
    title: 'Dusty Rose Studio Finishing Detail',
    altText: 'Close atelier mannequin view of a dusty-rose fleece set showing L Creation embroidered sleeve mark and Gambian flag collar tab',
    description: 'Atelier close-up highlighting clean topstitching, embroidered sleeve mark, and Gambian collar detail.',
    category: 'Atelier & Heritage',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.16__1__be416359.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 35,
  },
  {
    title: 'Color-Blocked Atelier Collar Construction',
    altText: 'Atelier mannequin showing cream and deep burgundy color-blocked top with custom layered collar insert and L Creation neck label',
    description: 'Studio mannequin study demonstrating layered neckline construction and colour blocking.',
    category: 'Atelier & Heritage',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.02.16__2__772dbd08.jpeg',
    aspectRatio: 'portrait',
    isFeatured: false,
    isPublished: true,
    displayOrder: 36,
  },
];

let seedPromise: Promise<void> | null = null;

async function runSeed(): Promise<void> {
  const [{ value: adminCount }] = await db.select({ value: count() }).from(adminUsers);
  if (adminCount === 0) {
    await db
      .insert(adminUsers)
      .values([
        {
          email: 'laminmarega28@gmail.com',
          displayName: 'Lamin Marega',
          role: 'owner',
          isActive: true,
        },
        {
          email: 'assgaye83@gmail.com',
          displayName: 'Website Owner',
          role: 'owner',
          isActive: true,
        },
      ])
      .onConflictDoNothing();
  }

  const [{ value: settingsCount }] = await db.select({ value: count() }).from(businessSettings);
  if (settingsCount === 0) {
    await db.insert(businessSettings).values(INITIAL_SETTINGS);
  }

  const [{ value: serviceCount }] = await db.select({ value: count() }).from(services);
  if (serviceCount === 0) {
    await db.insert(services).values(INITIAL_SERVICES).onConflictDoNothing();
  }

  const [{ value: galleryCount }] = await db.select({ value: count() }).from(galleryImages);
  if (galleryCount === 0) {
    await db.insert(galleryImages).values(INITIAL_GALLERY);
  }
}

export function ensureSeededOnce(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}
