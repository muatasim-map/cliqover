import type { SpecimenData } from './contract';

// Unedited result of one real Cliqover Labs audit of cliqover.com (December 2026), trimmed to the fields shown.
// Re-run the audit and replace this after the new site is live.
export const exampleAudit: SpecimenData = {
 "overallScore": 90,
 "finalUrl": "https://cliqover.com/",
 "categories": [
  {
   "id": "search_visibility",
   "label": "Search Visibility",
   "description": "Metadata, heading structure, indexability, sitemap health, structured data, and internal link integrity.",
   "score": 100,
   "coveragePercent": 100,
   "assessedCount": 9,
   "totalApplicableCount": 9
  },
  {
   "id": "ai_search_readiness",
   "label": "AI Search Readiness",
   "description": "Crawler accessibility, clear business entity signals, answer-friendly structure, and machine-readable schema.",
   "score": 98,
   "coveragePercent": 100,
   "assessedCount": 3,
   "totalApplicableCount": 3
  },
  {
   "id": "design_experience",
   "label": "Design & Experience",
   "description": "Content clarity, accessibility foundations, visual hierarchy, and mobile usability signals.",
   "score": 84,
   "coveragePercent": 92,
   "assessedCount": 11,
   "totalApplicableCount": 12
  },
  {
   "id": "speed_performance",
   "label": "Speed & Performance",
   "description": "Measured mobile loading metrics, image optimization markup, compression, and caching configuration.",
   "score": 85,
   "coveragePercent": 75,
   "assessedCount": 3,
   "totalApplicableCount": 4
  },
  {
   "id": "security_trust",
   "label": "Security & Trust",
   "description": "Passive inspection of HTTPS, TLS certificate health, security headers, cookies, and public business transparency.",
   "score": 73,
   "coveragePercent": 100,
   "assessedCount": 4,
   "totalApplicableCount": 4
  },
  {
   "id": "customer_acquisition",
   "label": "Customer Acquisition",
   "description": "Discoverability of contact pages, enquiry forms, direct contact links, and clear next-step pathways.",
   "score": 88,
   "coveragePercent": 100,
   "assessedCount": 4,
   "totalApplicableCount": 4
  },
  {
   "id": "marketing_readiness",
   "label": "Marketing Readiness",
   "description": "Social preview metadata, public social profile links, and observable analytics or conversion-tracking signals.",
   "score": 100,
   "coveragePercent": 100,
   "assessedCount": 3,
   "totalApplicableCount": 3
  },
  {
   "id": "market_readiness",
   "label": "Market Readiness",
   "description": "Document language declarations, multilingual structure, and applicable regional GCC or international readiness signals.",
   "score": 100,
   "coveragePercent": 100,
   "assessedCount": 1,
   "totalApplicableCount": 1
  }
 ],
 "checks": [
  {
   "id": "seo_title_tag",
   "categoryId": "search_visibility",
   "name": "Page title tag",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "seo_meta_description",
   "categoryId": "search_visibility",
   "name": "Meta description",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "seo_heading_hierarchy",
   "categoryId": "search_visibility",
   "name": "Heading structure (H1 hierarchy)",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "seo_canonical",
   "categoryId": "search_visibility",
   "name": "Canonical URL declaration",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "seo_internal_linking",
   "categoryId": "search_visibility",
   "name": "Internal linking coverage",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "sitemap_health",
   "categoryId": "search_visibility",
   "name": "XML sitemap availability & validity",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "indexing_directives",
   "categoryId": "search_visibility",
   "name": "Page indexability signals",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "structured_data_jsonld",
   "categoryId": "search_visibility",
   "name": "Structured data (JSON-LD)",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "broken_internal_links",
   "categoryId": "search_visibility",
   "name": "Internal link integrity",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "ai_crawler_access",
   "categoryId": "ai_search_readiness",
   "name": "Public AI crawler accessibility",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "ai_entity_signals",
   "categoryId": "ai_search_readiness",
   "name": "Business entity & organization signals",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "ai_answer_friendly_content",
   "categoryId": "ai_search_readiness",
   "name": "Answer-friendly content structure",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "content_offering_structure",
   "categoryId": "design_experience",
   "name": "Readable copy & content depth",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "psi_mobile_performance",
   "categoryId": "speed_performance",
   "name": "Mobile performance score (lab)",
   "status": "not_assessed",
   "observedResult": null
  },
  {
   "id": "image_optimization_markup",
   "categoryId": "speed_performance",
   "name": "Image formats, dimensions & lazy loading",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "config_compression_cache",
   "categoryId": "speed_performance",
   "name": "HTTP compression & cache headers",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "config_redirects",
   "categoryId": "speed_performance",
   "name": "Redirect chain efficiency",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "a11y_image_alt",
   "categoryId": "design_experience",
   "name": "Image alternative text attributes",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "a11y_landmarks_labels",
   "categoryId": "design_experience",
   "name": "Semantic landmarks & control labels",
   "status": "issue_detected",
   "observedResult": "Landmarks: header(yes), nav(yes), main(yes), footer(yes). Unlabeled inputs: 1. Unlabeled buttons: 0."
  },
  {
   "id": "a11y_mobile_viewport",
   "categoryId": "design_experience",
   "name": "Mobile viewport configuration",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "sec_https_tls",
   "categoryId": "security_trust",
   "name": "HTTPS & TLS certificate validity",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "sec_headers",
   "categoryId": "security_trust",
   "name": "Security-related response headers",
   "status": "issue_detected",
   "observedResult": "1 of 5 common protective headers observed (missing headers do not prove a site is compromised)."
  },
  {
   "id": "sec_cookies",
   "categoryId": "security_trust",
   "name": "Visible cookie attributes",
   "status": "not_applicable",
   "observedResult": null
  },
  {
   "id": "trust_privacy_policy",
   "categoryId": "security_trust",
   "name": "Public privacy policy link",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "social_open_graph",
   "categoryId": "marketing_readiness",
   "name": "Social preview metadata (Open Graph & X)",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "social_profile_links",
   "categoryId": "marketing_readiness",
   "name": "Public social profile links",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "marketing_analytics_signals",
   "categoryId": "marketing_readiness",
   "name": "Observable analytics & tag management",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "contact_enquiry_pathways",
   "categoryId": "customer_acquisition",
   "name": "Visible contact & enquiry pathways",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "gcc_localization_readiness",
   "categoryId": "market_readiness",
   "name": "GCC regional & Arabic readiness",
   "status": "not_applicable",
   "observedResult": null
  },
  {
   "id": "intl_doc_lang",
   "categoryId": "market_readiness",
   "name": "Document language & hreflang declarations",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "uiux_typography_structure",
   "categoryId": "design_experience",
   "name": "Typography configuration & consistency (CSS)",
   "status": "needs_attention",
   "observedResult": "Detected 20 declared font families (Rubik, Rubik Fallback, Open Sans, Open Sans Fallback). Base font size: inherited. Small font rules (<12px): 4."
  },
  {
   "id": "uiux_color_design_tokens",
   "categoryId": "design_experience",
   "name": "Colour palette & CSS design consistency",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "uiux_information_architecture",
   "categoryId": "design_experience",
   "name": "Information architecture & content density (HTML)",
   "status": "needs_attention",
   "observedResult": "30 heading(s), 41 substantive paragraph(s), 36 navigation link(s), and 28 button control(s) in initial HTML."
  },
  {
   "id": "mobile_responsive_layout_css",
   "categoryId": "design_experience",
   "name": "Responsive CSS breakpoints & overflow risk",
   "status": "needs_attention",
   "observedResult": "7 @media query rule(s), 3 breakpoint(s) (40rem, 48rem, 64rem), 4 flex / 1 grid declaration(s). Potential fixed-width overflow risks: 1."
  },
  {
   "id": "mobile_navigation_pattern",
   "categoryId": "design_experience",
   "name": "Mobile navigation & header ergonomics",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "mobile_touch_and_forms",
   "categoryId": "design_experience",
   "name": "Touch target rules & mobile form ergonomics",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "conversion_cta_structure",
   "categoryId": "customer_acquisition",
   "name": "Primary CTA wording & document placement",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "conversion_form_friction",
   "categoryId": "customer_acquisition",
   "name": "Lead capture & form complexity",
   "status": "needs_attention",
   "observedResult": "1 form(s) detected; largest form has 8 input field(s). 1 unlabeled input(s) may add friction."
  },
  {
   "id": "conversion_trust_proof",
   "categoryId": "customer_acquisition",
   "name": "Social proof, reviews & service presentation",
   "status": "needs_attention",
   "observedResult": "Testimonials/reviews/case studies signal: not detected. Service/offering heading section: detected."
  },
  {
   "id": "gcc_phone_whatsapp_validation",
   "categoryId": "market_readiness",
   "name": "GCC phone & WhatsApp format validation",
   "status": "not_applicable",
   "observedResult": null
  },
  {
   "id": "gcc_local_schema_bilingual",
   "categoryId": "market_readiness",
   "name": "GCC local business schema & bilingual navigation",
   "status": "not_applicable",
   "observedResult": null
  },
  {
   "id": "content_value_prop_ai",
   "categoryId": "design_experience",
   "name": "Value proposition clarity",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "content_messaging_ai",
   "categoryId": "design_experience",
   "name": "Audience relevance & messaging",
   "status": "passed",
   "observedResult": null
  },
  {
   "id": "content_credibility_ai",
   "categoryId": "security_trust",
   "name": "Credibility & proof indicators",
   "status": "needs_attention",
   "observedResult": "While valid structured data and extensive service listings are present, the lightweight structural analysis indicates no explicit testimonials or proof sections."
  },
  {
   "id": "visual_hierarchy_ai",
   "categoryId": "design_experience",
   "name": "Visual hierarchy & layout clarity",
   "status": "not_assessed",
   "observedResult": null
  }
 ]
};
