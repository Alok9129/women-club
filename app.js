const services = [
  {
    id: 'facial',
    name: 'The glow facial',
    category: 'Facials & skin',
    price: 1299,
    time: 60,
    tag: 'THE SELF-CARE FAVOURITE',
    description: 'Cleanse, exfoliate, massage & mask. A fresh start for your skin.',
  },
  {
    id: 'makeup',
    name: 'Soft glam makeup',
    category: 'Makeup',
    price: 2499,
    time: 90,
    tag: 'FOR YOUR SPECIAL MOMENTS',
    description: 'A radiant party look with makeup, hairstyling & draping.',
  },
  {
    id: 'pedicure',
    name: 'Mani-pedi, made lovely',
    category: 'Nails',
    price: 999,
    time: 75,
    tag: 'LITTLE LUXURIES',
    description: 'Nail shaping, cuticle care, a relaxing massage & polish.',
  },
  {
    id: 'wax',
    name: 'Smooth skin essentials',
    category: 'Waxing',
    price: 899,
    time: 45,
    tag: 'EVERYDAY ESSENTIALS',
    description: 'Full arms, full legs & underarms with a soothing finish.',
  },
  {
    id: 'hair',
    name: 'Nourish & shine hair spa',
    category: 'Hair care',
    price: 1199,
    time: 60,
    tag: 'GOOD HAIR, GOOD MOOD',
    description: 'A nourishing hair mask, scalp massage & gentle blow-dry.',
  },
  {
    id: 'bridal',
    name: 'Your bridal moment',
    category: 'Bridal',
    price: 7999,
    time: 180,
    tag: 'YOUR DAY, YOUR GLOW',
    description: 'Bridal makeup, occasion hairstyling & outfit draping.',
  },
];
// Preview menu: independently written inclusions, sample prices and durations.
const extraServices = [
  {
    id: 'skin-cleanup',
    name: 'Express face cleanup',
    category: 'Facials & skin',
    price: 699,
    time: 30,
    tag: 'A QUICK REFRESH',
    description: 'Face cleansing, gentle exfoliation and a finishing mask.',
  },
  {
    id: 'skin-hydration',
    name: 'Hydrating facial',
    category: 'Facials & skin',
    price: 1499,
    time: 60,
    tag: 'SOFT & REFRESHED',
    description: 'Face cleansing, massage and a moisture-focused mask.',
  },
  {
    id: 'skin-fruit',
    name: 'Fruit facial',
    category: 'Facials & skin',
    price: 1099,
    time: 50,
    tag: 'A FRESH-FACED RITUAL',
    description: 'A fruit-based facial with cleansing, massage and mask.',
  },
  {
    id: 'skin-threading',
    name: 'Eyebrow & upper-lip threading',
    category: 'Facials & skin',
    price: 199,
    time: 20,
    tag: 'THE FINISHING TOUCH',
    description: 'Eyebrow shaping and upper-lip hair removal using thread.',
  },
  {
    id: 'makeup-natural',
    name: 'Natural everyday makeup',
    category: 'Makeup',
    price: 1499,
    time: 45,
    tag: 'LIGHT & LOVELY',
    description: 'Light base, subtle eyes, blush and lip colour. Hairstyling excluded.',
  },
  {
    id: 'makeup-evening',
    name: 'Evening party makeup',
    category: 'Makeup',
    price: 2999,
    time: 90,
    tag: 'A LITTLE EXTRA GLAM',
    description: 'Defined eyes, complexion makeup and a styled hair finish.',
  },
  {
    id: 'makeup-eyes',
    name: 'Eye makeup & lashes',
    category: 'Makeup',
    price: 799,
    time: 30,
    tag: 'ALL EYES ON YOU',
    description: 'Eye shadow, liner, mascara and a pair of strip lashes.',
  },
  {
    id: 'makeup-draping',
    name: 'Saree draping',
    category: 'Makeup',
    price: 499,
    time: 30,
    tag: 'PERFECTLY PLEATED',
    description: 'Draping and pinning one saree. Bring your saree and accessories.',
  },
  {
    id: 'hair-cut',
    name: 'Haircut & finish',
    category: 'Hair care',
    price: 799,
    time: 45,
    tag: 'A FRESH SHAPE',
    description: 'Consultation, trim or haircut and a simple blow-dry.',
  },
  {
    id: 'hair-blowdry',
    name: 'Wash & blow-dry',
    category: 'Hair care',
    price: 599,
    time: 40,
    tag: 'SMOOTH & STYLED',
    description: 'Shampoo, conditioner and blow-dry styling.',
  },
  {
    id: 'hair-style',
    name: 'Curls, braid or bun',
    category: 'Hair care',
    price: 999,
    time: 60,
    tag: 'YOUR OCCASION HAIRSTYLE',
    description: 'Choose one dry hairstyle. Extensions and accessories excluded.',
  },
  {
    id: 'hair-roots',
    name: 'Root colour touch-up',
    category: 'Hair care',
    price: 1499,
    time: 90,
    tag: 'REFRESH YOUR COLOUR',
    description:
      'Colour application to up to 2 cm of roots, wash and finish. Confirm shade and product suitability with your professional.',
  },
  {
    id: 'wax-arms',
    name: 'Full-arm waxing',
    category: 'Waxing',
    price: 399,
    time: 25,
    tag: 'EVERYDAY ESSENTIALS',
    description: 'Waxing both arms to the shoulders. Underarms excluded.',
  },
  {
    id: 'wax-legs',
    name: 'Full-leg waxing',
    category: 'Waxing',
    price: 599,
    time: 35,
    tag: 'SMOOTH FROM TOP TO TOE',
    description: 'Waxing both legs, including knees. Bikini area excluded.',
  },
  {
    id: 'wax-underarms',
    name: 'Underarm waxing',
    category: 'Waxing',
    price: 199,
    time: 15,
    tag: 'A QUICK TIDY-UP',
    description: 'Waxing both underarms with a finishing lotion.',
  },
  {
    id: 'wax-rollon',
    name: 'Roll-on wax package',
    category: 'Waxing',
    price: 1199,
    time: 60,
    tag: 'YOUR MONTHLY ROUTINE',
    description: 'Roll-on waxing for full arms, full legs and underarms.',
  },
  {
    id: 'wax-body',
    name: 'Full-body wax package',
    category: 'Waxing',
    price: 1999,
    time: 100,
    tag: 'COMPLETE CARE',
    description: 'Arms, legs, underarms, back and stomach. Face and intimate areas excluded.',
  },
  {
    id: 'nails-manicure',
    name: 'Classic manicure',
    category: 'Nails',
    price: 499,
    time: 35,
    tag: 'CARE FOR YOUR HANDS',
    description: 'Nail shaping, cuticle tidy, hand massage and regular polish.',
  },
  {
    id: 'nails-pedicure',
    name: 'Classic pedicure',
    category: 'Nails',
    price: 599,
    time: 45,
    tag: 'HAPPY FEET',
    description: 'Foot soak, nail shaping, scrub, massage and regular polish.',
  },
  {
    id: 'nails-gel',
    name: 'Gel polish',
    category: 'Nails',
    price: 899,
    time: 60,
    tag: 'A GLOSSY FINISH',
    description: 'Nail preparation and one gel colour on ten fingernails. Removal excluded.',
  },
  {
    id: 'nails-art',
    name: 'Minimal nail art',
    category: 'Nails',
    price: 399,
    time: 30,
    tag: 'TINY DETAILS, BIG MOOD',
    description: 'Simple dots, lines or florals on four accent nails. Base polish excluded.',
  },
  {
    id: 'bridal-trial',
    name: 'Bridal makeup trial',
    category: 'Bridal',
    price: 1999,
    time: 90,
    tag: 'FIND YOUR WEDDING LOOK',
    description: 'One makeup look and a hairstyle consultation before the big day.',
  },
  {
    id: 'bridal-engagement',
    name: 'Engagement hair & makeup',
    category: 'Bridal',
    price: 4499,
    time: 120,
    tag: 'YOUR FIRST CELEBRATION',
    description: 'Occasion makeup, one hairstyle and outfit draping.',
  },
  {
    id: 'bridal-reception',
    name: 'Reception hair & makeup',
    category: 'Bridal',
    price: 5999,
    time: 150,
    tag: 'AN EVENING TO REMEMBER',
    description: 'Evening makeup, one hairstyle and outfit draping.',
  },
  {
    id: 'bridal-prep',
    name: 'Pre-bridal care package',
    category: 'Bridal',
    price: 3999,
    time: 210,
    tag: 'TIME FOR YOURSELF',
    description:
      'Glow facial, nourishing hair spa and classic manicure-pedicure. Wedding makeup and mehndi excluded.',
  },
];
services.push(...extraServices);
const mehndiOptions = [
  {
    id: 'mehndi-arabic',
    name: 'Arabic floral mehndi',
    price: 599,
    time: 45,
    tag: 'LIGHT & FLOWING',
    description: 'Floral trails, leaves & open spaces. Both hands, one side each, to the wrist.',
    query: 'women Arabic floral mehndi designs',
  },
  {
    id: 'mehndi-mandala',
    name: 'Simple mandala mehndi',
    price: 499,
    time: 30,
    tag: 'A LITTLE FESTIVE DETAIL',
    description:
      'A central mandala with delicate finger details. Both hands, one side each, to the wrist.',
    query: 'women simple mandala mehndi designs',
  },
  {
    id: 'mehndi-traditional',
    name: 'Traditional full-hand mehndi',
    price: 1299,
    time: 90,
    tag: 'PAISLEYS & PRETTY DETAILS',
    description:
      'Paisleys, florals & fine patterned fills. Both hands, front and back, to the wrist.',
    query: 'women traditional full hand mehndi designs',
  },
  {
    id: 'mehndi-bridal',
    name: 'Bridal mehndi',
    price: 3499,
    time: 180,
    tag: 'MADE FOR YOUR BIG DAY',
    description:
      'Intricate bridal motifs with personalised initials. Both hands, front and back, to mid-forearm; feet excluded.',
    query: 'women bridal mehndi designs hands',
  },
];
services.push(...mehndiOptions.map((option) => ({ ...option, category: 'Mehndi' })));
// Individual service photographs and their original reference pages.
const servicePhotos = {
  facial: [
    {
      url: 'https://images.squarespace-cdn.com/content/v1/647e8b6ab3bd2257ea14cc81/250a7416-eae1-43d1-b7f3-fd0b1dec0418/TSL-9.jpg',
      source: 'https://www.theskynlounge.com.au/skin',
      alt: 'Relaxing Facial Treatment',
    },
    {
      url: 'https://image.jimcdn.com/app/cms/image/transf/dimension%3D1920x400%3Aformat%3Dpng/path/s2d1a5f9ce334fdbd/image/i160d86842a5cacb2/version/1678776411/image.png',
      source: 'https://www.korea-plaza.com/university-beauty/',
      alt: 'Facial Massage Therapy',
    },
    {
      url: 'https://assets.hiltonstatic.com/hilton-asset-cache/image/upload/c_fill%2Cw_4000%2Ch_3000%2Cq_90%2Cf_auto/c_fill%2Cw_1920%2Ch_1440%2Cq_90%2Cf_auto/Imagery/Lifestyle%20Photography/Waldorf%20Astoria/D/DXBPDWA/Summer_Glow.jpg',
      source: 'https://www.hilton.com/es/hotels/dxbpdwa-waldorf-astoria-dubai-palm-jumeirah/spa/',
      alt: 'Spa Facial Treatment',
    },
  ],
  'skin-cleanup': [
    {
      url: 'https://www.queensthreadingsalon.com/images/service-img-3.jpg',
      source: 'https://www.queensthreadingsalon.com/services.php',
      alt: 'Facial Cleansing Treatment',
    },
    {
      url: 'https://facerose.ru/thumb/2/D2yqfIPbeyIIz11hQu-_2w/2000r2000/d/abonement_plyus_enzimka.jpg',
      source: 'https://facerose.ru/',
      alt: 'Facial Massage Treatment',
    },
  ],
  'skin-hydration': [
    {
      url: 'https://images.pexels.com/photos/3985323/pexels-photo-3985323.jpeg?auto=compress&cs=tinysrgb&w=900',
      source: 'https://www.pexels.com/photo/woman-getting-facial-treatment-3985323/',
      alt: 'A professional applying a facial mask with a brush',
    },
  ],
  'skin-fruit': [
    {
      url: 'https://www.lifeberrys.com/img/article/fruit-face-pack-1559067485-lb.jpg',
      source:
        'https://www.lifeberrys.com/beauty/navratri-special-5-fruit-face-packs-for-garba-nights-15650.html',
      alt: 'Fruit-Infused Facial Treatment',
    },
    {
      url: 'https://images.herzindagi.info/image/2021/Mar/fruits-for-skin.jpg',
      source:
        'https://www.herzindagi.com/hindi/beauty/fruit-clean-up-at-home-for-summer-skin-care-article-172809',
      alt: 'Fruit-Based Facial Treatment',
    },
    {
      url: 'https://st3.depositphotos.com/1000260/18038/i/450/depositphotos_180389514-stock-photo-facial-mask-from-fresh-fruits.jpg',
      source: 'https://depositphotos.com/photos/fruit-facial.html',
      alt: 'Fruit Facial Spa Treatment',
    },
  ],
  'skin-threading': [
    {
      url: 'https://cdn1.treatwell.net/images/view/v2.i2219576.w720.h480.xC2FC18CC/',
      source: 'https://www.treatwell.co.uk/place/hema-beauty-salon/',
      alt: 'Eyebrow Threading Treatment',
    },
    {
      url: 'https://img.grouponcdn.com/deal/Qj8V9y8cTJm1oEmjus7sow/2e-1500x900/v1/t2001x1212.webp',
      source: 'https://www.groupon.com/deals/jaz-salon-spa',
      alt: 'Eyebrow Threading Session at Jaz Salon Spa',
    },
  ],
  makeup: [
    {
      url: 'https://i.pinimg.com/originals/29/7b/30/297b30a758882579516280d92836afba.jpg',
      source: 'https://www.pinterest.com/pin/makeup-in-2025--10485011673443499/',
      alt: 'Brown Skin Natural Makeup Look',
    },
    {
      url: 'https://assets.vogue.in/photos/677fa645e46a31d881221988/16%3A9/w_1280%2Cc_limit/472757324_18483830515009229_2039441591360121614_n.jpg',
      source:
        'https://www.vogue.in/content/sonam-kapoor-and-diana-penty-chose-soft-brown-eyeshadow-and-nude-lips-in-the-best-beauty-looks-of-the-week',
      alt: 'Sonam Kapoor’s Soft Glam Beauty Look',
    },
    {
      url: 'https://cdn0.weddingwire.in/vendor/4198/3_2/960/jpg/dsc03548_15_464198-170901884285284.jpeg',
      source:
        'https://www.weddingwire.in/bridal-makeup-artists/makeup-artist-riddhi-kumar--e464198',
      alt: 'Elegant Bridal Makeup by Riddhi Kumar',
    },
  ],
  'makeup-natural': [
    {
      url: 'https://arazabeauty.com/cdn/shop/files/4_araza_fresh_mineral_cheek_color_shade_blush_6Y4A8738-2_5f9dfcb3-3849-43bc-be1b-93e37e39ec45.jpg?v=1750912607&width=3840',
      source:
        'https://arazabeauty.com/products/fresh-mineral-cheek-color?srsltid=AfmBOorvDqov_zfA6Ip1a3NkiRUHsWerW-kcIkTf3c3pIUD2XSve5Z7X',
      alt: 'Natural Beauty Portrait',
    },
    {
      url: 'https://i.pinimg.com/736x/98/7c/d1/987cd1204a514f7aaa500ee7c3ab1494--makeup-tutorials-makeup-tips.jpg',
      source: 'https://br.pinterest.com/pin/574771971180414844/',
      alt: 'Natural Makeup Portrait',
    },
    {
      url: 'https://www.datocms-assets.com/57271/1723138271-face-mini-facelift-m.jpg?auto=format%2Ccompress&w=1080',
      source: 'https://www.lampertmd.com/face/mini-facelift/',
      alt: 'Young Woman Portrait',
    },
  ],
  'makeup-evening': [
    {
      url: 'https://makeup.olready.in/storage/uploads/6366718c34dd1.jpg',
      source: 'https://makeup.olready.in/profile/mansi-makeup-artist-delhi-ncr-olready',
      alt: 'Elegant Party Look',
    },
    {
      url: 'https://pallavityagi.com/images/portfolio-party.png',
      source: 'https://pallavityagi.com/',
      alt: 'Elegant Party Glamour',
    },
  ],
  'makeup-eyes': [
    {
      url: 'https://ikrorwxhjqqkjn5p-static.micyjz.com/cloud/lqBpoKnkjmSRklmkpilmjp/false-lashes.jpg',
      source: 'https://www.beferbeauty.com/sq/',
      alt: 'False Eyelash Showcase',
    },
    {
      url: 'https://media.superdrug.com/medias/prd-back-mp-00018763-600x600?context=bWFzdGVyfHByZC1pbWFnZXN8NzcyODd8aW1hZ2UvanBlZ3xhREJrTDJneE1TODVPVFl5TlRJNU1ETXdNVGMwTDNCeVpDMWlZV05yTFcxd0xUQXdNREU0TnpZelh6WXdNSGcyTURBfDllZmJmYWZmNWEzODc4OWFmYzU5MzRlMmVjZTUzYWQ4ODljNjZlMWNkMmQ1NzBhMDQ0ZWZkOWEyMmU2ODNiY2I',
      source:
        'https://www.superdrug.com/make-up/eye-makeup/false-eyelashes/strip-eyelashes/glisten-cosmetics-annie-false-eyelashes/p/mp-00018763',
      alt: 'Glisten Cosmetics Annie False Eyelashes Close-Up',
    },
    {
      url: 'https://i.makeup.cy/4/4l/4ldvwve5hhc5.jpg',
      source: 'https://makeup.cy/en/product/780339/',
      alt: 'Essence Lash Like A Boss False Eyelashes 02 Limitless',
    },
  ],
  'makeup-draping': [
    {
      url: 'https://polkisarees.com/cdn/shop/collections/IMG_2184.jpg?v=1751713771&width=1600',
      source: 'https://polkisarees.com/collections/sarees-under-2000',
      alt: 'Woman Adjusting Pink Saree Pleats',
    },
    {
      url: 'https://flairhill.com/image/catalog/Blog/saree-draping-basics-for-beginners-1.jpg',
      source: 'https://flairhill.com/blog/saree-draping-basics-for-beginners',
      alt: 'Saree Draping Basics for Beginners',
    },
    {
      url: 'https://tiabhuva.com/cdn/shop/articles/maxresdefault_4e4e4302-b0fe-4e68-a08b-21bf069fae16.jpg?v=1743621762&width=1100',
      source: 'https://tiabhuva.com/blogs/news/how-to-drape-a-saree-with-wide-pleats',
      alt: 'Wide Pleat Saree Drape Tutorial',
    },
  ],
  hair: [
    {
      url: 'https://cravve-beauty-hair-salon.myshopify.com/cdn/shop/products/Hair_Spa_1.jpg?v=1494412919',
      source: 'https://cravve-beauty-hair-salon.myshopify.com/products/hair-spa',
      alt: 'Hair Spa Treatment Session',
    },
    {
      url: 'https://cdn.wyjatkowyprezent.pl/storage/photos/products/125697/118146.jpg?fit=crop&h=1024&w=1451',
      source: 'https://www.wyjatkowyprezent.pl/prezent/rytual-head-spa-z-masazem-glowy-torun/',
      alt: 'Steaming Head Spa Ritual',
    },
    {
      url: 'https://imgix.theurbanlist.com/content/article/KOLORIST.png?auto=format%2Ccompress&ixlib=php-4.1.0&w=1350',
      source: 'https://www.theurbanlist.com/singapore/a-list/best-head-spas-singapore',
      alt: 'Serene Steam Head Spa Experience',
    },
  ],
  'hair-cut': [
    {
      url: 'https://townsquare.media/site/715/files/2025/09/attachment-rs50478_gettyimages-153043805.jpg?q=75&w=3000',
      source: 'https://y105fm.com/serenity-couture-new-location-rochester/',
      alt: 'Salon Haircut Session',
    },
    {
      url: 'https://img2.exportersindia.com/product_images/bc-full/2023/8/12352455/hair-color-service-1691132109-7015215.jpeg',
      source: 'https://www.exportersindia.com/product-detail/hair-color-service-2414418575.htm',
      alt: 'Salon Haircut Session',
    },
    {
      url: 'https://i0.wp.com/roxyshairsalon.com/wp-content/uploads/2025/01/fgde-3.png?ssl=1',
      source: 'https://roxyshairsalon.com/',
      alt: 'Salon Haircut Session',
    },
  ],
  'hair-blowdry': [
    {
      url: 'https://www.eleganceethnic.re/ressources/images/coiffeuse-aide-brosse-cheveux-seche_4056_lg.jpg',
      source: 'https://www.eleganceethnic.re/coiffure-femmes.php',
      alt: 'Salon Blow-Dry Session',
    },
    {
      url: 'https://img.grouponcdn.com/metro_draft_service/5YnbKFV31snzaz7YVGAsLa/22-1075x634/v1/c870x524.webp',
      source: 'https://www.groupon.fr/deals/au-dela-du-miroir-1',
      alt: 'Salon Blow-Dry Session',
    },
  ],
  'hair-style': [
    {
      url: 'https://i.pinimg.com/736x/ba/2f/69/ba2f69c1ea74a2402158a24dae712722.jpg',
      source: 'https://in.pinterest.com/pin/hairdo-in-2025--19351473394314631/',
      alt: 'Traditional Low Bun Hairstyle',
    },
    {
      url: 'https://cdn.k4henna.com/media/a0f34dfe/classic-bridal-bun-w.jpg',
      source: 'https://k4henna.com/hairstyle/blogs/top-10-trending-indian-bridal-hairstyles-2026',
      alt: 'Classic Floral Bridal Bun',
    },
  ],
  'hair-roots': [
    {
      url: 'https://1.bp.blogspot.com/-MCYhA5YQNAI/XoxO3ciek0I/AAAAAAAAZ_k/ZjBXE5sYCy0bXkF71OT1MuQ1LygeaVfFQCLcBGAsYHQ/s1600/tinta-per-capelli-da-fare-a-casa_aglamorouslifestyle.jpg',
      source:
        'https://www.aglamorouslifestyle.com/2020/04/come-tingere-i-capelli-casa-guida-alle.html',
      alt: 'At‑Home Hair Coloring Application',
    },
    {
      url: 'https://static.hiamag.com/styles/312x462/public/featured/2020/08/12/9605086-580476036.jpg',
      source:
        'https://www.hiamag.com/tags/%D8%B5%D8%A8%D8%BA%D8%A9-%D8%AC%D8%B0%D9%88%D8%B1-%D8%A7%D9%84%D8%B4%D8%B9%D8%B1',
      alt: 'DIY Hair Root Coloring',
    },
    {
      url: 'https://www.hoyu.co.jp/licolo/uploads/gray_hair_dye_self_1.png',
      source: 'https://www.hoyu.co.jp/licolo/category/hair-color/001409.html',
      alt: 'Root-Only Gray Hair Touch-Up',
    },
  ],
  wax: [
    {
      url: 'https://images.squarespace-cdn.com/content/v1/612ccb63db02db59e56d3d4a/20e91ddb-2487-4e02-be1f-758904566ac6/Frau-Waxing-frankfurt.jpg',
      source: 'https://www.vanitybeauty.de/waxing-in-frankfurt',
      alt: 'Leg Waxing Treatment',
    },
    {
      url: 'https://irp.cdn-website.com/7ac4844d/dms3rep/multi/shutterstock_2382615239.jpg',
      source:
        'https://www.darlingesthetics.com/waxing-101-how-to-get-irritation-free-smooth-skin-every-time',
      alt: 'Spa Leg Waxing Treatment',
    },
    {
      url: 'https://waxandbeauty.be/images/hero-epilation.webp',
      source: 'https://waxandbeauty.be/en/soins/epilation-cire',
      alt: 'Professional Leg Waxing Session',
    },
  ],
  'wax-arms': [
    {
      url: 'https://houseofallurespa.com/wp-content/uploads/2025/01/professional-woman-making-wax-another-woman-arm-min.jpg',
      source: 'https://houseofallurespa.com/blogs/waxing-abu-dhabi/',
      alt: 'Arm Waxing Treatment',
    },
    {
      url: 'https://akbpveurkalpkuncswan.supabase.co/storage/v1/object/public/blog-images/1784010369001-gp1nv4ldu8w.png',
      source: 'https://www.b21india.com/blog',
      alt: 'Arm Waxing Treatment at B21 Salon',
    },
  ],
  'wax-legs': [
    {
      url: 'https://images.squarespace-cdn.com/content/v1/5ede4980579c023873582cb9/1635658387147-2TKBXTY6W87EHR3DVXMM/woman%2Bwaxing%2Bher%2Bleg.jpg',
      source: 'https://customtanz.com/blog/how-to-avoid-an-orange-spray-tan',
      alt: 'Leg Waxing Demonstration',
    },
    {
      url: 'https://www.jiomart.com/images/product/original/rvklhjtiec/c-cure-definition-of-quality-plain-non-woven-disposable-waxing-strips-roll-75-meter-120-gsm-for-smooth-waxing-strips-for-women-hair-removal-waxing-roll-for-face-legs-underarms-facial-eyebrow-brown-pack-of-1-product-images-rvklhjtiec-1-202407310107.jpg?im=Resize%3D%281000%2C1000%29',
      source:
        'https://www.jiomart.com/p/fashion/c-cure-definition-of-quality-plain-non-woven-disposable-waxing-strips-roll-75-meter-120-gsm-for-smooth-waxing-strips-for-women-hair-removal-waxing-roll-for-face-legs-underarms-facial-eyebrow-brown-pack-of-1/609624247',
      alt: 'At-Home Leg Waxing',
    },
    {
      url: 'https://fashionhub.decorexpro.com/images/article/thumb/715-0/2020/07/delaem-depilyaciyu-nog-voskom-9.jpg',
      source: 'https://fashionhub-hr.decorexpro.com/depilyaciya/voskovaya/nog/',
      alt: 'At-Home Leg Waxing Demonstration',
    },
  ],
  'wax-underarms': [
    {
      url: 'https://purespadirect.com/cdn/shop/articles/female_client_getting_armpit_wax_depilation_in_aesthetic_cosmetology_clinic_15220.jpg?v=1726819436',
      source:
        'https://purespadirect.com/blogs/pure-spa-direct-blog/what-should-a-client-know-before-a-waxing-appointment',
      alt: 'Underarm Waxing Treatment',
    },
    {
      url: 'https://img.grouponcdn.com/deal/SpMch2TzgkteLcGQYNzuC9/2J-2000x1200/v1/t2001x1212.jpg',
      source: 'https://www.groupon.com/local/saint-paul/hair-removal',
      alt: 'Underarm Waxing Treatment',
    },
  ],
  'wax-rollon': [
    {
      url: 'https://urbanculture.me/_next/image?q=75&url=https%3A%2F%2Fcdn.sanity.io%2Fimages%2Fi782vjoc%2Fproduction%2F8a6a1f8011266e4f9ad57be8068fafada9af0d56-1100x707.webp%3Fw%3D1100%26fit%3Dmax%26auto%3Dformat&w=1920',
      source: 'https://urbanculture.me/blogs/roll-on-wax-complete-guide',
      alt: 'Roll-On Waxing Application',
    },
    {
      url: 'https://lifestancewax.com/cdn/shop/articles/istockphoto-1126514429-612x612.jpg?v=1714034980&width=612',
      source: 'https://lifestancewax.com/de/blogs/news/does-baby-powder-help-with-waxing',
      alt: 'At-Home Roll-On Leg Waxing',
    },
    {
      url: 'https://cdn.shopify.com/s/files/1/2007/9717/files/2_b6bccb18-1282-4743-a194-410785564f5d.png?v=1761243542',
      source: 'https://www.starpilwax.com/es/blogs/news/your-complete-guide-to-roll-on-waxing',
      alt: 'Roll-On Wax Leg Application',
    },
  ],
  'wax-body': [
    {
      url: 'https://static.glossgenius.com/public/service/e1ec1428e12ea487a58ef2bac8f75e9489d448ae/image/512bb81a6853addce2378f42515cdf4e.jpg',
      source: 'https://amapolawax.glossgenius.com/services',
      alt: 'Lower Back Waxing Treatment',
    },
    {
      url: 'https://www.vanitasbeautystudio.com/images/back_waxing.png',
      source: 'https://www.vanitasbeautystudio.com/facial-body-waxing.html',
      alt: 'Back Wax Treatment at Vanita’s Beauty Studio',
    },
  ],
  pedicure: [
    {
      url: 'https://glamour18.ru/images/actions/akczii1.jpg',
      source: 'https://glamour18.ru/manikyur-pedikyur-v-4-ruki',
      alt: 'Simultaneous Manicure and Pedicure Session',
    },
    {
      url: 'https://media.easy-peasy.ai/fd31e00f-f36f-4d5f-83c1-6d1dcdec4733/553dee2f-8ae2-4dd6-93c6-7ad3a63576c2.png',
      source:
        'https://easy-peasy.ai/ai-image-generator/images/mid-twenties-woman-getting-manicure-pedicure',
      alt: 'Salon Pampering Session',
    },
    {
      url: 'https://y.cdrst.com/foto/hotel-sf/7a08e/granderesp/berds-chisinau-mgallery-hotel-collection-general-11f58f45.jpg',
      source:
        'https://www.centraldereservas.com/hoteles/moldavia/chisinau/chisinau/berds-chisinau-mgallery-hotel-collection',
      alt: 'Spa Manicure and Pedicure Session',
    },
  ],
  'nails-manicure': [
    {
      url: 'https://image.tomonite.com/images/creatives/1df9e6f2-39b9-4baa-a802-c7207fa92e80.png',
      source: 'https://tomonite.com/articles/6699',
      alt: 'Salon Manicure Session',
    },
    {
      url: 'https://blog.globalfashion.pro/md/articles/Z49KZ5TE9dv3lFDLqr24UwDw4K3m7V0nb2gG5EX2.jpg',
      source:
        'https://globalfashion.md/en/blog/id1122-client-habits-that-annoy-nail-technicians-take-note-and-stop-doing-them',
      alt: 'Salon Manicure Session',
    },
    {
      url: 'https://img.championat.com/c/1200x900/news/big/q/j/v-rossii-utverdili-novyj-gost-dlya-manikyura_17726946781541667512.jpg',
      source:
        'https://www.championat.com/lifestyle/news-6381610-v-rossii-utverdili-novyj-gost-dlya-manikyura.html',
      alt: 'Professional Manicure Session',
    },
  ],
  'nails-pedicure': [
    {
      url: 'https://cdn0.weddingwire.com/vendor/352100/3_2/960/jpg/1520466257-1d70ffa8a936713a-1520466256-672a2572150130cf-1520466253011-8-IMG_3481_PEdicure_.jpeg',
      source:
        'https://www.weddingwire.com/biz/aquavie-fitness-wellness-club-san-diego/da5a7eac9ecc895a.html',
      alt: 'Spa Pedicure Session',
    },
    {
      url: 'https://demurenailspa.com/assets/pw_1755239045728-TFGXkCWG.png',
      source: 'https://demurenailspa.com/',
      alt: 'Luxury Pedicure Session',
    },
    {
      url: 'https://www.ernesto.it/api/v1/medias/get/md-ee19fa3b-60b1-46cb-8ce7-b3507f8488f1/0.5',
      source: 'https://www.ernesto.it/prices/pedicure',
      alt: 'Professional Pedicure Treatment',
    },
  ],
  'nails-gel': [
    {
      url: 'https://static.glossgenius.com/public/service/2396894edd035384798bb7ac2ecbd0e96ee84d9f/image/9ad7888b89d7ef03455f638db04f010d.jpg',
      source: 'https://blackheartnailstudio.glossgenius.com/services',
      alt: 'Pink Gel Manicure Showcase',
    },
    {
      url: 'https://cdn1.treatwell.net/images/view/v2.i9501736.w1080.h720.x02A0BB2F/',
      source: 'https://www.treatwell.nl/salon/nailed-it-9/',
      alt: 'Manicure Session at Nail Salon',
    },
    {
      url: 'https://cdn.diemnhangroup.com/seoulacademy/quy-trinh-cac-buoc-son-gel-1.jpg',
      source: 'https://seoulacademy.edu.vn/quy-trinh-cac-buoc-son-gel-va-son-acrylic-tai-nha',
      alt: 'At-Home Blue Gel Manicure Tutorial',
    },
  ],
  'nails-art': [
    {
      url: 'https://images.harpersbazaar.co.id/unsafe/0x0/smart/media/body_33eb8a0befb84ed5b4f4a215756212f0.jpg',
      source:
        'https://harpersbazaar.co.id/articles/read/3/2023/18623/25-rekomendasi-desain-kuku-minimalis',
      alt: 'Minimalist Floral Nail Art',
    },
    {
      url: 'https://st.probeautyspace.com/users/1/channel/1/posts/item/16528/56681-original.webp?t=1748434827%22',
      source: 'https://www.probeautyspace.com/post/Y_iBNEtu',
      alt: 'Micro-Dot Floral Manicure',
    },
    {
      url: 'https://laklak.nl/inspiratie/IMG_4728.jpg',
      source: 'https://laklak.nl/inspiratie.php',
      alt: 'Nude Pink Floral Nail Art',
    },
  ],
  bridal: [
    {
      url: '/assets/images/services/your-bridal-moment.svg',
      source: '/assets/images/services/your-bridal-moment.svg',
      alt: 'Bridal beauty preparation with floral and makeup details',
    },
    {
      url: 'https://cdn.zyrosite.com/cdn-cgi/image/format%3Dauto%2Cw%3D1440%2Ch%3D1440%2Cfit%3Dcrop%2Cq%3D100/cdn-ecommerce/store_01KDDJ8GFRQ2KNPN6FS7Y1CJR4/assets/d8eb0dbd-05be-49c4-b42a-ce7aa8196d30.jpg',
      source: 'https://makeoverbyaneeandkittu.in/bookings-makeup-artist-udaipur',
      alt: 'Traditional Rajasthani Bridal Look',
    },
  ],
  'bridal-trial': [
    {
      url: 'https://cdn0.weddingwire.in/vendor/8131/3_2/960/jpg/img-20250416-wa0010-15-488131-174617526554070_15_488131-174642524870343.jpeg',
      source: 'https://www.weddingwire.in/bridal-makeup-artists/makeovers-by-yukti--e488131',
      alt: 'Radiant Indian Bride',
    },
    {
      url: 'https://www.meiraakdubal.com/images/home/7.jpg',
      source: 'https://www.meiraakdubal.com/makeup-artistry.html',
      alt: 'Indian Bridal Makeup Close-Up',
    },
  ],
  'bridal-engagement': [
    {
      url: 'https://image.wedmegood.com/resized/720X/uploads/member/795577/1754679964_YAS_1662.jpg',
      source: 'https://www.wedmegood.com/profile/Saba-Makeup-Artist-795577',
      alt: 'Elegant Bridal Portrait',
    },
    {
      url: 'https://media.weddingz.in/images/775d1d9ac6d4d432aa1c4bcf0c4b71fa/ri-5.jpg',
      source:
        'https://weddingz.in/blog/25-simply-stunning-engagement-hairstyles-perfect-for-pre-wedding-ceremonies/',
      alt: 'Bridal Engagement Look',
    },
  ],
  'bridal-reception': [
    {
      url: 'https://cdn.dotpe.in/longtail/store-items/8185201/HLa26xZB.jpeg',
      source: 'https://www.choice-store.in/product/30353346/Pink-Net-Embellished-Reception-Gown-',
      alt: 'Pink Net Embellished Reception Gown',
    },
    {
      url: 'https://www.giva.co/cdn/shop/articles/1_77_-min_e2b6adc3-17a4-4432-82bb-0a6c63e90db3.jpg?v=1703163938',
      source: 'https://www.giva.co/blogs/tales/engagement-ring-trends-whats-hot-in-2024',
      alt: 'Glamorous Evening Attire',
    },
  ],
  'bridal-prep': [
    {
      url: 'https://images.pexels.com/photos/8989957/pexels-photo-8989957.jpeg?auto=compress&cs=tinysrgb&w=900',
      source: 'https://www.pexels.com/photo/a-woman-applying-a-facial-product-8989957/',
      alt: 'A woman applying face cream as part of her pre-event skincare routine',
    },
    {
      url: 'https://images.pexels.com/photos/6925487/pexels-photo-6925487.jpeg?auto=compress&cs=tinysrgb&w=900',
      source: 'https://www.pexels.com/photo/a-woman-with-a-skin-care-product-on-her-face-6925487/',
      alt: 'Beauty portrait of a woman applying skincare cream',
    },
  ],
  'mehndi-arabic': [
    {
      url: 'https://i.pinimg.com/1200x/f5/92/a2/f592a2b3e4c093a1558879d4c36d686a.jpg',
      source:
        'https://in.pinterest.com/pin/most-beautiful-arabic-back-hand-mehndi-designs-collections-in-2023--354517801931652282/',
      alt: 'Arabic-Style Back Hand Mehndi Design',
    },
    {
      url: 'https://www.pngmagic.com/image_small/floral-mehndi-design-for-hands-and-feet_GZ6D.webp',
      source: 'https://www.pngmagic.com/130/modern-mehndi-design-for-young-women.htm',
      alt: 'Floral Henna Hand Art',
    },
    {
      url: 'https://www.stylethatmatters.com/storage/uploads/arabic%20mehndi%20designs%2010_1720520429.jpg',
      source: 'https://hub.stylethatmatters.com/arabic-mehendi-designs/',
      alt: 'Elegant Vine Arabic Mehndi Design',
    },
  ],
  'mehndi-mandala': [
    {
      url: 'https://i.pinimg.com/474x/4c/79/bb/4c79bbc977c62cc2f7ed945867064cad.jpg',
      source: 'https://www.pinterest.com/pin/211174968060762/',
      alt: 'Simple Palm Mehndi Design',
    },
    {
      url: 'https://thecrazytales.com/h-upload/2023/03/21/727688-dot-and-lines.jpg',
      source:
        'https://thecrazytales.com/wedding/mehndi-design/simple-and-easy-mehndi-design-in-2023-898016',
      alt: 'Simple Mandala Mehndi Design',
    },
  ],
  'mehndi-traditional': [
    {
      url: 'https://i.pinimg.com/736x/7c/69/cb/7c69cbaeaf304679b7b7ba2329c05c45.jpg',
      source:
        'https://www.pinterest.com/pin/bridal-henna-love-the-paisleyesque-design-in-the-middle--327848047860302624/',
      alt: 'Intricate Bridal Mehndi Design',
    },
    {
      url: 'https://cdn.k4henna.com/media/5d0a8eb7/full-hand-paisley-me.jpg',
      source: 'https://k4henna.com/henna/blogs/arabic-minimal-heavy-styles-mehndi-design',
      alt: 'Full-Hand Paisley Mehndi Design',
    },
  ],
  'mehndi-bridal': [
    {
      url: 'https://www.bookeventz.com/blog/wp-content/uploads/Bridal-Mehendi-design.jpeg',
      source: 'https://www.bookeventz.com/blog/elegant-mehndi-designs',
      alt: 'Bridal Mehndi Artistry',
    },
    {
      url: 'https://cdn.shopify.com/s/files/1/0412/0002/5751/files/pincase202504304030_800x800.jpg?v=1746019591+',
      source:
        'https://www.kanchanfashion.com/blogs/best-ethnic-dresses-for-women/top-250-bridal-mehndi-designs-intricate-patterns-for-hands-and-feet-1',
      alt: 'Intricate Bridal Mehndi on Hands and Arms',
    },
    {
      url: 'https://i0.wp.com/blog.shaadishop.co/wp-content/uploads/2015/06/664880_298857403560385_1087110807_o.jpg?fit=717%2C960&ssl=1',
      source: 'https://blog.shaadishop.co/2015/12/21/how-long-does-mehndi-take-indian-wedding/',
      alt: 'Bridal Mehndi Artistry',
    },
  ],
};
const categories = [
  ['All services', '✳'],
  ['Facials & skin', '❀'],
  ['Makeup', '✧'],
  ['Hair care', '♧'],
  ['Waxing', '♨'],
  ['Nails', '♢'],
  ['Bridal', '♕'],
  ['Mehndi', '❋'],
];
const $ = (s) => document.querySelector(s);
const money = (n) => '₹' + n.toLocaleString('en-IN');
const escapeHTML = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
let cart = read('womenclub-cart', {});
if (!cart || Array.isArray(cart) || typeof cart !== 'object') cart = {};
for (const id of Object.keys(cart)) {
  if (
    !services.some((s) => s.id === id) ||
    !Number.isInteger(cart[id]) ||
    cart[id] < 1 ||
    cart[id] > 10
  )
    delete cart[id];
}
let bookings = read('womenclub-bookings', []);
if (!Array.isArray(bookings)) bookings = [];
let city = read('womenclub-city', 'Prayagraj');
let selected = 'All services';
let toastTimer;
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    toast('Browser storage is unavailable. Please enable it to save.');
    return false;
  }
}
function toast(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 3000);
}
function updateCart() {
  save('womenclub-cart', cart);
  $('#cartCount').textContent = Object.values(cart).reduce((a, b) => a + b, 0);
}
function total() {
  return services.reduce((sum, s) => sum + s.price * (cart[s.id] || 0), 0);
}
const categoryDescriptions = {
  'Facials & skin': 'Facials, cleanup and threading for your self-care routine.',
  Makeup: 'Everyday looks, party glam, eye makeup and saree draping.',
  'Hair care': 'Hair spa, haircuts, blow-dry, occasion styling and root colour.',
  Waxing: 'Choose individual areas or a combined waxing session.',
  Nails: 'Manicure, pedicure, gel polish and little touches of nail art.',
  Bridal: 'Wedding makeup, trials, celebration looks and pre-bridal care.',
  Mehndi: 'Arabic, mandala, traditional and bridal henna designs.',
};
for (const service of services) {
  const photo = servicePhotos[service.id]?.[0];
  if (photo)
    Object.assign(service, {
      image: photo.url,
      imageAlt: photo.alt,
      imageCredit: photo.source === photo.url ? undefined : photo.source,
    });
}
function serviceImage(s) {
  return s.image;
}
function servicePhoto(s) {
  const credit = s.imageCredit
    ? `<a class="photo-credit" href="${escapeHTML(s.imageCredit)}" target="_blank" rel="noopener noreferrer" aria-label="Photo reference for ${escapeHTML(s.name)}">Photo reference &nearr;</a>`
    : '';
  return `<img src="${escapeHTML(serviceImage(s))}" alt="${escapeHTML(s.imageAlt || s.name)}" data-service-photo="${s.id}" loading="lazy" decoding="async" referrerpolicy="no-referrer">${credit}`;
}
function categoryCard(category) {
  const options = services.filter((s) => s.category === category),
    name = escapeHTML(category);
  return `<article class="service-card"><div class="service-image">${servicePhoto(options[0])}<span class="tag">EXPLORE YOUR OPTIONS</span></div><div class="card-body"><h3><button class="category-title" data-category="${name}">${name}</button></h3><p>${categoryDescriptions[category]}</p><div class="card-meta">${options.length} options &middot; At your home</div><div class="card-bottom"><div class="price">${money(Math.min(...options.map((s) => s.price)))}<small>Starting from</small></div><button class="add" data-category="${name}" aria-label="View ${name} options">View options &rarr;</button></div></div></article>`;
}
function optionCard(s) {
  return `<article class="service-card"><div class="service-image">${servicePhoto(s)}<span class="tag">${s.tag}</span></div><div class="card-body"><h3>${s.name}</h3><p>${s.description}</p>${s.query ? `<a class="design-reference" href="https://www.google.com/search?tbm=isch&amp;q=${encodeURIComponent(s.query)}" target="_blank" rel="noopener noreferrer">Explore this design on Google &nearr;</a><small class="mehndi-note">Share your favourite reference with your artist. Choose your preferred pattern and coverage with your artist.</small>` : ''}<div class="card-meta">${s.time} minutes <span>&middot; At your home</span></div><div class="card-bottom"><div class="price">${money(s.price)}<small>Per session</small></div><button class="add" data-add="${s.id}" aria-label="Add ${s.name}">Add +</button></div></div></article>`;
}
function render() {
  $('#categories').innerHTML = categories
    .map(
      ([name, icon]) =>
        `<button class="category ${selected === name ? 'active' : ''}" aria-pressed="${selected === name}" data-category="${escapeHTML(name)}"><span aria-hidden="true">${icon}</span>${escapeHTML(name)}</button>`,
    )
    .join('');
  const term = $('#search').value.toLowerCase().trim();
  const matches = services.filter(
    (s) =>
      (selected === 'All services' || s.category === selected) &&
      `${s.name} ${s.category} ${s.description} ${s.category === 'Mehndi' ? 'mendi mehendi henna' : ''}`
        .toLowerCase()
        .includes(term),
  );
  const groups = categories
    .slice(1)
    .map(([name]) => name)
    .filter((name) => matches.some((s) => s.category === name));
  const grouped = selected === 'All services',
    count = grouped ? groups.length : matches.length;
  $('#catalogTitle').textContent = grouped ? 'Choose your service' : selected;
  $('#resultCount').textContent =
    count +
    ' ' +
    (grouped ? (count === 1 ? 'category' : 'categories') : count === 1 ? 'option' : 'options');
  $('#serviceGrid').innerHTML = count
    ? (grouped ? groups.map(categoryCard) : matches.map(optionCard)).join('')
    : '<p class="empty">No services found. Try another search or choose a different category.</p>';
}
function modal(title, body) {
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = body;
  if (!$('#modal').open) $('#modal').showModal();
}
function showCart() {
  const items = services.filter((s) => cart[s.id]);
  modal(
    'Your little bag of care',
    items.length
      ? `${items.map((s) => `<div class="bag-row"><div><h3>${s.name}</h3><small>${money(s.price)} · ${s.time} min</small></div><div class="quantity"><button data-quantity="${s.id}" data-delta="-1" aria-label="Remove one ${s.name}">−</button><span>${cart[s.id]}</span><button data-quantity="${s.id}" data-delta="1" aria-label="Add one ${s.name}">+</button></div></div>`).join('')}<div class="total"><span>Total</span><span>${money(total())}</span></div><p class="notice">Preview booking · No payment is collected. Your request will be saved on this device only.</p><button class="primary full" id="checkoutBtn">Choose your appointment →</button>`
      : '<div class="empty">Your next feel-good moment starts here.<br>Add a service to build your session.</div><button class="primary full" id="browseBtn">Explore services</button>',
  );
}
function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function showBookings() {
  modal(
    'Your bookings',
    bookings.length
      ? bookings
          .map(
            (b) =>
              `<article class="booking"><span class="status">${escapeHTML(bookingStatus(b).toUpperCase())} - LOCAL PREVIEW</span><h3>${escapeHTML(b.items.map((i) => i.name).join(' + '))}</h3><p>${escapeHTML(b.date)} at ${escapeHTML(b.time)} · ${money(b.total)}</p><p>${escapeHTML(b.address)}, ${escapeHTML(b.area ? b.area + ', ' : '')}${escapeHTML(b.city)}</p>${b.providerName ? `<p><b>${escapeHTML(b.providerName)}</b> ? ${escapeHTML(b.duration)} minutes ? Ends ${escapeHTML(b.endTime)}</p><p>${escapeHTML(bookingStatus(b))} on this device</p>` : ''}<p>Request ${escapeHTML(b.id)}</p>${b.cancelled || b.status === 'completed' ? '' : `<button class="add" data-cancel="${escapeHTML(b.id)}">Cancel request</button>`}</article>`,
          )
          .join('')
      : '<div class="empty">A little me-time is waiting.<br>Your saved booking requests will appear here.</div>',
  );
}
$('#categories').addEventListener('click', (e) => {
  const b = e.target.closest('[data-category]');
  if (b) {
    selected = b.dataset.category;
    $('#search').value = '';
    render();
  }
});
$('#search').addEventListener('input', render);
$('#serviceGrid').addEventListener('click', (e) => {
  const category = e.target.closest('[data-category]');
  if (category) {
    selected = category.dataset.category;
    $('#search').value = '';
    render();
    return;
  }
  const b = e.target.closest('[data-add]');
  if (!b) return;
  const id = b.dataset.add;
  if ((cart[id] || 0) >= 10) return toast('Maximum 10 sessions per service.');
  cart[id] = (cart[id] || 0) + 1;
  updateCart();
  toast('Added to your bag. A little care awaits.');
});
$('#cartBtn').onclick = showCart;
$('#bookingsBtn').onclick = showBookings;
$('#footerBookings').onclick = showBookings;
$('#closeModal').onclick = () => $('#modal').close();
$('#modal').addEventListener('click', (e) => {
  if (e.target === $('#modal')) {
    const r = e.target.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      e.target.close();
  }
});
$('#modalBody').addEventListener('click', (e) => {
  const q = e.target.closest('[data-quantity]');
  if (q) {
    const id = q.dataset.quantity;
    cart[id] = Math.min(10, (cart[id] || 0) + Number(q.dataset.delta));
    if (cart[id] <= 0) delete cart[id];
    updateCart();
    showCart();
  }
  if (e.target.closest('#checkoutBtn')) checkout();
  if (e.target.closest('#browseBtn')) {
    $('#modal').close();
    $('#services').scrollIntoView({ behavior: 'smooth' });
  }
  if (e.target.closest('#viewBookings')) showBookings();
  const c = e.target.closest('[data-cancel]');
  if (c) {
    const next = bookings.map((b) =>
      b.id === c.dataset.cancel ? { ...b, cancelled: true, status: 'cancelled' } : b,
    );
    if (save('womenclub-bookings', next)) {
      bookings = next;
      refreshCommunity();
      showBookings();
      toast('Booking request cancelled.');
    }
  }
});
$('#modalBody').addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.id === 'locationForm') {
    setArea(new FormData(e.target).get('area'));
    return;
  }
  if (e.target.id !== 'bookingForm') return;
  const data = Object.fromEntries(new FormData(e.target));
  if (new Date(`${data.date}T${data.time}`) <= new Date()) {
    toast('Please choose a future appointment time.');
    return;
  }
  const match = validateAppointment(data);
  if (!match) return;
  const request = {
    ...data,
    providerId: match.id,
    providerName: match.business || match.name,
    duration: cartDuration(),
    endTime: clockTime(timeMinutes(data.time) + cartDuration()),
    id: 'WC-' + Date.now().toString(36).toUpperCase(),
    city,
    area: match.area,
    profileId: activeProfile?.id || null,
    total: total(),
    items: services
      .filter((s) => cart[s.id])
      .map((s) => ({ id: s.id, name: s.name, quantity: cart[s.id], price: s.price })),
    cancelled: false,
  };
  const latest = read('womenclub-bookings', []);
  const next = [request, ...(Array.isArray(latest) ? latest : bookings)];
  if (!save('womenclub-bookings', next)) return;
  bookings = next;
  cart = {};
  appointment = null;
  updateCart();
  refreshCommunity();
  modal(
    'Your request is saved',
    `<div class="success-icon">♡</div><p class="empty">A little me-time, pencilled in.<br>${escapeHTML(data.date)} at ${escapeHTML(data.time)}</p><div class="booking-route"><h3>${escapeHTML(request.providerName)}</h3><p>${escapeHTML(request.area)}, Prayagraj</p><div class="booking-metrics"><b>${request.duration} min<small>Service duration ? Ends ${request.endTime}</small></b><b>${money(request.total)}<small>Sample total</small></b></div><p>Request saved ? Awaiting professional confirmation</p></div><p class="notice">Request ${request.id} is saved on this device. This is a preview, so no professional has been contacted and your appointment is not confirmed.</p><button class="primary full" id="viewBookings">View my bookings</button>`,
  );
});
$('#locationBtn').onclick = showLocation;
$('#pamperBtn').onclick = () => {
  selected = 'All services';
  $('#search').value = '';
  render();
  $('#services').scrollIntoView({ behavior: 'smooth' });
};
$('#footerHelp').onclick = () =>
  document.querySelector('.faq').scrollIntoView({ behavior: 'smooth' });
