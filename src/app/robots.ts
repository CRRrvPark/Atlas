import type { MetadataRoute } from "next";

/** The desk is not a website. Public hostname responses are noindex. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: "/" },
  };
}
