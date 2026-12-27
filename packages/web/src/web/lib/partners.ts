/**
 * Affiliate / partner rails.
 *
 * Drop Daniel's exact affiliate URLs here, or override them with Vite env vars:
 *   VITE_PARTNER_LLC_URL
 *   VITE_PARTNER_DOMAIN_URL
 *   VITE_PARTNER_BANKING_URL
 *
 * Leave a URL as the official public starting point until an affiliate link is ready.
 * UI code reads this file only — do not hardcode partner URLs in components.
 */

export type PartnerId = "llc" | "domain" | "banking";

export interface PartnerOffer {
  id: PartnerId;
  title: string;
  blurb: string;
  cta: string;
  url: string;
}

const envUrl = (key: string, fallback: string) => {
  const value = (import.meta.env[key] as string | undefined)?.trim();
  return value || fallback;
};

export const PARTNER_DISCLOSURE =
  "Some links below are partner links. If you sign up, 1 Click Business may earn a commission at no extra cost to you. We only list services founders typically need after a plan and funding shortlist.";

export const PARTNERS: PartnerOffer[] = [
  {
    id: "llc",
    title: "LLC formation",
    blurb: "Register the business so contracts, banking, and taxes have a legal home.",
    cta: "Form the LLC",
    url: envUrl("VITE_PARTNER_LLC_URL", "https://www.sba.gov/business-guide/launch-your-business/choose-your-business-structure"),
  },
  {
    id: "domain",
    title: "Domain registration",
    blurb: "Claim the name that matches your brand before you publish or run ads.",
    cta: "Register a domain",
    url: envUrl("VITE_PARTNER_DOMAIN_URL", "https://www.namecheap.com"),
  },
  {
    id: "banking",
    title: "Business banking",
    blurb: "Open a dedicated account so launch revenue stays separate from personal spending.",
    cta: "Open business banking",
    url: envUrl("VITE_PARTNER_BANKING_URL", "https://www.sba.gov/business-guide/manage-your-business/open-business-bank-account"),
  },
];
