/**
 * Centralized Developer & Support Configuration for ScamRadar.
 * Every page and component must read developer identity and contact info from this file.
 */
export const DEVELOPER_CONFIG = {
  name: "Prashant Kumar",
  role: "Creator & Lead Developer, ScamRadar",
  email: "developer.prashant.kumar@gmail.com",
  emailHref: "mailto:developer.prashant.kumar@gmail.com",
  mobile: "+91 8102985206",
  mobileHref: "tel:+918102985206",
  footerCredit: "Designed & Developed by Prashant Kumar",
  bio: "Independent software engineer and cybersecurity builder focused on accessible, privacy-first fraud detection tools for everyday digital payment users, families, and small businesses.",
} as const;

export const APP_CONFIG = {
  name: process.env.NEXT_PUBLIC_APP_NAME || "ScamRadar",
  tagline: process.env.NEXT_PUBLIC_APP_TAGLINE || "Detect Scams Before They Detect You.",
  officialPortals: [
    {
      name: "Sanchar Saathi — Chakshu",
      url: "https://sancharsaathi.gov.in/sfc/",
      description: "Report suspected fraudulent SMS, calls, and WhatsApp communications in India.",
    },
    {
      name: "National Cyber Crime Reporting Portal",
      url: "https://cybercrime.gov.in/",
      description: "Report cyber financial fraud online or via India's 1930 helpline.",
    },
  ],
} as const;