$('#year').textContent = new Date().getFullYear();
$('#locationLabel').textContent = city;
updateCart();
render();

// Local profile preview. This is not authentication or a shared provider directory.
const areas = [
  'Civil Lines',
  'Katra',
  'George Town',
  'Tagore Town',
  'Allahpur',
  'Alopibagh',
  'Naini',
  'Jhunsi',
  'Phaphamau',
  'Chowk',
];
let profiles = read('womenclub-profiles', []);
if (!Array.isArray(profiles)) profiles = [];
profiles = profiles.filter(
  (p) =>
    p &&
    typeof p.id === 'string' &&
    typeof p.name === 'string' &&
    areas.includes(p.area) &&
    ['customer', 'parlour', 'professional'].includes(p.role) &&
    Array.isArray(p.services),
);
let activeProfile = profiles.find((p) => p.id === read('womenclub-active-profile', null)) || null;
let currentArea = activeProfile?.area || read('womenclub-area', '');
if (!areas.includes(currentArea)) currentArea = '';
const roleName = (role) =>
  ({ customer: 'Customer', parlour: 'Parlour owner', professional: 'Independent professional' })[
    role
  ];
function areaOptions(value = '', all = false) {
  return (
    `<option value="">${all ? 'All Prayagraj areas' : 'Choose your area'}</option>` +
    areas.map((a) => `<option ${value === a ? 'selected' : ''}>${a}</option>`).join('')
  );
}
function refreshCommunity() {
  $('#accountBtn').textContent = activeProfile
    ? `${activeProfile.name} · ${roleName(activeProfile.role)}`
    : 'Login / Register';
  $('#locationLabel').textContent = currentArea ? `${currentArea}, Prayagraj` : 'Prayagraj';
  $('#areaHeading').textContent = currentArea || 'Prayagraj';
  const providers = profiles.filter(
    (p) => p.role !== 'customer' && !p.suspended && (!currentArea || p.area === currentArea),
  );
  $('#areaSummary').textContent =
    `${providers.length} locally registered provider${providers.length === 1 ? '' : 's'}${currentArea ? ' serving ' + currentArea : '. Choose an area to find local providers'}. Preview directory on this device.`;
  $('#providerGrid').innerHTML = providers.length
    ? providers
        .map(
          (p) =>
            `<article class="booking"><span class="status">${escapeHTML(roleName(p.role))} · LOCAL PREVIEW</span><h3>${escapeHTML(p.business || p.name)}</h3><p>${escapeHTML(p.area)}, Prayagraj</p><p>${p.services.map(escapeHTML).join(' · ')}</p><p>${p.availability?.enabled ? 'Schedule published ? Check available times' : 'Availability not published'}</p><button class="add" data-provider="${escapeHTML(p.id)}">View availability</button></article>`,
        )
        .join('')
    : '<p class="empty">No providers registered here yet. Choose another area or register your services.</p>';
}
function setArea(area) {
  if (area && !areas.includes(area)) return toast('Please choose a listed Prayagraj area.');
  if (!save('womenclub-area', area)) return;
  if (activeProfile && area) {
    const next = profiles.map((p) => (p.id === activeProfile.id ? { ...p, area } : p));
    if (!save('womenclub-profiles', next)) return;
    profiles = next;
    activeProfile = profiles.find((p) => p.id === activeProfile.id);
  }
  currentArea = area;
  refreshCommunity();
  $('#modal').close();
}
function showLocation() {
  modal(
    'Choose your Prayagraj area',
    `<form id="locationForm"><label class="field">City<input value="Prayagraj" readonly></label><label class="field">Area<select name="area">${areaOptions(currentArea, true)}</select></label><p class="notice">Choose your area to see providers registered there. Your selected area is restored when you open your local profile.</p><button class="primary full">Show my area</button></form>`,
  );
}
function showRegistration(role = 'customer') {
  modal(
    'Join Women Club',
    `<div class="role-options">${['customer', 'parlour', 'professional'].map((r) => `<button class="add" data-role="${r}" aria-pressed="${r === role}">${roleName(r)}</button>`).join('')}</div><p>${role === 'customer' ? 'Find beauty services in your area.' : 'Register the services you provide to customers.'}</p><form id="profileForm"><input type="hidden" name="role" value="${role}"><label class="field">Your name<input name="name" required maxlength="80" autocomplete="name"></label><label class="field">Mobile number<input name="phone" type="tel" required pattern="[6-9][0-9]{9}" maxlength="10" autocomplete="tel" placeholder="10-digit mobile number"></label>${role === 'parlour' ? '<label class="field">Parlour name<input name="business" required maxlength="100"></label>' : ''}<label class="field">Prayagraj area<select name="area" required>${areaOptions(currentArea)}</select></label>${
      role !== 'customer'
        ? `<fieldset class="service-options"><legend>Services you provide (choose at least one)</legend>${categories
            .slice(1)
            .map(
              ([c]) => `<label><input type="checkbox" name="services" value="${c}"> ${c}</label>`,
            )
            .join('')}</fieldset>`
        : ''
    }<p class="notice">Local demo profile only. No password or OTP verification. Anyone using this browser can open saved profiles. Do not use real personal details for this preview.</p><button class="primary full">Register ${roleName(role).toLowerCase()}</button></form><button class="text-button" id="profileLoginBtn">Already registered? Open a local profile</button>`,
  );
}
function showAccount() {
  if (activeProfile) {
    modal(
      'Your profile',
      `<span class="status">${escapeHTML(roleName(activeProfile.role))} · LOCAL PREVIEW</span><h3>${escapeHTML(activeProfile.name)}</h3><p>${escapeHTML(activeProfile.area)}, Prayagraj</p>${activeProfile.role !== 'customer' ? `<button class="primary full" id="availabilityBtn">Manage availability</button>` : ''}<button class="text-button" id="changeAreaBtn">Change area</button><button class="text-button" id="logoutBtn">Sign out of local profile</button>`,
    );
    return;
  }
  modal(
    'Login / Register',
    `<p class="notice">Preview only: open a profile saved on this device. This is not a secure login.</p>${profiles.length ? `<form id="loginForm"><label class="field">Saved profile<select name="profile" required><option value="">Choose your profile</option>${profiles.map((p) => `<option value="${escapeHTML(p.id)}">${escapeHTML(p.name)} — ${roleName(p.role)}</option>`).join('')}</select></label><button class="primary full">Open local profile</button></form>` : '<p>No saved profiles yet. Register to get started.</p>'}<button class="text-button" data-role="customer">Register as a customer</button><button class="text-button" data-role="parlour">Register as a service provider</button>`,
  );
}
$('#accountBtn').onclick = showAccount;
$('#providerJoinBtn').onclick = () => showRegistration('parlour');
$('#modalBody').addEventListener('click', (e) => {
  const role = e.target.closest('[data-role]');
  if (role) showRegistration(role.dataset.role);
  if (e.target.closest('#profileLoginBtn')) showAccount();
  if (e.target.closest('#changeAreaBtn')) showLocation();
  if (e.target.closest('#availabilityBtn')) showAvailabilitySettings();
  if (e.target.closest('#logoutBtn')) {
    if (!save('womenclub-active-profile', null)) return;
    activeProfile = null;
    refreshCommunity();
    showAccount();
  }
});
$('#modalBody').addEventListener('submit', (e) => {
  if (!['profileForm', 'loginForm'].includes(e.target.id)) return;
  e.preventDefault();
  const data = new FormData(e.target);
  if (e.target.id === 'loginForm') {
    const profile = profiles.find((p) => p.id === data.get('profile'));
    if (!profile) return toast('Choose a saved profile.');
    if (!save('womenclub-active-profile', profile.id)) return;
    activeProfile = profile;
    currentArea = profile.area;
    save('womenclub-area', currentArea);
    refreshCommunity();
    $('#modal').close();
    toast(`Welcome ${profile.name}. Showing ${currentArea}, Prayagraj.`);
    return;
  }
  const role = data.get('role'),
    name = String(data.get('name') || '').trim(),
    phone = String(data.get('phone') || '').trim(),
    area = data.get('area'),
    business = String(data.get('business') || '').trim();
  const offered =
    role === 'customer'
      ? []
      : data.getAll('services').filter((s) => categories.slice(1).some(([c]) => c === s));
  if (
    !['customer', 'parlour', 'professional'].includes(role) ||
    !name ||
    !/[6-9][0-9]{9}/.test(phone) ||
    phone.length !== 10 ||
    !areas.includes(area) ||
    (role === 'parlour' && !business)
  )
    return toast('Please complete your profile and select an area.');
  if (role !== 'customer' && !offered.length)
    return toast('Choose at least one service you provide.');
  if (profiles.some((p) => p.phone === phone && p.role === role))
    return toast('This mobile number already has this profile type. Open your saved profile.');
  const profile = {
    id: 'profile-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
    role,
    name,
    phone,
    area,
    business,
    services: offered,
    createdAt: new Date().toISOString(),
  };
  const next = [...profiles, profile];
  if (!save('womenclub-profiles', next)) return;
  profiles = next;
  if (!save('womenclub-active-profile', profile.id)) {
    refreshCommunity();
    showAccount();
    return;
  }
  activeProfile = profile;
  currentArea = area;
  save('womenclub-area', area);
  refreshCommunity();
  $('#modal').close();
  toast('Profile registered. Showing your Prayagraj area.');
  if (role !== 'customer') showAvailabilitySettings();
});

