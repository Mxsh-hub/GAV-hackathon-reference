export type PwaLanguage = 'Hindi' | 'English' | 'Kannada';
export type PwaLocale = 'hi-IN' | 'en-IN' | 'kn-IN';

export const LANGUAGE_TO_LOCALE: Record<PwaLanguage, PwaLocale> = {
  Hindi: 'hi-IN',
  English: 'en-IN',
  Kannada: 'kn-IN',
};

export const LOCALE_TO_LANGUAGE: Record<PwaLocale, PwaLanguage> = {
  'hi-IN': 'Hindi',
  'en-IN': 'English',
  'kn-IN': 'Kannada',
};

const HINDI_LATIN_MARKERS = new Set([
  'namaste', 'didi', 'behen', 'behn', 'bhai', 'karo', 'karein', 'kijiye', 'chahiye',
  'rupaye', 'rupee', 'rupaiye', 'kapda', 'kapde', 'hisaab', 'sawaal', 'mera', 'meri',
  'mere', 'nahi', 'nahin', 'haan', 'han', 'theek', 'thik', 'dikhao', 'kholo', 'chalao',
  'banao', 'banaye', 'kitna', 'kitne', 'paisa', 'paise', 'kam', 'zyada', 'jyada', 'daam',
  'bhav', 'sahi', 'galat', 'khata', 'bill', 'bhejo', 'bhej', 'bol', 'bolo', 'sunita',
  'kavya', 'meena', 'priya', 'asha', 'tabiyat', 'kharab', 'madad', 'silai', 'baag',
  'din', 'mein', 'ke', 'ka', 'ki', 'hai', 'hain', 'ho', 'aur', 'par', 'se', 'ko',
]);

const KANNADA_LATIN_MARKERS = new Set([
  'namaskara', 'nanna', 'namma', 'beku', 'maadi', 'madi', 'ide', 'illa', 'haudu', 'howdu',
  'saaku', 'rupayi', 'batte', 'kelsa', 'kelasa', 'toorisi', 'torisi', 'sari', 'akka',
  'tangi', 'bere', 'eshtu', 'yenu', 'enu', 'hege', 'yavaga', 'dinagalu', 'dina', 'tumba',
  'kammi', 'hechhu', 'lekkha', 'lekka', 'kodi', 'kalsi', 'kalisi', 'banni', 'hogi', 'nodona',
  'nodi', 'heli', 'matte', 'ondhu', 'eradu', 'mooru', 'nalku', 'aidu', 'baggalu', 'channapatna',
]);

