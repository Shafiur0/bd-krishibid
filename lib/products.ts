export interface Product {
  name: string;
  type: string;
  dose: string;
  buyUrl: string;
}

export const PRODUCTS: Record<string, Product[]> = {
  leaf_spot: [
    {
      name: "ম্যানকোজেব (Mancozeb 80% WP)",
      type: "ছত্রাকনাশক",
      dose: "প্রতি লিটার পানিতে ২ গ্রাম, ৭ দিন পরপর স্প্রে",
      buyUrl: "https://www.daraz.com.bd/catalog/?q=mancozeb",
    },
  ],
  blight: [
    {
      name: "রিডোমিল গোল্ড (Metalaxyl + Mancozeb)",
      type: "ছত্রাকনাশক",
      dose: "প্রতি লিটার পানিতে ২ গ্রাম, সকালে স্প্রে",
      buyUrl: "https://www.daraz.com.bd/catalog/?q=ridomil",
    },
  ],
  nitrogen_deficiency: [
    {
      name: "ইউরিয়া সার",
      type: "সার",
      dose: "বিঘা প্রতি ৮–১০ কেজি, কিস্তিতে প্রয়োগ",
      buyUrl: "https://www.daraz.com.bd/catalog/?q=urea+fertilizer",
    },
  ],
  pest_aphid: [
    {
      name: "ইমিডাক্লোপ্রিড (Imidacloprid)",
      type: "কীটনাশক",
      dose: "প্রতি লিটার পানিতে ০.৫ মিলি",
      buyUrl: "https://www.daraz.com.bd/catalog/?q=imidacloprid",
    },
  ],
  healthy: [],
};

// Map free-text diagnosis keys returned by the vision model to catalog entries.
export function recommendFor(key: string): Product[] {
  return PRODUCTS[key] || [];
}
