import pochampallyImg from '../assets/images/craft_pochampally_ikat_1794607645937.jpg';
import moradabadImg from '../assets/images/craft_moradabad_brass_1794607646840.jpg';
import channapatnaImg from '../assets/images/craft_channapatna_toys_1794607646527.jpg';
import { CraftProfile, FieldResearchItem } from '../types/sutra';

export const CRAFT_PROFILES: CraftProfile[] = [
  {
    id: 'pochampally-ikat',
    craftName: 'Pochampally Telia Rumal Double Ikat Silk Dupatta',
    shortName: 'Pochampally Ikat Weaver',
    category: 'Handloom Weaving',
    giTag: 'GI-004-TG (Pochampally Ikat, Telangana)',
    clusterLocation: 'Bhoodan Pochampally, Yadadri Bhuvanagiri, Telangana',
    imageUrl: pochampallyImg,
    makerProceedsShare: 94,
    unitLabel: 'dupatta',
    defaultOrderQty: 30,
    noteBox: {
      left: 69,
      top: 63,
      width: 19,
      height: 24,
      rotateDeg: 18,
    },
    sam2Polygon: 'polygon(8% 58%, 41% 38%, 80% 49%, 63% 85%, 24% 72%)',
    household: {
      masterArtisan: {
        name: 'Ramaiah Koli',
        age: 58,
        role: 'Master Pit-Loom Weaver (38 yrs experience)',
        device: 'WhatsApp Voice / Basic IVR Feature Phone',
        language: 'Telugu (Telangana Dialect)',
      },
      digitalHandler: {
        name: 'Kavya Koli',
        age: 21,
        relation: 'Niece (B.Com Student)',
        role: 'UPI Escrow, Inventory & IndiaPost QR Handler',
        device: 'Android Smartphone',
      },
    },
    voiceTranscript: {
      originalDialect:
        'ఈ తేలియా రుమాలు దుపట్టా స్వచ్ఛమైన మల్బరీ పట్టుతో నేసింది. ఆముదం నూనె, సహజ రంగులతో 12 రోజులు చిటికి కట్టి రంగు అద్దాము.',
      romanized:
        'Ee Telia Rumal dupatta swachamaina mulberry pattu tho nesindi. Amudam noone, sahaja rangulatho 12 rojulu chitiki katti rangu addamu.',
      englishTranslation:
        "This Telia Rumal dupatta is woven with pure mulberry silk. We treated the yarn with castor oil and natural alizarin dyes, spending 12 days tying the intricate 'Chitiki' resist knots before putting it on the pit loom.",
      speechLang: 'te-IN',
    },
    regionalLabels: {
      languageName: 'తెలుగు (Telugu)',
      priceCardHeader: 'సూత్ర ధర కార్డు · 3-స్థాయిల విలువ',
      floorLabel: 'కనీస ఖర్చు ధర (Floor)',
      wholesaleLabel: 'సరైన టోకు ధర (Wholesale)',
      retailLabel: 'బుటీక్ రిటైల్ ధర (Retail)',
      traderLabel: 'దళారి ఆఫర్ (తిరస్కరించబడింది)',
      approvalTitle: 'సూత్ర కొత్త బల్క్ ఆర్డర్ ప్రతిపాదన',
      approveBtn: 'ఆర్డర్ ఆమోదించండి',
      changeBtn: 'నిబంధనలు మార్చండి',
    },
    visionCalibration: {
      referenceObject: '₹100 Indian Currency Note (66mm × 142mm)',
      scaleFactor: '14.4 px/mm',
      whiteBalanceShift: '-1,380K (Warm Tungsten Indoor → D65 Daylight)',
      measuredDimensions: '245 cm × 92 cm',
      weaveCountDetected: '120 EPI × 110 PPI Double Ikat',
      pixelFidelityScore: '100% Original Pixels (0% Generative Alteration)',
      provenanceTerms: [
        {
          dialectTerm: 'Telia Rumal',
          script: 'తేలియా రుమాలు',
          giRecord: 'GI-004-TG §3.2 Oil-Treated Yarn Craft',
          meaning: 'Castor oil & sweet-ash pre-treatment before alizarin dyeing',
        },
        {
          dialectTerm: 'Chitiki',
          script: 'చిటికి',
          giRecord: 'GI-004-TG §4.1 Double-Ikat Resist Knotting',
          meaning: 'Hand-tied warp and weft resist bundles creating grid geometry',
        },
        {
          dialectTerm: 'Amudam Noone',
          script: 'ఆముదం నూనె',
          giRecord: 'GI-004-TG §2.4 Natural Mordant Specification',
          meaning: 'Cold-pressed castor oil bath yielding deep crimson permanence',
        },
      ],
    },
    pricingOracle: {
      localTraderOffer: 1750,
      costBreakdown: {
        rawMaterial: 1150,
        rawMaterialLabel: 'Pure Mulberry Silk + Natural Alizarin/Iron Dyes',
        hiddenHouseholdLabor: 650,
        hiddenHouseholdLabel: '18 hrs Yarn Winding & Chitiki Tie-Dyeing (Spouse & Niece)',
        masterLoomLabor: 1100,
        masterLoomLabel: '24 hrs Pit-Loom Weaving',
        defaultMasterDays: 3,
        defaultDailyWage: 367,
      },
      walkAwayFloor: 2900,
      recommendedWholesale: 3450,
      recommendedRetail: 5400,
      marketComps: [
        { platform: 'ONDC Open Network', title: 'Certified Pochampally Silk Dupatta', price: 4950 },
        { platform: 'Jaypore', title: 'Handwoven Telia Rumal Double Ikat Stole', price: 6200 },
        { platform: 'Okhai', title: 'Artisanal Pure Silk Ikat Dupatta', price: 5300 },
        { platform: 'Golconda Handicrafts Emporium', title: 'GI Tagged Telia Silk', price: 4800 },
      ],
    },
    capacityAndSwarm: {
      singleLoomWeeklyCapacity: 2,
      advanceRequiredPercent: 35,
      clusterPeers: [
        { id: 'P1', name: 'Lakshmaniah V.', distance: '120m away', weeklyCapacity: 2, status: 'Available' },
        { id: 'P2', name: 'Padma & Suresh Looms', distance: '250m away', weeklyCapacity: 3, status: 'Available' },
        { id: 'P3', name: 'Narsimha Handlooms', distance: '400m away', weeklyCapacity: 2, status: 'Available' },
        { id: 'P4', name: 'Malleshwaram Weaver Co.', distance: '600m away', weeklyCapacity: 3, status: 'Available' },
      ],
    },
  },
  {
    id: 'moradabad-brass',
    craftName: 'Hand-Engraved Marori Nakashi Brass Urli Vessel',
    shortName: 'Moradabad Brass Artisan',
    category: 'Metal Craft',
    giTag: 'GI-119-UP (Moradabad Metal Craft, Uttar Pradesh)',
    clusterLocation: 'Peetal Nagri, Moradabad, Uttar Pradesh',
    imageUrl: moradabadImg,
    makerProceedsShare: 93,
    unitLabel: 'urli vessel',
    defaultOrderQty: 24,
    noteBox: {
      left: 55,
      top: 61,
      width: 34,
      height: 27,
      rotateDeg: 14,
    },
    sam2Polygon: 'polygon(26% 32%, 73% 32%, 74% 58%, 62% 65%, 36% 65%, 25% 55%)',
    household: {
      masterArtisan: {
        name: 'Ustad Farooq Ahmad',
        age: 62,
        role: 'Master Qalam-Kari Chisel Engraver',
        device: 'WhatsApp Voice / Feature Phone',
        language: 'Urdu / Hindustani',
      },
      digitalHandler: {
        name: 'Zoya Ahmad',
        age: 23,
        relation: 'Daughter (Diploma in Design)',
        role: 'Digital Catalog & Export Packaging Coordinator',
        device: 'Android Smartphone',
      },
    },
    voiceTranscript: {
      originalDialect:
        'यह 4.2 किलो ठोस पीतल का उरली है। इसमें मशीन की छपाई नहीं है—पूरे 5 दिन हाथ की कलम और हथौड़ी से बारीक मरोड़ी नक्काशी की गई है।',
      romanized:
        'Yeh 4.2 kilo thos peetal ka urli hai. Ismein machine ki chhapai nahi hai—poore 5 din haath ki qalam aur hathaudi se bareek Marori nakashi ki gayi hai.',
      englishTranslation:
        'This is a 4.2 kg solid sand-cast brass Urli. There is zero machine stamping or acid etching—it took 5 full days of hand-chiseling using a steel qalam and hammer to carve the fine Marori floral motifs.',
      speechLang: 'hi-IN',
    },
    regionalLabels: {
      languageName: 'हिन्दी / उर्दू (Hindustani)',
      priceCardHeader: 'सूत्र मूल्य कार्ड · 3-स्तरीय कीमत',
      floorLabel: 'न्यूनतम लागत (Walk-Away Floor)',
      wholesaleLabel: 'उचित थोक दर (Wholesale)',
      retailLabel: 'बुटीक खुदरा मूल्य (Retail)',
      traderLabel: 'स्थानीय व्यापारी प्रस्ताव (अस्वीकृत)',
      approvalTitle: 'सूत्र नया थोक ऑर्डर प्रस्ताव',
      approveBtn: 'ऑर्डर मंज़ूर करें',
      changeBtn: 'शर्तें बदलें',
    },
    visionCalibration: {
      referenceObject: '₹100 Indian Currency Note (66mm × 142mm)',
      scaleFactor: '11.8 px/mm',
      whiteBalanceShift: '-950K (Specular Brass Glare Normalized)',
      measuredDimensions: '34 cm Diameter × 14 cm Height (Weight: 4.2 kg)',
      weaveCountDetected: 'Hand-Chiseled Groove Depth: 0.8mm Verified',
      pixelFidelityScore: '100% Original Pixels (0% Generative Alteration)',
      provenanceTerms: [
        {
          dialectTerm: 'Marori Nakashi',
          script: 'मरोड़ी नक्काशी',
          giRecord: 'GI-119-UP §4.3 Fine Floral Chisel Engraving',
          meaning: 'Continuous scrolling creeper & blossom motifs carved without stencils',
        },
        {
          dialectTerm: 'Qalam & Hathaudi',
          script: 'कलम और हथौड़ी',
          giRecord: 'GI-119-UP §2.1 Hand-Tool Verification',
          meaning: 'Tempered steel micro-chisels struck manually, leaving authentic tool facets',
        },
        {
          dialectTerm: 'Thos Peetal',
          script: 'ठोस पीतल',
          giRecord: 'GI-119-UP §1.8 Sand-Cast Brass Ingot Grade',
          meaning: '4.2 kg heavy-gauge virgin alloy sand-cast in Peetal Nagri',
        },
      ],
    },
    pricingOracle: {
      localTraderOffer: 2100,
      costBreakdown: {
        rawMaterial: 1680,
        rawMaterialLabel: '4.2 kg Heavy Gauge Ingot Brass + Natural Lacquer',
        hiddenHouseholdLabor: 450,
        hiddenHouseholdLabel: 'Sand-Mold Prep, Coal Firing & Hand Buffing (2 Family Members)',
        masterLoomLabor: 1400,
        masterLoomLabel: '36 hrs Hand-Chisel Marori Engraving',
        defaultMasterDays: 5,
        defaultDailyWage: 280,
      },
      walkAwayFloor: 3530,
      recommendedWholesale: 4200,
      recommendedRetail: 6800,
      marketComps: [
        { platform: 'ONDC Open Network', title: 'GI Moradabad Engraved Brass Urli 13-inch', price: 5900 },
        { platform: 'Jaypore', title: 'Heirloom Hand-Carved Nakashi Brass Bowl', price: 7400 },
        { platform: 'Etsy Boutique', title: 'Artisan Hammered & Engraved Indian Brass Urli', price: 8200 },
      ],
    },
    capacityAndSwarm: {
      singleLoomWeeklyCapacity: 3,
      advanceRequiredPercent: 40,
      clusterPeers: [
        { id: 'M1', name: 'Haji Rashid Engravers', distance: '80m away', weeklyCapacity: 3, status: 'Available' },
        { id: 'M2', name: 'Salim Brothers Foundry', distance: '190m away', weeklyCapacity: 4, status: 'Available' },
        { id: 'M3', name: 'Iqbal Nakashi Karkhana', distance: '310m away', weeklyCapacity: 3, status: 'Available' },
      ],
    },
  },
  {
    id: 'channapatna-toys',
    craftName: 'Channapatna Natural Vegetable-Dyed Wrightia Wood Heritage Train & Pillar Set',
    shortName: 'Channapatna Toy Maker',
    category: 'Wood & Lac Turnery',
    giTag: 'GI-023-KA (Channapatna Toys & Dolls, Karnataka)',
    clusterLocation: 'Channapatna, Ramanagara District, Karnataka',
    imageUrl: channapatnaImg,
    makerProceedsShare: 95,
    unitLabel: 'heritage set',
    defaultOrderQty: 60,
    noteBox: {
      left: 59,
      top: 59,
      width: 33,
      height: 30,
      rotateDeg: 22,
    },
    sam2Polygon: 'polygon(14% 38%, 63% 29%, 80% 31%, 79% 62%, 52% 76%, 16% 62%)',
    household: {
      masterArtisan: {
        name: 'Nanjundaiah M.',
        age: 54,
        role: 'Master Hand-Lathe & Natural Lac Artisan',
        device: 'WhatsApp Voice / Basic Smartphone',
        language: 'Kannada',
      },
      digitalHandler: {
        name: 'Darshan M.',
        age: 19,
        relation: 'Son (ITI Diploma Student)',
        role: 'WhatsApp Catalog, Shipping & Payment Handler',
        device: 'Android Smartphone',
      },
    },
    voiceTranscript: {
      originalDialect:
        'ಇದು ಪಳಗಿಸಿದ ಆಲೆಮರದ (Aale Mara) ಕಟ್ಟಿಗೆಯಿಂದ ಮಾಡಿದ ಆಟಿಕೆ. ಅರಿಶಿನ, ನೀಲಿ ಮತ್ತು ಕುಂಕುಮದ ನೈಸರ್ಗಿಕ ಬಣ್ಣಗಳನ್ನು ಅರಗಿನ ಜೊತೆ ಬೆರೆಸಿ ತಾಳೆಗರಿಯಿಂದ ಪಾಲಿಶ್ ಮಾಡಿದ್ದೇವೆ.',
      romanized:
        'Idu palagisida Aale Mara kattigeyinda madida aatike. Arishina, neeli mattu kunkumada naisargika bannagalannu aragina jote beresi taalegariyinda polish madiddeve.',
      englishTranslation:
        'This heirloom set is turned from seasoned Wrightia tinctoria (Aale Mara) ivory wood. We fused natural turmeric, indigo, and kumkum pigments into heated lac sticks and buffed it to a high gloss using screw-pine leaves—100% child-safe and non-toxic.',
      speechLang: 'kn-IN',
    },
    regionalLabels: {
      languageName: 'ಕನ್ನಡ (Kannada)',
      priceCardHeader: 'ಸೂತ್ರ ಬೆಲೆ ಕಾರ್ಡ್ · 3-ಹಂತದ ಮೌಲ್ಯ',
      floorLabel: 'ಕನಿಷ್ಠ ವೆಚ್ಚದ ಬೆಲೆ (Floor)',
      wholesaleLabel: 'ನ್ಯಾಯಯುತ ಸಗಟು ದರ (Wholesale)',
      retailLabel: 'ಬುಟೀಕ್ ಚಿಲ್ಲರೆ ಬೆಲೆ (Retail)',
      traderLabel: 'ಮಧ್ಯವರ್ತಿ ದರ (ತಿರಸ್ಕರಿಸಲಾಗಿದೆ)',
      approvalTitle: 'ಸೂತ್ರ ಹೊಸ ಬಲ್ಕ್ ಆರ್ಡರ್ ಪ್ರಸ್ತಾವನೆ',
      approveBtn: 'ಆರ್ಡರ್ ಅನುಮೋದಿಸಿ',
      changeBtn: 'ಷರತ್ತು ಬದಲಿಸಿ',
    },
    visionCalibration: {
      referenceObject: '₹100 Indian Currency Note (66mm × 142mm)',
      scaleFactor: '15.1 px/mm',
      whiteBalanceShift: '-820K (True Vegetable Pigment Calibration)',
      measuredDimensions: '42 cm Length × 11 cm Height (14 Interlocking Pieces)',
      weaveCountDetected: 'Natural Lac Gloss Uniformity: 98.4% Verified',
      pixelFidelityScore: '100% Original Pixels (0% Generative Alteration)',
      provenanceTerms: [
        {
          dialectTerm: 'Aale Mara',
          script: 'ಆಲೆಮರ',
          giRecord: 'GI-023-KA §2.1 Wrightia Tinctoria Timber',
          meaning: 'Fine-grained ivory wood seasoned 6 months to prevent cracking',
        },
        {
          dialectTerm: 'Aragu & Arishina',
          script: 'ಅರಗು ಮತ್ತು ಅರಿಶಿನ',
          giRecord: 'GI-023-KA §3.4 Non-Toxic Shellac & Turmeric',
          meaning: 'Food-grade resin fused with turmeric, indigo & kumkum dyes',
        },
        {
          dialectTerm: 'Taalegari Polish',
          script: 'ತಾಳೆಗರಿ ಪಾಲಿಶ್',
          giRecord: 'GI-023-KA §4.2 Screw-Pine Leaf Friction Gloss',
          meaning: 'Friction heat on spinning lathe seals natural lacquer without varnish',
        },
      ],
    },
    pricingOracle: {
      localTraderOffer: 550,
      costBreakdown: {
        rawMaterial: 320,
        rawMaterialLabel: 'Seasoned Wrightia Ivory Wood + Natural Shellac & Vegetable Dyes',
        hiddenHouseholdLabor: 240,
        hiddenHouseholdLabel: 'Wood Seasoning, Lac-Stick Mixing & Screw-Pine Leaf Buffing',
        masterLoomLabor: 420,
        masterLoomLabel: '8 hrs Precision Turning & Assembly',
        defaultMasterDays: 1,
        defaultDailyWage: 420,
      },
      walkAwayFloor: 980,
      recommendedWholesale: 1250,
      recommendedRetail: 2150,
      marketComps: [
        { platform: 'ONDC Open Network', title: 'GI Channapatna Non-Toxic Wooden Train Set', price: 1950 },
        { platform: 'Okhai', title: 'Handcrafted Vegetable-Dye Wooden Heirloom Set', price: 2300 },
        { platform: 'Cauvery Handicrafts Emporium', title: 'Authentic Channapatna Lacware Set', price: 2100 },
      ],
    },
    capacityAndSwarm: {
      singleLoomWeeklyCapacity: 10,
      advanceRequiredPercent: 30,
      clusterPeers: [
        { id: 'C1', name: 'Kaveri Lacware Household', distance: '95m away', weeklyCapacity: 12, status: 'Available' },
        { id: 'C2', name: 'Siddaramaiah Wood Craft', distance: '210m away', weeklyCapacity: 10, status: 'Available' },
        { id: 'C3', name: 'Neelambika Artisan SHG', distance: '340m away', weeklyCapacity: 15, status: 'Available' },
      ],
    },
  },
];