export function classifySpokenText(text: string): {
  language: PwaLanguage;
  locale: PwaLocale;
} {
  const clean = text.trim();
  if (/[\u0C80-\u0CFF]/.test(clean)) {
    return { language: 'Kannada', locale: 'kn-IN' };
  }
  if (/[\u0900-\u097F]/.test(clean)) {
    return { language: 'Hindi', locale: 'hi-IN' };
  }
  const tokens = clean.toLowerCase().match(/[a-z']+/g) ?? [];
  let hiScore = 0;
  let knScore = 0;
  for (const token of tokens) {
    if (HINDI_LATIN_MARKERS.has(token)) hiScore += 1;
    if (KANNADA_LATIN_MARKERS.has(token)) knScore += 1;
  }
  if (knScore > hiScore && knScore >= 1) {
    return { language: 'Kannada', locale: 'kn-IN' };
  }
  if (hiScore > knScore && hiScore >= 1) {
    return { language: 'Hindi', locale: 'hi-IN' };
  }
  return { language: 'English', locale: 'en-IN' };
}

export interface PwaCopy {
  shell: {
    statusLabel: string;
    quoteReview: string;
    allocatedPrefix: string;
    quorumUnlocked: string;
    speakPrompt: string;
    listeningPrefix: string;
    speakBtn: string;
    listeningBtn: string;
    audioBtn: string;
    presetsBtn: string;
    closeBtn: string;
    audioNoteLabel: string;
    playingAudioLabel: string;
  };
  tabs: {
    quote: { primary: string; secondary: string };
    production: { primary: string; secondary: string };
    qa: { primary: string; secondary: string };
    ledger: { primary: string; secondary: string };
  };
  quote: {
    title: string;
    subtitle: string;
    loadLowball: string;
    placeholder: string;
    productLabel: string;
    qtyDeadlineLabel: string;
    buyerOfferLabel: string;
    belowFloorWarning: string;
    meetsFloorOk: string;
    wageCheckLabel: string;
    trueFloorLabel: string;
    counterOffersTitle: string;
    previewTitle: string;
    copyQuote: string;
    sendWhatsapp: string;
    lockOrder: string;
    viewBoard: string;
  };
  production: {
    title: string;
    subtitle: string;
    onTrack: string;
    bottleneckRisk: string;
    daysLeft: string;
    completedLabel: string;
    rescueTitle: string;
    boardTitle: string;
    reportShortfall: string;
    logProgress: string;
    approveRescueBtn: string;
  };
  qa: {
    title: string;
    subtitle: string;
    pendingQa: string;
    uploadPhoto: string;
    loadPreset: string;
    goldenSampleTag: string;
    similarityTitle: string;
    verdictTitle: string;
    approveBatch: string;
    requestRework: string;
  };
  ledger: {
    title: string;
    subtitle: string;
    uploadBill: string;
    loadClothBill: string;
    addCashExpense: string;
    voiceExplainLabel: string;
    bindVoiceBtn: string;
    ledgerFeedTitle: string;
    ledgerFeedSub: string;
    addAdjustment: string;
    downloadSectionTitle: string;
    downloadCsv: string;
    downloadJson: string;
    downloadReport: string;
    payoutBreakdownTitle: string;
    resolveDisputeBtn: string;
    downloadUpiBtn: string;
    downloadLokosBtn: string;
  };
}

export const PWA_COPY: Record<PwaLanguage, PwaCopy> = {
  Hindi: {
    shell: {
      statusLabel: 'स्थिति:',
      quoteReview: 'भाव जाँच',
      allocatedPrefix: 'बाँटा गया',
      quorumUnlocked: 'कोरम अनलॉक',
      speakPrompt: 'बोलकर या ऑडियो भेजकर चलाएँ (हिन्दी / English / ಕನ್ನಡ)',
      listeningPrefix: 'सुन रहे हैं',
      speakBtn: 'बोलें',
      listeningBtn: 'सुन रहे…',
      audioBtn: 'ऑडियो',
      presetsBtn: 'प्रीसेट',
      closeBtn: 'बंद करें',
      audioNoteLabel: 'हिन्दी / हिंग्लिश वॉइस नोट',
      playingAudioLabel: 'वॉइस ऑडियो चल रहा है…',
    },
    tabs: {
      quote: { primary: 'दाम जाँच', secondary: 'Quote Guard' },
      production: { primary: 'काम व मदद', secondary: 'Production' },
      qa: { primary: 'सैंपल जाँच', secondary: 'Day-2 QA' },
      ledger: { primary: 'खाता व कोरम', secondary: 'Ledger' },
    },
    quote: {
      title: 'नया ऑर्डर और सही दाम जाँच',
      subtitle: 'खरीदार का दाम और सही लागत तुरंत जाँचें',
      loadLowball: 'कम दाम उदाहरण भरें',
      placeholder: 'खरीदार का व्हाट्सएप संदेश पेस्ट करें या बोलें…',
      productLabel: 'उत्पाद',
      qtyDeadlineLabel: 'मात्रा व समय',
      buyerOfferLabel: 'खरीदार ऑफर',
      belowFloorWarning: 'चेतावनी: खरीदार का दाम कारीगर की मजदूरी व 8% कपड़ा वेस्टेज से कम है।',
      meetsFloorOk: 'ऑफर सुरक्षित SHG न्यूनतम दाम के बराबर या ऊपर है।',
      wageCheckLabel: 'न्यूनतम मजदूरी जाँच (₹240/दिन)',
      trueFloorLabel: 'सही न्यूनतम कुल लागत',
      counterOffersTitle: '3 सुरक्षित काउंटर-ऑफर विकल्प',
      previewTitle: 'व्हाट्सएप काउंटर-ऑफर संदेश',
      copyQuote: 'कोट कॉपी करें',
      sendWhatsapp: 'व्हाट्सएप पर भेजें',
      lockOrder: 'ऑर्डर लॉक करें और काम बाँटें',
      viewBoard: 'ऑर्डर लॉक · 5-सदस्य बोर्ड देखें',
    },
    production: {
      title: 'लाइव उत्पादन और मध्य-ऑर्डर मदद',
      subtitle: 'काम का हिसाब और देरी होने पर तुरंत री-बैलेंसिंग',
      onTrack: 'समय पर',
      bottleneckRisk: 'देरी का जोखिम',
      daysLeft: 'दिन शेष',
      completedLabel: 'बैग पूरे',
      rescueTitle: 'स्वत: री-बैलेंसिंग पाइपलाइन',
      boardTitle: '5-सदस्य क्षमता व कार्य बोर्ड',
      reportShortfall: 'कमी रिपोर्ट करें',
      logProgress: '+2 पास जोड़ें',
      approveRescueBtn: 'रेस्क्यू प्लान मंज़ूर करें (तीनों अपडेट लागू करें)',
    },
    qa: {
      title: 'डे-2 गोल्डन सैंपल QA गेट',
      subtitle: 'पहले 2 पीस की जाँच — बड़ा नुकसान रोकें',
      pendingQa: 'QA बाकी',
      uploadPhoto: 'फोटो अपलोड करें',
      loadPreset: 'डे-2 सैंपल लोड करें',
      goldenSampleTag: 'गोल्डन सैंपल',
      similarityTitle: 'DINOv2 विज़ुअल मिलान स्कोर',
      verdictTitle: 'क्वालिटी दीदी निर्णय व 70/30 री-वर्क बंटवारा',
      approveBatch: 'बैच पास करें',
      requestRework: 'री-वर्क भेजें',
    },
    ledger: {
      title: 'BOM ऑडिटर, खाता और कोरम',
      subtitle: 'कच्चा बिल जाँच, हैश-चेन खाता और 5/5 वॉइस मंज़ूरी',
      uploadBill: 'बिल अपलोड',
      loadClothBill: '₹19,500 कपड़ा बिल भरें',
      addCashExpense: 'नकद खर्च जोड़ें',
      voiceExplainLabel: '10-सेकंड लीडर वॉइस स्पष्टीकरण',
      bindVoiceBtn: '10 सेकंड वॉइस स्पष्टीकरण खाते में जोड़ें',
      ledgerFeedTitle: 'अपरिवर्तनीय हैश-चेन खाता (Append-Only)',
      ledgerFeedSub: 'एडिट या डिलीट नहीं — हर पंक्ति SHA-256 से जुड़ी है',
      addAdjustment: 'लिंक्ड एडजस्टमेंट जोड़ें',
      downloadSectionTitle: 'खाता और भुगतान रिपोर्ट डाउनलोड करें',
      downloadCsv: 'खाता CSV',
      downloadJson: 'खाता JSON',
      downloadReport: 'प्रिंट/रिपोर्ट',
      payoutBreakdownTitle: 'सदस्य-वार शुद्ध भुगतान तालिका',
      resolveDisputeBtn: 'विवाद सुलझाएँ व पुनः कोरम माँगें',
      downloadUpiBtn: 'UPI भुगतान बैच CSV डाउनलोड करें',
      downloadLokosBtn: 'LokOS ऑर्डर प्रॉफिट वाउचर डाउनलोड करें',
    },
  },
  English: {
    shell: {
      statusLabel: 'Status:',
      quoteReview: 'QUOTE REVIEW',
      allocatedPrefix: 'ALLOCATED',
      quorumUnlocked: 'QUORUM UNLOCKED',
      speakPrompt: 'Speak or upload audio (Hindi / English / Kannada)',
      listeningPrefix: 'Listening',
      speakBtn: 'Speak',
      listeningBtn: 'Listening…',
      audioBtn: 'Audio',
      presetsBtn: 'Presets',
      closeBtn: 'Close',
      audioNoteLabel: 'English Voice Note',
      playingAudioLabel: 'Playing Voice Audio…',
    },
    tabs: {
      quote: { primary: 'Quote Guard', secondary: 'Cost Check' },
      production: { primary: 'Production', secondary: 'Task & Rescue' },
      qa: { primary: 'Day-2 QA', secondary: 'Sample Gate' },
      ledger: { primary: 'Ledger', secondary: 'BOM & Quorum' },
    },
    quote: {
      title: 'Order Intake & FairPrice Guard',
      subtitle: 'Verify buyer price against true floor cost instantly',
      loadLowball: 'Load Lowball Inquiry',
      placeholder: 'Paste WhatsApp message or speak inquiry…',
      productLabel: 'Product',
      qtyDeadlineLabel: 'Quantity & Deadline',
      buyerOfferLabel: 'Buyer Offer',
      belowFloorWarning: 'Warning: Buyer rate cuts artisan wages & material wastage buffer.',
      meetsFloorOk: 'Offer meets protected SHG True Floor.',
      wageCheckLabel: 'State / MGNREGA Wage Check (₹240/day)',
      trueFloorLabel: 'True Floor Total',
      counterOffersTitle: '3 Value-Engineered Counter-Offers',
      previewTitle: 'WhatsApp Counter-Offer Preview',
      copyQuote: 'Copy Quote',
      sendWhatsapp: 'Send WhatsApp Quote',
      lockOrder: 'Confirm Order & Auto-Allocate',
      viewBoard: 'Order Locked · View Live 5-Member Board',
    },
    production: {
      title: 'Live Production & Rescue',
      subtitle: 'Track member completion & handle mid-order shortfalls',
      onTrack: 'ON TRACK',
      bottleneckRisk: 'BOTTLENECK RISK',
      daysLeft: 'Days Left',
      completedLabel: 'bags completed',
      rescueTitle: 'Autonomous Rescue Pipeline',
      boardTitle: '5-Member Capacity & Task Board',
      reportShortfall: 'Report Shortfall',
      logProgress: '+2 Approved',
      approveRescueBtn: 'Approve Rescue Plan (Commit All 3 Updates)',
    },
    qa: {
      title: 'Day-2 Golden Sample QA Gate',
      subtitle: 'Inspect first 2 pieces early — prevent full-batch rejection',
      pendingQa: 'Pending QA',
      uploadPhoto: 'Upload Photo',
      loadPreset: 'Load Day-2 Sample Photo',
      goldenSampleTag: 'Golden Sample',
      similarityTitle: 'DINOv2 Similarity Score',
      verdictTitle: 'Quality Didi Verdict & 70/30 Fair Rework Split',
      approveBatch: 'Approve Batch',
      requestRework: 'Request Rework',
    },
    ledger: {
      title: 'BOM Auditor, Ledger & Quorum',
      subtitle: 'Kaccha bill audit, hash-chained ledger & 5/5 voice quorum',
      uploadBill: 'Upload Bill',
      loadClothBill: 'Load ₹19,500 Cloth Bill',
      addCashExpense: 'Add Cash Entry',
      voiceExplainLabel: '10-Second Leader Voice Explanation',
      bindVoiceBtn: 'Record & Bind 10s Voice Explanation to Ledger',
      ledgerFeedTitle: 'Append-Only Hash-Chained Ledger',
      ledgerFeedSub: 'Zero edit or delete actions — immutable SHA-256 linked rows',
      addAdjustment: 'Add Linked Adjustment',
      downloadSectionTitle: 'Download Ledger & Audit Reports',
      downloadCsv: 'Ledger CSV',
      downloadJson: 'Ledger JSON',
      downloadReport: 'Ledger Report',
      payoutBreakdownTitle: 'Per-Member Itemized Payout Breakdown',
      resolveDisputeBtn: 'Resolve & Re-request Quorum',
      downloadUpiBtn: 'Download UPI Disbursement Batch CSV',
      downloadLokosBtn: 'Download LokOS Order Profit Voucher',
    },
  },
  Kannada: {
    shell: {
      statusLabel: 'ಸ್ಥಿತಿ:',
      quoteReview: 'ದರ ಪರಿಶೀಲನೆ',
      allocatedPrefix: 'ಹಂಚಿಕೆ ಆಗಿದೆ',
      quorumUnlocked: 'ಕೋರಂ ಅನ್‌ಲಾಕ್',
      speakPrompt: 'ಮಾತನಾಡಿ ಅಥವಾ ಆಡಿಯೋ ಕಳುಹಿಸಿ (ಕನ್ನಡ / English / हिन्दी)',
      listeningPrefix: 'ಆಲಿಸುತ್ತಿದೆ',
      speakBtn: 'ಮಾತನಾಡಿ',
      listeningBtn: 'ಆಲಿಸುತ್ತಿದೆ…',
      audioBtn: 'ಆಡಿಯೋ',
      presetsBtn: 'ಪ್ರೀಸೆಟ್',
      closeBtn: 'ಮುಚ್ಚಿ',
      audioNoteLabel: 'ಕನ್ನಡ ಧ್ವನಿ ಸಂದೇಶ',
      playingAudioLabel: 'ಧ್ವನಿ ಪ್ಲೇ ಆಗುತ್ತಿದೆ…',
    },
    tabs: {
      quote: { primary: 'ದರ ರಕ್ಷಣೆ', secondary: 'Quote Guard' },
      production: { primary: 'ಉತ್ಪಾದನೆ', secondary: 'Production' },
      qa: { primary: 'ಮಾದರಿ ಪರೀಕ್ಷೆ', secondary: 'Day-2 QA' },
      ledger: { primary: 'ಖಾತೆ ಮತ್ತು ಕೋರಂ', secondary: 'Ledger' },
    },
    quote: {
      title: 'ಆರ್ಡರ್ ಸ್ವೀಕಾರ ಮತ್ತು ನ್ಯಾಯಬೆಲೆ ರಕ್ಷಣೆ',
      subtitle: 'ಖರೀದಿದಾರರ ದರ ಮತ್ತು ನಿಜವಾದ ವೆಚ್ಚವನ್ನು ತಕ್ಷಣ ಪರಿಶೀಲಿಸಿ',
      loadLowball: 'ಕಡಿಮೆ ದರ ಉದಾಹರಣೆ',
      placeholder: 'ಖರೀದಿದಾರರ ವಾಟ್ಸಾಪ್ ಸಂದೇಶ ಅಂಟಿಸಿ ಅಥವಾ ಮಾತನಾಡಿ…',
      productLabel: 'ಉತ್ಪನ್ನ',
      qtyDeadlineLabel: 'ಪ್ರಮಾಣ ಮತ್ತು ದಿನಗಳು',
      buyerOfferLabel: 'ಖರೀದಿದಾರರ ಆಫರ್',
      belowFloorWarning: 'ಎಚ್ಚರಿಕೆ: ಖರೀದಿದಾರರ ದರವು ಕುಶಲಕರ್ಮಿ ಕೂಲಿ ಮತ್ತು 8% ಬಟ್ಟೆ ವ್ಯರ್ಥಕ್ಕಿಂತ ಕಡಿಮೆ ಇದೆ.',
      meetsFloorOk: 'ಈ ದರವು ಸುರಕ್ಷಿತ SHG ಕನಿಷ್ಠ ಬೆಲೆಗಿಂತ ಸಮ ಅಥವಾ ಹೆಚ್ಚಾಗಿದೆ.',
      wageCheckLabel: 'ರಾಜ್ಯ / ನರೇಗಾ ಕೂಲಿ ಪರೀಕ್ಷೆ (₹240/ದಿನ)',
      trueFloorLabel: 'ಒಟ್ಟು ಕನಿಷ್ಠ ವೆಚ್ಚ (True Floor)',
      counterOffersTitle: '3 ಮೌಲ್ಯ-ರಕ್ಷಿತ ಕೌಂಟರ್-ಆಫರ್‌ಗಳು',
      previewTitle: 'ವಾಟ್ಸಾಪ್ ಕೌಂಟರ್-ಆಫರ್ ಪೂರ್ವವೀಕ್ಷಣೆ',
      copyQuote: 'ಕೋಟ್ ಕಾಪಿ ಮಾಡಿ',
      sendWhatsapp: 'ವಾಟ್ಸಾಪ್‌ಗೆ ಕಳುಹಿಸಿ',
      lockOrder: 'ಆರ್ಡರ್ ಲಾಕ್ ಮಾಡಿ ಮತ್ತು ಹಂಚಿ',
      viewBoard: 'ಆರ್ಡರ್ ಲಾಕ್ · 5-ಸದಸ್ಯ ಬೋರ್ಡ್ ನೋಡಿ',
    },
    production: {
      title: 'ಲೈವ್ ಉತ್ಪಾದನೆ ಮತ್ತು ಮಧ್ಯ-ಆರ್ಡರ್ ನೆರವು',
      subtitle: 'ಕೆಲಸದ ಪ್ರಗತಿ ಮತ್ತು ಕೊರತೆ ಮರು-ಹಂಚಿಕೆ',
      onTrack: 'ಸಮಯಕ್ಕೆ ಸರಿಯಾಗಿದೆ',
      bottleneckRisk: 'ವಿಳಂಬದ ಅಪಾಯ',
      daysLeft: 'ದಿನಗಳು ಬಾಕಿ',
      completedLabel: 'ಬ್ಯಾಗ್‌ಗಳು ಪೂರ್ಣ',
      rescueTitle: 'ಸ್ವಯಂಚಾಲಿತ ರಕ್ಷಣೆ ಪೈಪ್‌ಲೈನ್',
      boardTitle: '5-ಸದಸ್ಯ ಸಾಮರ್ಥ್ಯ ಮತ್ತು ಕೆಲಸ ಬೋರ್ಡ್',
      reportShortfall: 'ಕೊರತೆ ವರದಿ ಮಾಡಿ',
      logProgress: '+2 ಪಾಸ್ ಸೇರಿಸಿ',
      approveRescueBtn: 'ಮರು-ಹಂಚಿಕೆ ಯೋಜನೆ ಅನುಮೋದಿಸಿ (ಎಲ್ಲಾ 3 ಅಪ್‌ಡೇಟ್)',
    },
    qa: {
      title: 'ದಿನ-2 ಗೋಲ್ಡನ್ ಸ್ಯಾಂಪಲ್ QA ಗೇಟ್',
      subtitle: 'ಮೊದಲ 2 ಪೀಸ್ ಪರೀಕ್ಷಿಸಿ — ದೊಡ್ಡ ನಷ್ಟ ತಪ್ಪಿಸಿ',
      pendingQa: 'QA ಬಾಕಿ',
      uploadPhoto: 'ಫೋಟೋ ಅಪ್‌ಲೋಡ್',
      loadPreset: 'ದಿನ-2 ಮಾದರಿ ಫೋಟೋ ಲೋಡ್',
      goldenSampleTag: 'ಗೋಲ್ಡನ್ ಮಾದರಿ',
      similarityTitle: 'DINOv2 ದೃಶ್ಯ ಹೋಲಿಕೆ ಸ್ಕೋರ್',
      verdictTitle: 'ಕ್ವಾಲಿಟಿ ದೀದಿ ತೀರ್ಪು ಮತ್ತು 70/30 ರಿವರ್ಕ್ ಹಂಚಿಕೆ',
      approveBatch: 'ಬ್ಯಾಚ್ ಅನುಮೋದಿಸಿ',
      requestRework: 'ರಿವರ್ಕ್ ಕಳುಹಿಸಿ',
    },
    ledger: {
      title: 'BOM ಆಡಿಟರ್, ಖಾತೆ ಮತ್ತು ಕೋರಂ',
      subtitle: 'ಕಚ್ಚಾ ಬಿಲ್ ತಪಾಸಣೆ, ಹ್ಯಾಶ್-ಚೈನ್ ಖಾತೆ ಮತ್ತು 5/5 ಧ್ವನಿ ಒಪ್ಪಿಗೆ',
      uploadBill: 'ಬಿಲ್ ಅಪ್‌ಲೋಡ್',
      loadClothBill: '₹19,500 ಬಟ್ಟೆ ಬಿಲ್ ಲೋಡ್',
      addCashExpense: 'ನಗದು ಖರ್ಚು ಸೇರಿಸಿ',
      voiceExplainLabel: '10-ಸೆಕೆಂಡ್ ಲೀಡರ್ ಧ್ವನಿ ವಿವರಣೆ',
      bindVoiceBtn: '10 ಸೆಕೆಂಡ್ ಧ್ವನಿ ವಿವರಣೆಯನ್ನು ಖಾತೆಗೆ ಸೇರಿಸಿ',
      ledgerFeedTitle: 'ಬದಲಾಯಿಸಲಾಗದ ಹ್ಯಾಶ್-ಚೈನ್ ಖಾತೆ',
      ledgerFeedSub: 'ತಿದ್ದುಪಡಿ ಅಥವಾ ಅಳಿಸುವಿಕೆ ಇಲ್ಲ — SHA-256 ಲಿಂಕ್',
      addAdjustment: 'ಲಿಂಕ್ಡ್ ಹೊಂದಾಣಿಕೆ ಸೇರಿಸಿ',
      downloadSectionTitle: 'ಖಾತೆ ಮತ್ತು ವರದಿ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',
      downloadCsv: 'ಖಾತೆ CSV',
      downloadJson: 'ಖಾತೆ JSON',
      downloadReport: 'ಖಾತೆ ವರದಿ',
      payoutBreakdownTitle: 'ಸದಸ್ಯರ ವಿವರವಾದ ಪಾವತಿ ಪಟ್ಟಿ',
      resolveDisputeBtn: 'ವಿವಾದ ಬಗೆಹರಿಸಿ ಮತ್ತು ಮರು-ಕೋರಂ ಕೇಳಿ',
      downloadUpiBtn: 'UPI ಪಾವತಿ ಬ್ಯಾಚ್ CSV ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',
      downloadLokosBtn: 'LokOS ಆರ್ಡರ್ ಲಾಭ ವೋಚರ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',
    },
  },
};

export function buildQuoteAudioText(params: {
  lang: PwaLanguage;
  buyerOfferRs: number;
  floorTotalRs: number;
  floorUnitRs: number;
  deficitRs: number;
}): { spokenText: string; transcript: string } {
  const { lang, buyerOfferRs, floorTotalRs, floorUnitRs, deficitRs } = params;
  const under = deficitRs < 0;
  const absDeficit = Math.abs(deficitRs);
  if (lang === 'Kannada') {
    if (under) {
      return {
        spokenText: `ಎಚ್ಚರಿಕೆ ಅಕ್ಕ. ಖರೀದಿದಾರರ ${buyerOfferRs} ರೂಪಾಯಿ ಆಫರ್ ಕನಿಷ್ಠ ಬೆಲೆ ${floorTotalRs} ರೂಪಾಯಿ ಗಿಂತ ${absDeficit} ರೂಪಾಯಿ ಕಡಿಮೆ ಇದೆ. ಸರಿಯಾದ ದರ ಪ್ರತಿ ಬ್ಯಾಗ್‌ಗೆ ${floorUnitRs} ರೂಪಾಯಿ.`,
        transcript: `ಎಚ್ಚರಿಕೆ: ₹${buyerOfferRs.toLocaleString('en-IN')} ಆಫರ್ ಕನಿಷ್ಠ ಬೆಲೆಗಿಂತ ₹${absDeficit.toLocaleString('en-IN')} ಕಡಿಮೆ ಇದೆ. ಸರಿಯಾದ ದರ ₹${floorUnitRs}/ಬ್ಯಾಗ್ (₹${floorTotalRs.toLocaleString('en-IN')}).`,
      };
    }
    return {
      spokenText: `ಶುಭ ಸುದ್ದಿ ಅಕ್ಕ. ${buyerOfferRs} ರೂಪಾಯಿ ಆಫರ್ ಸುರಕ್ಷಿತ ಕನಿಷ್ಠ ದರ ${floorUnitRs} ರೂಪಾಯಿ ಪ್ರತಿ ಬ್ಯಾಗ್‌ಗೆ ಸರಿಹೊಂದುತ್ತದೆ.`,
      transcript: `₹${buyerOfferRs.toLocaleString('en-IN')} ಆಫರ್ ಸುರಕ್ಷಿತ ಕನಿಷ್ಠ ಬೆಲೆ ₹${floorUnitRs}/ಬ್ಯಾಗ್ (₹${floorTotalRs.toLocaleString('en-IN')}) ಗೆ ಸರಿಹೊಂದುತ್ತದೆ.`,
    };
  }
  if (lang === 'English') {
    if (under) {
      return {
        spokenText: `Alert Didi. Buyer offer of ${buyerOfferRs} rupees is ${absDeficit} rupees below the true floor of ${floorTotalRs} rupees. Fair protected rate is ${floorUnitRs} rupees per bag.`,
        transcript: `Alert: ₹${buyerOfferRs.toLocaleString('en-IN')} offer is ₹${absDeficit.toLocaleString('en-IN')} below true floor. Fair protected rate is ₹${floorUnitRs}/bag (₹${floorTotalRs.toLocaleString('en-IN')}).`,
      };
    }
    return {
      spokenText: `Good news Didi. The buyer offer of ${buyerOfferRs} rupees protects our minimum wage and true floor of ${floorUnitRs} rupees per bag.`,
      transcript: `₹${buyerOfferRs.toLocaleString('en-IN')} offer protects full artisan wages & true floor of ₹${floorUnitRs}/bag (₹${floorTotalRs.toLocaleString('en-IN')}).`,
    };
  }
  if (under) {
    return {
      spokenText: `Savadhan Didi. Buyer ka ${buyerOfferRs} rupaye ka offer true floor ${floorTotalRs} se ${absDeficit} rupaye kam hai. Sahi rate ${floorUnitRs} rupaye per bag hai.`,
      transcript: `दीदी, ₹${buyerOfferRs.toLocaleString('en-IN')} का ऑफर सही लागत से ₹${absDeficit.toLocaleString('en-IN')} कम है। 8% वेस्टेज व 6% लीडर शुल्क जोड़कर सही न्यूनतम दाम ₹${floorUnitRs}/बैग (₹${floorTotalRs.toLocaleString('en-IN')}) है।`,
    };
  }
  return {
    spokenText: `Shubh samachar Didi. Buyer ka ${buyerOfferRs} rupaye ka offer sahi floor ${floorUnitRs} rupaye per bag ke anuroop hai.`,
    transcript: `₹${buyerOfferRs.toLocaleString('en-IN')} का ऑफर सुरक्षित न्यूनतम दाम ₹${floorUnitRs}/बैग (₹${floorTotalRs.toLocaleString('en-IN')}) के अनुरूप है।`,
  };
}

export function buildQuotePreviewText(params: {
  lang: PwaLanguage;
  label: string;
  quantity: number;
  unitPriceFormatted: string;
  totalPriceFormatted: string;
  specNote: string;
}): string {
  const { lang, label, quantity, unitPriceFormatted, totalPriceFormatted, specNote } = params;
  if (lang === 'Kannada') {
    return `ನಮಸ್ಕಾರ! ಉಜಾಲಾ ಮಹಿಳಾ SHG ನ್ಯಾಯಬೆಲೆ ಕೋಟ್ (${label}): ${quantity} ಬ್ಯಾಗ್ @ ${unitPriceFormatted}/ಪೀಸ್ = ${totalPriceFormatted}. ${specNote}. ಸಂಪೂರ್ಣ ಕೂಲಿ ಮತ್ತು 6% SHG ನಿರ್ವಹಣೆ ಒಳಗೊಂಡಿದೆ.`;
  }
  if (lang === 'English') {
    return `Hello! Ujala Mahila SHG fair quote (${label}): ${quantity} bags @ ${unitPriceFormatted}/pc = ${totalPriceFormatted}. ${specNote}. Protects full artisan wages & 6% SHG coordination.`;
  }
  return `नमस्ते! उजाला महिला SHG सही कोट (${label}): ${quantity} बैग @ ${unitPriceFormatted}/पीस = ${totalPriceFormatted}। ${specNote}। कारीगर की पूरी मजदूरी व 6% संचालन शुल्क सुरक्षित।`;
}