let appointment = null;
let bookingDate = localDate();
let providerFilter = '';
const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function timeMinutes(value) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value || '')) return NaN;
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
}
function clockTime(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}
function cartDuration() {
  return services.reduce((sum, s) => sum + s.time * (cart[s.id] || 0), 0);
}
function providerMatches(p) {
  return (
    p &&
    !p.suspended &&
    p.role !== 'customer' &&
    (!currentArea || p.area === currentArea) &&
    services.filter((s) => cart[s.id]).every((s) => p.services.includes(s.category))
  );
}
function availableSlots(p, date, now = new Date()) {
  const schedule = p?.availability;
  const duration = cartDuration();
  const day = new Date(`${date}T12:00:00`);
  if (
    p?.suspended ||
    !schedule?.enabled ||
    !duration ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(day.getTime()) ||
    localDate(day) !== date ||
    !Array.isArray(schedule.days) ||
    !schedule.days.includes(day.getDay())
  )
    return [];
  const start = timeMinutes(schedule.start),
    end = timeMinutes(schedule.end);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) return [];
  const saved = read('womenclub-bookings', []);
  const busy = (Array.isArray(saved) ? saved : []).filter(
    (b) => b.providerId === p.id && b.date === date && !b.cancelled,
  );
  const slots = [];
  for (let minute = start; minute + duration <= end; minute += 30) {
    const time = clockTime(minute);
    if (new Date(`${date}T${time}`) <= now) continue;
    if (
      busy.some((b) => {
        const bookedStart = timeMinutes(b.time);
        return minute < bookedStart + Number(b.duration || 60) && minute + duration > bookedStart;
      })
    )
      continue;
    slots.push(time);
  }
  return slots;
}
function showAvailabilitySettings() {
  if (!activeProfile || activeProfile.role === 'customer') return;
  const a = activeProfile.availability || {
    enabled: false,
    start: '09:00',
    end: '18:00',
    days: [1, 2, 3, 4, 5, 6],
  };
  modal(
    'Your working hours',
    `<p>Let customers see when they can request your services. One appointment at a time per profile.</p><form id="availabilityForm"><label class="availability-toggle"><input type="checkbox" name="enabled" ${a.enabled ? 'checked' : ''}> Accept appointment requests</label><div class="form-grid"><label class="field">Start time<input name="start" type="time" value="${escapeHTML(a.start)}" required></label><label class="field">Finish time<input name="end" type="time" value="${escapeHTML(a.end)}" required></label></div><fieldset class="service-options"><legend>Working days</legend>${dayNames.map((name, i) => `<label><input type="checkbox" name="days" value="${i}" ${a.days.includes(i) ? 'checked' : ''}> ${name}</label>`).join('')}</fieldset><p class="notice">Times use this device's local timezone. Saved requests block overlapping appointments on this device only.</p><button class="primary full">Save availability</button></form>`,
  );
}
function checkout(id = '') {
  appointment = null;
  providerFilter = id;
  bookingDate = localDate();
  if (!total()) {
    if (!id) return showCart();
    const provider = profiles.find((p) => p.id === id);
    if (!provider) return;
    modal(
      'Choose a service',
      `<p>Book with ${escapeHTML(provider.business || provider.name)} in ${escapeHTML(provider.area)}, Prayagraj.</p>${services
        .filter((s) => provider.services.includes(s.category))
        .map(
          (s) =>
            `<div class="bag-row"><div><h3>${s.name}</h3><small>${s.time} min · ${money(s.price)}</small></div><button class="add" data-provider-service="${s.id}" data-owner="${escapeHTML(id)}">Select</button></div>`,
        )
        .join('')}`,
    );
    return;
  }
  renderAppointmentPicker();
}
function renderAppointmentPicker() {
  const providers = profiles.filter(
    (p) => providerMatches(p) && (!providerFilter || p.id === providerFilter),
  );
  modal(
    'Choose your professional & time',
    `<div class="booking-route"><span class="status">1. SERVICE & AREA</span><h3>${escapeHTML(currentArea || 'All Prayagraj areas')}, Prayagraj</h3><p>${services
      .filter((s) => cart[s.id])
      .map((s) => `${s.name} × ${cart[s.id]}`)
      .join(
        ' + ',
      )}</p><div class="booking-metrics"><b>${cartDuration()} min<small>Service duration</small></b><b>${money(total())}<small>Sample total</small></b></div></div><div class="schedule-toolbar"><button class="add" id="earliestSlotBtn">Earliest available</button><label class="field">Schedule for<input id="appointmentDate" type="date" min="${localDate()}" value="${bookingDate}"></label></div><p class="status">2. SELECT A PROFESSIONAL AND START TIME</p><div class="appointment-results">${
      providers.length
        ? providers
            .map((p) => {
              const slots = availableSlots(p, bookingDate);
              return `<article class="provider-option"><div class="provider-option-heading"><span class="provider-avatar" aria-hidden="true">${escapeHTML((p.business || p.name).slice(0, 1).toUpperCase())}</span><div><h3>${escapeHTML(p.business || p.name)}</h3><p>${escapeHTML(p.area)} · ${roleName(p.role)}</p></div></div><span class="availability-badge ${slots.length ? 'available' : ''}">${slots.length ? `${slots.length} available start times` : p.availability?.enabled ? 'No available times on this date' : 'Availability not published'}</span><div class="time-slots">${slots.map((time) => `<button class="slot" data-slot="${time}" data-agent="${escapeHTML(p.id)}">${time}<small>Ends ${clockTime(timeMinutes(time) + cartDuration())}</small></button>`).join('')}</div></article>`;
            })
            .join('')
        : '<p class="empty">No matching professionals in this area offer every service in your bag. Change your area or adjust your bag.</p>'
    }</div><p class="notice">Local schedule preview. Arrival time and live travel tracking are not available. Requests need professional confirmation.</p><button class="text-button" id="editBookingBag">Edit services in my bag</button>`,
  );
}
function validateAppointment(data) {
  const savedProfiles = read('womenclub-profiles', []);
  const p = (Array.isArray(savedProfiles) ? savedProfiles : []).find(
    (p) => p.id === data.providerId,
  );
  if (
    !appointment ||
    appointment.providerId !== data.providerId ||
    appointment.date !== data.date ||
    appointment.time !== data.time ||
    !providerMatches(p) ||
    !availableSlots(p, data.date).includes(data.time)
  ) {
    toast('This appointment is no longer available. Please choose a professional and time again.');
    return null;
  }
  return p;
}
function showAppointmentDetails(providerId, time) {
  const p = profiles.find((p) => p.id === providerId);
  if (!providerMatches(p) || !availableSlots(p, bookingDate).includes(time))
    return toast('That time is unavailable. Please choose another.');
  appointment = { providerId, date: bookingDate, time };
  modal(
    'Review your appointment',
    `<div class="booking-route"><span class="status">3. YOUR APPOINTMENT</span><h3>${escapeHTML(p.business || p.name)}</h3><p>${escapeHTML(p.area)}, Prayagraj · At your home</p><div class="booking-metrics"><b>${time}–${clockTime(timeMinutes(time) + cartDuration())}<small>${bookingDate} · ${cartDuration()} minutes</small></b><b>${money(total())}<small>Sample total</small></b></div></div><form id="bookingForm"><input type="hidden" name="providerId" value="${escapeHTML(p.id)}"><input type="hidden" name="date" value="${bookingDate}"><input type="hidden" name="time" value="${time}"><div class="form-grid"><label class="field">Your name<input name="name" value="${escapeHTML(activeProfile?.role === 'customer' ? activeProfile.name : '')}" autocomplete="name" required maxlength="80"></label><label class="field">Mobile number<input name="phone" type="tel" pattern="[6-9][0-9]{9}" autocomplete="tel" value="${escapeHTML(activeProfile?.role === 'customer' ? activeProfile.phone : '')}" required maxlength="10" placeholder="10-digit mobile number"></label></div><label class="field">Home address in ${escapeHTML(p.area)}<textarea name="address" autocomplete="street-address" minlength="10" maxlength="300" required placeholder="Flat, building and street"></textarea></label><label class="field">Notes (optional)<textarea name="notes" maxlength="500"></textarea></label><p class="notice">This request reserves the time in this browser only. No professional is contacted and no payment is taken.</p><button class="primary full">Request this appointment</button></form><button class="text-button" id="backToTimes">Choose another time</button>`,
  );
}
$('#providerGrid').addEventListener('click', (e) => {
  const b = e.target.closest('[data-provider]');
  if (b) checkout(b.dataset.provider);
});
$('#modalBody').addEventListener('change', (e) => {
  if (e.target.id === 'appointmentDate') {
    const date = e.target.value;
    const parsed = new Date(`${date}T12:00:00`);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(parsed.getTime()) ||
      localDate(parsed) !== date ||
      date < localDate()
    )
      return toast('Please choose today or a future date.');
    bookingDate = date;
    renderAppointmentPicker();
  }
});
$('#modalBody').addEventListener('click', (e) => {
  const service = e.target.closest('[data-provider-service]');
  if (service) {
    cart[service.dataset.providerService] = 1;
    updateCart();
    checkout(service.dataset.owner);
  }
  const slot = e.target.closest('[data-slot]');
  if (slot) showAppointmentDetails(slot.dataset.agent, slot.dataset.slot);
  if (e.target.closest('#backToTimes')) renderAppointmentPicker();
  if (e.target.closest('#editBookingBag')) showCart();
  if (e.target.closest('#earliestSlotBtn')) {
    const providers = profiles.filter(
      (p) => providerMatches(p) && (!providerFilter || p.id === providerFilter),
    );
    for (let i = 0; i < 30; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      const day = localDate(date);
      if (providers.some((p) => availableSlots(p, day).length)) {
        bookingDate = day;
        renderAppointmentPicker();
        toast('Showing the earliest available day. Choose a start time.');
        return;
      }
    }
    toast('No available appointments in the next 30 days.');
  }
});
$('#modalBody').addEventListener('submit', (e) => {
  if (e.target.id !== 'availabilityForm') return;
  e.preventDefault();
  if (!activeProfile || activeProfile.role === 'customer') return;
  const data = new FormData(e.target);
  const enabled = data.get('enabled') === 'on',
    start = data.get('start'),
    end = data.get('end'),
    days = data
      .getAll('days')
      .map(Number)
      .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6);
  if (
    !Number.isFinite(timeMinutes(start)) ||
    !Number.isFinite(timeMinutes(end)) ||
    timeMinutes(start) >= timeMinutes(end) ||
    (enabled && !days.length)
  )
    return toast('Choose valid opening hours and at least one working day.');
  const next = profiles.map((p) =>
    p.id === activeProfile.id ? { ...p, availability: { enabled, start, end, days } } : p,
  );
  if (!save('womenclub-profiles', next)) return;
  profiles = next;
  activeProfile = profiles.find((p) => p.id === activeProfile.id);
  refreshCommunity();
  showAccount();
  toast('Availability saved.');
});
refreshCommunity();

function bookingStatus(b) {
  return b.cancelled
    ? 'cancelled'
    : ['confirmed', 'completed', 'cancelled'].includes(b.status)
      ? b.status
      : 'pending';
}

// Try another reference for this exact service if its external host is unavailable.
$('#serviceGrid').addEventListener(
  'error',
  (event) => {
    const img = event.target,
      id = img.dataset?.servicePhoto;
    if (!id) return;
    const photos = servicePhotos[id],
      next = Number(img.dataset.photoAttempt || 0) + 1;
    if (next >= photos.length) {
      img.hidden = true;
      img.parentElement.classList.add('photo-unavailable');
      return;
    }
    img.dataset.photoAttempt = String(next);
    img.alt = photos[next].alt;
    img.src = photos[next].url;
    const credit = img.parentElement.querySelector('.photo-credit');
    if (credit) credit.href = photos[next].source;
  },
  true,
);
$('#beautyHome').addEventListener('click', (event) => {
  const button = event.target.closest('[data-explore]');
  if (!button) return;
  selected = button.dataset.explore;
  $('#search').value = '';
  render();
  $('#services').scrollIntoView({ behavior: 'smooth' });
});
