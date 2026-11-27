const express = require("express");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

const GLOSSARY = [
  {
    term: "Tehsildar / Mamlatdar",
    category: "Revenue Authority",
    en: "A Gazetted revenue officer at the Tehsil/Taluka level authorized to issue official Income, Caste, and Domicile certificates.",
    hi: "तहसील स्तर का राजपत्रित राजस्व अधिकारी, जो आय, जाति और निवास प्रमाण पत्र जारी करने के लिए अधिकृत होता है।",
    tip: "Apply via your state e-District portal or CSC (Common Service Centre) for digitally signed certificates.",
  },
  {
    term: "SDM (Sub-Divisional Magistrate)",
    category: "Revenue Authority",
    en: "A senior administrative officer above the Tehsildar who countersigns or issues Caste, Income, and Domicile certificates in many states.",
    hi: "तहसीलदार से वरिष्ठ प्रशासनिक अधिकारी जो कई राज्यों में जाति, आय और निवास प्रमाण पत्र जारी या सत्यापित करते हैं।",
    tip: "Central government scholarships and UPSC/SSC forms often specify SDM-level or above for OBC/SC/ST certificates.",
  },
  {
    term: "Non-Creamy Layer (NCL)",
    category: "Category Eligibility",
    en: "An OBC sub-classification certifying that the applicant's family income and status fall below the government threshold for reservation benefits.",
    hi: "ओबीसी (OBC) श्रेणी का वह प्रमाण पत्र जो दर्शाता है कि परिवार की आय निर्धारित सीमा से कम है और आवेदक आरक्षण लाभ के पात्र हैं।",
    tip: "OBC-NCL certificates typically require renewal every financial year.",
  },
  {
    term: "EWS (Economically Weaker Section)",
    category: "Category Eligibility",
    en: "A category for General-category applicants whose annual family income and assets fall below the central/state government limit.",
    hi: "सामान्य वर्ग के आर्थिक रूप से कमजोर आवेदकों की श्रेणी, जिनकी पारिवारिक आय और संपत्ति सरकार द्वारा तय सीमा से कम हो।",
    tip: "EWS Income & Asset certificates are valid for a single financial year (April 1 to March 31).",
  },
  {
    term: "Bonafide Student Certificate",
    category: "Academic Document",
    en: "An official letter issued on college/school letterhead confirming that the student is currently enrolled in a specific course and academic year.",
    hi: "स्कूल या कॉलेज के लेटरहेड पर जारी आधिकारिक प्रमाण पत्र, जो पुष्टि करता है कि छात्र वर्तमान में उस संस्थान में पढ़ रहा है।",
    tip: "Ensure it carries the Principal/Registrar's stamp, signature, and current academic session.",
  },
  {
    term: "Domicile / Residence Certificate",
    category: "Identity & Residence",
    en: "Proof that an applicant has resided in a particular state/UT for the minimum required number of years to claim state-quota schemes.",
    hi: "यह प्रमाण पत्र दर्शाता है कि आवेदक किसी विशेष राज्य का स्थायी निवासी है और राज्य स्तरीय योजनाओं का पात्र है।",
    tip: "Some states accept a 10th/12th marksheet from that state, while others require a Tehsildar-issued Domicile certificate.",
  },
  {
    term: "Aadhaar Seeding / NPCI Mapping",
    category: "Banking & DBT",
    en: "Linking your Aadhaar number to your bank account in the NPCI mapper so Direct Benefit Transfer (DBT) scholarship funds reach the account.",
    hi: "अपने बैंक खाते को NPCI डेटाबेस में आधार से लिंक करना, ताकि छात्रवृत्ति की राशि सीधे DBT के माध्यम से खाते में आ सके।",
    tip: "Check your NPCI status on the UIDAI portal or at your bank branch; merely submitting Aadhaar KYC is not always enough.",
  },
  {
    term: "Self-Attested Copy",
    category: "Verification",
    en: "A photocopy of an original document signed by the applicant themselves with the date and the words 'Self-Attested'.",
    hi: "मूल दस्तावेज़ की फोटोकॉपी जिस पर आवेदक स्वयं हस्ताक्षर और दिनांक लिखकर 'स्व-सत्यापित' करता है।",
    tip: "Sign across the bottom margin without covering important numbers or QR codes.",
  },
  {
    term: "Affidavit / Self-Declaration",
    category: "Legal Document",
    en: "A written statement of facts. An Affidavit is sworn before a Notary/Magistrate on stamp paper, while a Self-Declaration is signed by the applicant.",
    hi: "तथ्यों का लिखित बयान। शपथ पत्र (Affidavit) नोटरी/मजिस्ट्रेट के सामने स्टाम्प पेपर पर बनता है, जबकि स्व-घोषणा पत्र स्वयं हस्ताक्षरित होता है।",
    tip: "Check whether the notice asks for a plain-paper Self-Declaration or a ₹10/₹20 Notarized Affidavit.",
  },
  {
    term: "UDID / PwD Certificate",
    category: "Disability Support",
    en: "Unique Disability ID issued by a notified Medical Board certifying the nature and percentage of disability (usually >= 40% for benefits).",
    hi: "मेडिकल बोर्ड द्वारा जारी विशिष्ट दिव्यांगता पहचान पत्र (UDID), जो दिव्यांगता के प्रकार और प्रतिशत (सामान्यतः 40% या अधिक) को प्रमाणित करता है।",
    tip: "Apply or download digital UDID cards from swavlambancard.gov.in.",
  },
  {
    term: "OTR (One Time Registration)",
    category: "Portal Registration",
    en: "A permanent unique registration ID on portals like NSP (National Scholarship Portal) or UPSC/SSC used across multiple applications.",
    hi: "NSP या UPSC जैसे पोर्टल पर एक बार किया जाने वाला स्थायी पंजीकरण, जिसका उपयोग कई आवेदनों में किया जा सकता है।",
    tip: "Keep your OTR ID and Aadhaar-linked mobile number accessible throughout the academic year.",
  },
  {
    term: "Gazetted Officer Attestation",
    category: "Verification",
    en: "Verification and stamping of photocopies or character certificates by a Class-I/Class-II government officer.",
    hi: "प्रथम या द्वितीय श्रेणी के सरकारी अधिकारी द्वारा दस्तावेज़ों या चरित्र प्रमाण पत्र का सत्यापन और मुहर।",
    tip: "Government school principals, doctors in government hospitals, and Tehsildars are typically Gazetted Officers.",
  },
];

router.get("/", (request, response) => {
  const query = String(request.query.q || "").trim().toLowerCase();
  const matches = query
    ? GLOSSARY.filter(
        (item) =>
          item.term.toLowerCase().includes(query) ||
          item.category.toLowerCase().includes(query) ||
          item.en.toLowerCase().includes(query) ||
          item.hi.toLowerCase().includes(query),
      )
    : GLOSSARY;

  response.json({
    success: true,
    data: {
      total: matches.length,
      terms: matches,
    },
  });
});

module.exports = router;
