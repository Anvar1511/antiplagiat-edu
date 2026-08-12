import { Helmet } from "react-helmet-async";

interface SEOProps {
  title: string;
  description: string;
  path: string;
  /** Sahifaga xos ijtimoiy rasm (to'liq URL). Berilmasa global default ishlatiladi. */
  image?: string;
  /** Qidiruvdan yashirish (masalan, admin sahifasi) */
  noindex?: boolean;
}

const BASE = "https://antiplagiat-edu.uz";
const DEFAULT_OG_IMAGE =
  "https://storage.googleapis.com/gpt-engineer-file-uploads/RbPeZQXYnmgsWR9lraANVcURbFw2/social-images/social-1776356372239-ChatGPT_Image_16_%D0%B0%D0%BF%D1%80._2026_%D0%B3.,_21_14_27.webp";

const SEO = ({ title, description, path, image, noindex }: SEOProps) => {
  const url = `${BASE}${path}`;
  const ogImage = image || DEFAULT_OG_IMAGE;
  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      {noindex && <meta name="robots" content="noindex, nofollow" />}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="antiplagiat-edu.uz" />
      <meta property="og:locale" content="uz_UZ" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={ogImage} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
    </Helmet>
  );
};

export default SEO;