export const FIELD_RESEARCH_INSIGHTS: FieldResearchItem[] = [
  {
    id: 'fr-1',
    number: '01',
    question: 'Why do rural artisans abandon conventional SaaS dashboards and marketplace apps within 48 hours?',
    fieldFinding:
      'Master weavers and engravers work in dimly lit workshops with stained hands and zero English typing literacy. Requiring 18-field web forms, SKU uploads, and GST/shipping portals recreates the exact bureaucratic barrier that forces them back to local middlemen.',
    designSolution:
      'Zero-UI Voice & Video Ingestion: The master artisan only records a 15-second WhatsApp video or answers a 3-button IVR call in their regional dialect, placing a ₹100 note beside the craft for automatic scale and color calibration.',
    metricProof: '15s capture time vs 42 mins average marketplace listing effort',
    targetPaneAction: {
      label: 'Test Master Phone Simulator',
      persona: 'master',
      channel: 'whatsapp',
    },
  },
  {
    id: 'fr-2',
    number: '02',
    question: 'Who actually handles smartphones, UPI reconciliation, and courier dispatch inside an artisan household?',
    fieldFinding:
      'While the 58-year-old master craftsperson holds craft authority and pricing veto power, a younger family member (niece, daughter, or son) routinely manages Android smartphones, UPI alerts, and parcel handoffs.',
    designSolution:
      'Dual-Number Household Architecture: Decision authority stays locked to the Master Craftsperson’s voice/WhatsApp approval card, while UPI Escrow receipts and printable IndiaPost/ONDC QR labels route automatically to the Digital Handler’s phone.',
    metricProof: '100% master veto control with zero administrative friction',
    targetPaneAction: {
      label: 'Switch to Digital Handler Phone',
      persona: 'handler',
    },
  },
  {
    id: 'fr-3',
    number: '03',
    question: 'Why do generic AI product enhancers destroy buyer trust and trigger costly handcrafted returns?',
    fieldFinding:
      'Generative image "studio enhancers" hallucinate synthetic silk sheens, erase hand-chisel facets, and distort dye tones—causing B2B boutique buyers to reject shipments as "not matching photos".',
    designSolution:
      'Truth-First Pixel-Locked Pipeline: OpenCV reads the ₹100 note (66×142mm) for exact millimeter scale and D65 white-balance shift; SAM-2 isolates only the background while locking 100% of craft pixels intact, paired with a mandatory Handmade Variance Clause.',
    metricProof: '0.0% generative pixel alteration across all catalog assets',
    targetPaneAction: {
      label: 'Inspect Vision Calibration',
      agentTab: 'vision',
    },
  },
  {
    id: 'fr-4',
    number: '04',
    question: 'Why do artisans unknowingly accept below-subsistence bulk offers from traders?',
    fieldFinding:
      'Household pre-loom labor—such as 18 hours of yarn winding, Chitiki knot tying, sand-mold preparation, or screw-pine buffing done by spouses and relatives—is treated as invisible unpaid work, masking true unit cost.',
    designSolution:
      'Dual-Engine Market Rate Oracle: Combines a bottom-up true-cost calculator (explicitly surfacing hidden household labor) with top-down live scraping across ONDC, Jaypore, Okhai, and State Emporiums to lock a hard Walk-Away Floor.',
    metricProof: '97% average uplift vs local trader offer (₹3,450 vs ₹1,750)',
    targetPaneAction: {
      label: 'Open Market Rate Oracle',
      agentTab: 'pricing',
    },
  },
  {
    id: 'fr-5',
    number: '05',
    question: 'How can a single rural weaver fulfill a 30-unit boutique export order without going into predatory debt?',
    fieldFinding:
      'Single-loom capacity (2 dupattas/week) means bulk orders exceed one family’s deadline, and artisans lack ₹35,000+ working capital to buy raw mulberry silk or brass ingots upfront without borrowing at 5%/month from traders.',
    designSolution:
      'Cluster-Swarm Coordinator + Mandatory Advance Escrow: Agent 4 splits excess volume across 4–5 verified neighboring households in the same GI cluster, pools 1 unified IndiaPost pickup, and enforces a 30–40% UPI raw-material advance before work begins.',
    metricProof: '5x fulfillment throughput with 0% informal moneylender debt',
    targetPaneAction: {
      label: 'View Cluster Swarm Map',
      agentTab: 'swarm',
    },
  },
  {
    id: 'fr-6',
    number: '06',
    question: 'How does SUTRA prove authenticity to global buyers without forcing artisans onto proprietary walled gardens?',
    fieldFinding:
      'Traditional export middlemen strip the maker’s identity so buyers cannot reorder directly, while artisanal villages remain invisible to open digital commerce.',
    designSolution:
      'Living Craft Passport + ONDC Beckn Protocol: Every order ships with per-piece Maker QR codes linking the physical craft to the exact household’s dialect voice story, GI registry clause, and transparent 93–95% direct payout split.',
    metricProof: '94% average order proceeds retained directly by artisan households',
    targetPaneAction: {
      label: 'Inspect ONDC & Bhashini Payloads',
    },
  },
];
