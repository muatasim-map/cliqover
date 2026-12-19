export const ENQUIRY_SERVICES = [
  { id: 'website', title: 'Build a website', icon: 'PanelsTopLeft', label: 'Launch or redesign your website', description: 'Create a website that turns visitors into customers.', classification: 'Website Development' },
  { id: 'app', title: 'Launch an app', icon: 'Smartphone', label: 'Mobile apps & digital products', description: 'Give customers a useful app they’ll want to come back to.', classification: 'Mobile Applications' },
  { id: 'customers', title: 'Get more customers', icon: 'Target', label: 'Paid ads & lead generation', description: 'Reach the right audience and generate qualified enquiries.', classification: 'Paid Media & Lead Generation' },
  { id: 'google', title: 'Rank higher on Google', icon: 'Search', label: 'SEO & local search visibility', description: 'Make your business easier to find when customers search for your products or services.', classification: 'Search Engine Optimization' },
  { id: 'ai-search', title: 'Get discovered by AI', icon: 'Sparkles', label: 'ChatGPT, Claude, Gemini & Perplexity', description: 'Help AI search engines discover, understand and recommend your business.', classification: 'AI Search Visibility' },
  { id: 'social', title: 'Grow my social presence', icon: 'MessageCircle', label: 'Social media, content & campaigns', description: 'Create content people want to share and give them a reason to follow you.', classification: 'Social Media Marketing' },
  { id: 'commerce', title: 'Sell more online', icon: 'ShoppingBag', label: 'E-commerce & conversion optimization', description: 'Help shoppers find what they need and make checkout easier.', classification: 'E-commerce & Conversion Optimization' },
  { id: 'brand', title: 'Build a memorable brand', icon: 'Fingerprint', label: 'Branding, identity & creative design', description: 'Give people a clear reason to remember and choose your business.', classification: 'Brand Identity' },
  { id: 'experience', title: 'Improve my user experience', icon: 'MousePointer2', label: 'UI/UX design & redesign', description: 'Make your product easier to use so people can get things done with fewer steps.', classification: 'UI/UX Design' },
  { id: 'software', title: 'Build custom software', icon: 'CodeXml', label: 'Business applications & digital platforms', description: 'Build tools around how your team works so everyday tasks take less effort.', classification: 'Custom Software' },
  { id: 'automation', title: 'Automate my business', icon: 'Workflow', label: 'AI agents & workflow automation', description: 'Reduce repetitive tasks and connect your business systems.', classification: 'AI & Automation' },
  { id: 'systems', title: 'Manage my business better', icon: 'Network', label: 'CRM, ERP & connected systems', description: 'Keep customer records and day-to-day operations connected so your team has the same information.', classification: 'CRM & ERP' },
] as const;

export const ENQUIRY_GUIDANCE = {
  id: 'guidance',
  title: 'Not sure where to start? We can help.',
  icon: 'CircleHelp',
  label: '',
  description: 'Tell us what you want to change and we’ll help you find a starting point.',
  classification: 'Service Guidance',
} as const;

export const ENQUIRY_OPTIONS = [...ENQUIRY_SERVICES, ENQUIRY_GUIDANCE];
export type EnquiryOption = (typeof ENQUIRY_OPTIONS)[number];
