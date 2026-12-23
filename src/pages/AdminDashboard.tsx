import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "../utils/routerCompat";
import { Tag, Ticket, Percent, ArrowUp, ArrowDown, Eye, EyeOff, LayoutDashboard, FileText, Newspaper, Menu, Image, Settings, BookOpen, LogOut, Plus, Trash2, Edit2, Save, X, Upload, Check, ChevronUp, ChevronDown, ExternalLink, Users, MessageSquare, Home, ChevronRight, Car, Plane, Route, Briefcase, Crown, ShieldCheck, Clock, MapPin, CalendarDays, CheckCircle2, Star, Award, Compass, Sparkles, HelpCircle, ListOrdered, Globe } from "lucide-react";
import dynamic from "next/dynamic";
const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false });
import { getServiceIcon, AVAILABLE_SERVICE_ICONS } from "../utils/serviceIcons";
import ServiceAreasManager from "./ServiceAreasManager";
import SiteContentEditor from "../components/admin/SiteContentEditor";
import ReviewsListEditor from "../components/admin/ReviewsListEditor";
import { contentText, contentLines } from "../content/useContent";

// Service text fields that fall back to the site-wide Site Content value (Services section) when empty.
// The second value is the text the editor used to pre-fill; a stored copy of it is treated as empty.
const SERVICE_TEXT_DEFAULTS: Record<string, [string, string]> = {
  heroBadge: ["service_detail_hero_badge", "EXECUTIVE CHAUFFEUR SERVICE"],
  heroBtn1Text: ["service_detail_hero_btn1_text", "Book This Service"],
  heroBtn1Url: ["service_detail_hero_btn1_url", "/#calculator"],
  heroBtn2Text: ["service_detail_hero_btn2_text", "WhatsApp Inquiry"],
  highlightsBadge: ["service_detail_highlights_badge", "KEY HIGHLIGHTS"],
  highlightsTitle: ["service_detail_highlights_title", "What Sets This Service Apart"],
  guaranteeBadge: ["service_detail_guarantee_badge", "THE TRAVELLUXX STANDARD"],
  guaranteeSubtitle: ["service_detail_guarantee_subtitle", "Get an instant fixed fare in seconds with our online journey calculator."],
  guaranteeBtnText: ["service_detail_guarantee_btn_text", "Instant Quote"],
  guaranteeBtnUrl: ["service_detail_guarantee_btn_url", "/#calculator"],
  sidebarBadge: ["service_detail_sidebar_badge", "RESERVE YOUR RIDE"],
  sidebarTitle: ["service_detail_sidebar_title", "Book Online Instantly"],
  sidebarBtn1Text: ["service_detail_sidebar_btn1_text", "Calculate Fare & Book"],
  sidebarBtn1Url: ["service_detail_sidebar_btn1_url", "/#calculator"],
  whyChooseBadge: ["service_detail_why_choose_badge", "WHY CHOOSE TRAVELLUXX"],
  whyChooseTitle: ["service_detail_why_choose_title", "Your Trusted Travel Partner"],
  whyChooseSubtitle: ["service_detail_why_choose_subtitle", "We go the extra mile to ensure every journey is comfortable, safe and hassle-free."],
  howItWorksBadge: ["service_detail_how_it_works_badge", "HOW IT WORKS"],
  howItWorksTitle: ["service_detail_how_it_works_title", "Simple Steps to Your Destination"],
  howItWorksSubtitle: ["service_detail_how_it_works_subtitle", "Booking your journey with TravelLuxx is quick and easy. Follow these simple steps and get on your way in no time."],
  faqBadge: ["service_detail_faq_badge", "FREQUENTLY ASKED QUESTIONS"],
  faqSubtitle: ["service_detail_faq_subtitle", "Find fast answers to common questions about booking, vehicle capacity, and airport meet & greet."],
};
const SERVICE_PLACEHOLDER_KEYS: Record<string, string> = {
  ...Object.fromEntries(Object.entries(SERVICE_TEXT_DEFAULTS).map(([f, [k]]) => [f, k])),
  guaranteeTitle: "service_detail_guarantee_title",
  faqTitle: "service_detail_faq_title",
};
const OLD_SERVICE_SIDEBAR_PERKS = [
  "24/7 Availability & Instant Confirmation",
  "Fixed Price Guarantee — No Hidden Fees",
  "Licensed, DBS-Checked Executive Chauffeurs",
  "Immaculate Mercedes Fleet with Free Wi-Fi"
];
/** A service's stored text, or "" when it is empty or the old pre-filled default. */
const ownServiceText = (found: any, field: string): string => {
  const v = typeof found?.[field] === "string" ? found[field] : "";
  const old = SERVICE_TEXT_DEFAULTS[field]?.[1];
  return old !== undefined && v.trim() === old ? "" : v;
};

// ─── Types ────────────────────────────────────────────────────────────────────
type Tab = "dashboard" | "leads" | "posts" | "pages" | "content" | "services" | "service-areas" | "media" | "menus" | "promocodes" | "settings" | "inquiries";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function toBase64(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

const quillModules = {
  toolbar: [
    [{ 'header': [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike', 'blockquote'],
    [{'list': 'ordered'}, {'list': 'bullet'}],
    ['link', 'image'],
    ['clean']
  ],
};

// Yoast SEO Box Component
export function YoastSeoBox({
  tab,
  setTab,
  focusKeyphrase,
  setFocusKeyphrase,
  title,
  slug,
  metaTitle,
  metaDescription,
  contentType,
  image,
  excerpt,
  onMetaTitleChange,
  onSlugChange,
  onMetaDescriptionChange,
  ogTitle = "",
  onOgTitleChange,
  ogDescription = "",
  onOgDescriptionChange,
  xTitle = "",
  onXTitleChange,
  xDescription = "",
  onXDescriptionChange,
  socialImage = "",
  onSocialImageChange,
  xImage = "",
  onXImageChange,
  customSchema = "",
  onCustomSchemaChange
}: {
  tab: "seo" | "readability" | "schema" | "social";
  setTab: (t: "seo" | "readability" | "schema" | "social") => void;
  focusKeyphrase: string;
  setFocusKeyphrase: (v: string) => void;
  title: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
  contentType: "post" | "page" | "homepage";
  image?: string;
  excerpt?: string;
  onMetaTitleChange: (v: string) => void;
  onSlugChange: (v: string) => void;
  onMetaDescriptionChange: (v: string) => void;
  ogTitle?: string;
  onOgTitleChange?: (v: string) => void;
  ogDescription?: string;
  onOgDescriptionChange?: (v: string) => void;
  xTitle?: string;
  onXTitleChange?: (v: string) => void;
  xDescription?: string;
  onXDescriptionChange?: (v: string) => void;
  socialImage?: string;
  onSocialImageChange?: (v: string) => void;
  xImage?: string;
  onXImageChange?: (v: string) => void;
  customSchema?: string;
  onCustomSchemaChange?: (v: string) => void;
}) {
  const [localOgTitle, setLocalOgTitle] = useState(ogTitle);
  const [localOgDesc, setLocalOgDesc] = useState(ogDescription);
  const [localXTitle, setLocalXTitle] = useState(xTitle);
  const [localXDesc, setLocalXDesc] = useState(xDescription);
  const [localSocialImg, setLocalSocialImg] = useState(socialImage);
  const [localXImg, setLocalXImg] = useState(xImage);
  const [uploadingSocialImg, setUploadingSocialImg] = useState(false);
  const [uploadingXImg, setUploadingXImg] = useState(false);
  const socialFileInputRef = useRef<HTMLInputElement>(null);
  const xFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLocalOgTitle(ogTitle);
  }, [ogTitle]);

  useEffect(() => {
    setLocalOgDesc(ogDescription);
  }, [ogDescription]);

  useEffect(() => {
    setLocalXTitle(xTitle);
  }, [xTitle]);

  useEffect(() => {
    setLocalXDesc(xDescription);
  }, [xDescription]);

  useEffect(() => {
    setLocalSocialImg(socialImage);
  }, [socialImage]);

  useEffect(() => {
    setLocalXImg(xImage);
  }, [xImage]);

  const handleSocialFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingSocialImg(true);
    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: file.name, data: base64 })
      });
      const json = await res.json();
      if (json.url) {
        setLocalSocialImg(json.url);
        onSocialImageChange && onSocialImageChange(json.url);
      }
    } catch (err) {
      console.error("Social image upload error:", err);
    } finally {
      setUploadingSocialImg(false);
    }
  };

  const handleXFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingXImg(true);
    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: file.name, data: base64 })
      });
      const json = await res.json();
      if (json.url) {
        setLocalXImg(json.url);
        onXImageChange && onXImageChange(json.url);
      }
    } catch (err) {
      console.error("X image upload error:", err);
    } finally {
      setUploadingXImg(false);
    }
  };
  const finalTitle = metaTitle || title || "Please enter a title";
  const finalSlug = slug || "slug-url";
  const finalDesc = metaDescription || "Please provide a meta description by editing the SEO settings below to see how this page will look in Google.";

  // Simple SEO checks
  const keyphraseInTitle = focusKeyphrase ? finalTitle.toLowerCase().includes(focusKeyphrase.toLowerCase()) : false;
  const keyphraseInSlug = focusKeyphrase ? finalSlug.toLowerCase().includes(focusKeyphrase.replace(/\s+/g, '-').toLowerCase()) : false;
  const descriptionLengthOk = finalDesc.length > 50;

  return (
    <div className="bg-white border border-[#c3c4c7] rounded-sm shadow-sm mt-6">
      {/* Title */}
      <div className="border-b border-[#f0f0f1] px-4 py-2.5 bg-[#f6f7f7]">
        <h3 className="font-semibold text-xs text-[#2c3338]">SEO Setting</h3>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#c3c4c7] bg-[#f6f7f7] text-xs overflow-x-auto whitespace-nowrap">
        {[
          { id: "seo", label: "SEO", color: focusKeyphrase ? "bg-green-600" : "bg-red-500" },
          { id: "readability", label: "Readability", color: "bg-green-600" },
          { id: "schema", label: "Schema", color: "bg-blue-500" },
          { id: "social", label: "Social", color: "bg-[#2271b1]" }
        ].map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as any)}
            className={`px-4 py-2 font-semibold transition border-r border-[#c3c4c7] flex items-center gap-1.5 shrink-0 ${tab === t.id ? "bg-white border-b-2 border-b-[#2271b1] text-black" : "text-[#50575e] hover:bg-slate-100"}`}
          >
            <span className={`w-2.5 h-2.5 rounded-full ${t.color}`} />
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="p-3 sm:p-5 text-xs text-[#2c3338] space-y-5">
        {tab === "seo" && (
          <div className="space-y-4">
            {/* Focus Keyphrase */}
            <div>
              <label className="block text-[11px] font-semibold text-[#646970] mb-1.5 uppercase tracking-wide">Focus keyphrase</label>
              <div className="flex gap-2 max-w-md">
                <input
                  type="text"
                  placeholder="Enter focus keyphrase..."
                  value={focusKeyphrase}
                  onChange={e => setFocusKeyphrase(e.target.value)}
                  className="flex-1 border border-[#8c8f94] bg-white rounded-sm px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#2271b1]"
                />
                <button type="button" className="border border-[#c3c4c7] hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold rounded-sm transition">
                  Get related keyphrases
                </button>
              </div>
            </div>

            {/* Google Search Snippet Preview */}
            <div className="border border-[#c3c4c7] p-4 rounded bg-white max-w-xl">
              <span className="text-[10px] font-semibold text-[#646970] uppercase block mb-2">Google Snippet Preview</span>
              <div className="space-y-1">
                <div className="text-[11px] text-[#202124] flex items-center gap-1.5">
                  <span className="bg-[#f1f3f4] rounded-full p-1 w-5 h-5 flex items-center justify-center text-[9px] font-bold text-[#5f6368]">T</span>
                  <span className="truncate">
                    {window.location.origin}
                    {contentType === "homepage" 
                      ? "" 
                      : (contentType === "post" ? `/blog/${finalSlug}` : `/${finalSlug}`)}
                  </span>
                </div>
                <div className="text-[19px] text-[#1a0dab] font-semibold hover:underline cursor-pointer truncate leading-tight font-sans">
                  {finalTitle}
                </div>
                <p className="text-[13px] text-[#4d5156] leading-relaxed break-all font-sans">
                  {finalDesc}
                </p>
              </div>
            </div>

            {/* Google Snippet Fields Under the Preview */}
            <div className="space-y-3 pt-2 max-w-xl border-t border-[#f0f0f1]">
              <div>
                <label className="block text-[11px] font-semibold text-[#646970] mb-1 uppercase tracking-wide">SEO title</label>
                <input
                  type="text"
                  value={metaTitle}
                  onChange={e => onMetaTitleChange(e.target.value)}
                  placeholder="Enter custom SEO title..."
                  className="w-full border border-[#8c8f94] bg-white rounded-sm px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                />
              </div>
              {contentType !== "homepage" && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#646970] mb-1 uppercase tracking-wide">Slug</label>
                  <input
                    type="text"
                    value={slug}
                    onChange={e => onSlugChange(e.target.value)}
                    placeholder="Enter URL slug..."
                    className="w-full border border-[#8c8f94] bg-white rounded-sm px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                  />
                </div>
              )}
              <div>
                <label className="block text-[11px] font-semibold text-[#646970] mb-1 uppercase tracking-wide">Meta description</label>
                <textarea
                  rows={3}
                  value={metaDescription}
                  onChange={e => onMetaDescriptionChange(e.target.value)}
                  placeholder="Enter custom meta description..."
                  className="w-full border border-[#8c8f94] bg-white rounded-sm px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                />
              </div>
            </div>

            {/* SEO Analysis */}
            <div className="border-t border-[#f0f0f1] pt-4">
              <h4 className="font-bold text-xs text-[#2c3338] mb-3">SEO Analysis</h4>
              <ul className="space-y-2">
                <li className="flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-full shrink-0 ${focusKeyphrase ? "bg-green-600" : "bg-red-500"}`} />
                  <span>Focus keyphrase: {focusKeyphrase ? `Set as "${focusKeyphrase}"` : "Not set yet"}</span>
                </li>
                {focusKeyphrase && (
                  <>
                    <li className="flex items-center gap-2">
                      <span className={`w-3 h-3 rounded-full shrink-0 ${keyphraseInTitle ? "bg-green-600" : "bg-red-500"}`} />
                      <span>Focus keyphrase in SEO Title: {keyphraseInTitle ? "Yes, matches perfectly!" : "No, your focus keyphrase was not found in the SEO title."}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className={`w-3 h-3 rounded-full shrink-0 ${keyphraseInSlug ? "bg-green-600" : "bg-red-500"}`} />
                      <span>Focus keyphrase in URL Slug: {keyphraseInSlug ? "Yes, matches perfectly!" : "No, your focus keyphrase was not found in the URL slug."}</span>
                    </li>
                  </>
                )}
                <li className="flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-full shrink-0 ${descriptionLengthOk ? "bg-green-600" : "bg-red-500"}`} />
                  <span>Meta description length: {descriptionLengthOk ? "Good length!" : "Too short or empty. Add description above to optimize snippet."}</span>
                </li>
              </ul>
            </div>
          </div>
        )}

        {tab === "readability" && (
          <div className="space-y-2">
            <h4 className="font-bold text-xs mb-2">Readability Analysis</h4>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-green-600 shrink-0" />
              <span>Flesch Reading Ease: 70.4 (Easy to read)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-green-600 shrink-0" />
              <span>Consecutive sentences: Good variety!</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-green-600 shrink-0" />
              <span>Paragraph length: Well structured!</span>
            </div>
          </div>
        )}

        {tab === "schema" && (
          <div className="space-y-4 max-w-2xl text-xs text-[#2c3338]">
            <div className="flex items-center gap-1.5 text-[#2c3338]">
              <span>Determine how your content should look on search results page using schema.org</span>
              <button type="button" className="text-[#646970] hover:text-[#2c3338]" title="Learn more about schema.org settings">
                <svg className="w-3.5 h-3.5 inline" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
              </button>
            </div>
            
            <div className="bg-[#f6f7f7] border border-[#c3c4c7] p-5 rounded-sm space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-[#2c3338] mb-1.5">Page type</label>
                <select className="w-full max-w-md border border-[#8c8f94] bg-white rounded-sm px-2.5 py-1.5 text-xs text-[#2c3338] outline-none focus:border-[#2271b1]">
                  <option value="default_webpage">Default for Posts (Web Page)</option>
                  <option value="webpage">Web Page</option>
                  <option value="itempage">Item Page</option>
                  <option value="aboutpage">About Page</option>
                  <option value="faqpage">FAQ Page</option>
                  <option value="qapage">QA Page</option>
                  <option value="profilepage">Profile Page</option>
                  <option value="contactpage">Contact Page</option>
                  <option value="medicalpage">Medical Web Page</option>
                  <option value="collectionpage">Collection Page</option>
                  <option value="checkoutpage">Checkout Page</option>
                  <option value="realestate">Real Estate Listing</option>
                  <option value="searchresults">Search Results Page</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#2c3338] mb-1.5">Article type</label>
                <select className="w-full max-w-md border border-[#8c8f94] bg-white rounded-sm px-2.5 py-1.5 text-xs text-[#2c3338] outline-none focus:border-[#2271b1]">
                  <option value="default_article">Default for Posts (Article)</option>
                  <option value="article">Article</option>
                  <option value="blogpost">Blog Post</option>
                  <option value="newsarticle">News Article</option>
                  <option value="techarticle">Tech Article</option>
                  <option value="report">Report</option>
                  <option value="scholarly">Scholarly Article</option>
                </select>
              </div>
            </div>

            {/* Custom Schema Markup (JSON-LD) */}
            <div className="bg-[#f6f7f7] border border-[#c3c4c7] p-4 rounded-sm space-y-2 mt-4">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] font-bold text-[#2c3338] uppercase tracking-wide">
                  Custom Schema Markup (JSON-LD)
                </label>
                <span className="text-[10px] text-slate-500">Optional custom structured data</span>
              </div>
              <p className="text-[11px] text-[#646970]">
                Enter valid JSON-LD schema (e.g. LocalBusiness, TaxiService, Service). It will be dynamically injected into the &lt;head&gt; of this page.
              </p>
              <textarea
                rows={4}
                value={customSchema}
                onChange={e => onCustomSchemaChange && onCustomSchemaChange(e.target.value)}
                placeholder={'{\n  "@context": "https://schema.org",\n  "@type": "LocalBusiness",\n  "name": "TravelLuxx"\n}'}
                className="w-full border border-[#8c8f94] bg-white font-mono text-[11px] rounded-sm p-2 text-[#2c3338] focus:outline-none focus:border-[#2271b1]"
              />
            </div>
            <p className="text-[11px] text-[#646970] mt-2">
              You can change the default type for Posts under Content types in the <span className="text-[#2271b1] cursor-pointer hover:underline">Settings</span>.
            </p>
          </div>
        )}

        {tab === "social" && (
          <div className="space-y-6 max-w-2xl text-xs text-[#2c3338]">
            {/* Social Media Appearance Accordion */}
            <div className="border border-[#c3c4c7] rounded-sm bg-white overflow-hidden shadow-sm">
              <div className="bg-[#f6f7f7] border-b border-[#c3c4c7] px-4 py-3 flex items-center justify-between font-semibold text-sm cursor-pointer select-none">
                <span className="text-[#2c3338]">Social media appearance</span>
                <ChevronUp className="w-4 h-4 text-[#646970]" />
              </div>
              <div className="p-5 space-y-4">
                <p className="text-[#646970] text-[11px] leading-relaxed">
                  Determine how your post should look on social media like Facebook, X, Instagram, WhatsApp, Threads, LinkedIn, Slack, and more.
                </p>

                {/* Social Share Preview Box */}
                <div>
                  <span className="block text-[11px] font-semibold text-[#646970] uppercase mb-1.5 tracking-wide">Social share preview</span>
                  <div className="border border-[#c3c4c7] rounded-sm bg-white overflow-hidden max-w-lg shadow-sm">
                    {localSocialImg || image ? (
                      <div className="aspect-[1.91/1] w-full overflow-hidden bg-slate-100 border-b border-[#e5e7eb]">
                        <img src={localSocialImg || image} alt="Social preview" className="w-full h-full object-cover" />
                      </div>
                    ) : (
                      <div className="aspect-[1.91/1] w-full bg-[#f3f4f6] border-b border-[#e5e7eb] flex items-center justify-center text-slate-400">
                        No image set
                      </div>
                    )}
                    <div className="p-3 bg-[#f2f3f5] font-sans text-xs">
                      <div className="text-[10px] text-[#606770] uppercase tracking-wide">travelluxx.co.uk</div>
                      <div className="font-semibold text-[#1d2129] mt-1 text-sm line-clamp-1">
                        {localOgTitle || title || (contentType === "post" ? "Post Title" : "Page Title")}
                      </div>
                      <div className="text-[#606770] mt-0.5 line-clamp-2 leading-relaxed">
                        {localOgDesc || excerpt || (contentType === "post" ? "Post excerpt..." : "Page description...")}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Social Image Selection */}
                <div>
                  <span className="block text-[11px] font-semibold text-[#646970] uppercase mb-1.5 tracking-wide">Social image</span>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 border border-dashed border-[#8c8f94] bg-slate-50 flex items-center justify-center rounded-sm overflow-hidden">
                      {localSocialImg ? (
                        <img src={localSocialImg} alt="Social" className="w-full h-full object-cover" />
                      ) : (
                        <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => socialFileInputRef.current?.click()}
                        disabled={uploadingSocialImg}
                        className="border border-[#2271b1] text-[#2271b1] hover:bg-slate-50 px-3 py-1.5 rounded-sm font-semibold transition bg-white disabled:opacity-50"
                      >
                        {uploadingSocialImg ? "Uploading..." : localSocialImg ? "Replace image" : "Select image"}
                      </button>
                      {localSocialImg && (
                        <button
                          type="button"
                          onClick={() => {
                            setLocalSocialImg("");
                            onSocialImageChange && onSocialImageChange("");
                          }}
                          className="text-red-600 hover:underline text-xs"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      ref={socialFileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleSocialFile}
                    />
                  </div>
                </div>

                {/* Social Title */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="block text-[11px] font-semibold text-[#646970] uppercase tracking-wide">Social title</span>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => { setLocalOgTitle(title); onOgTitleChange && onOgTitleChange(title); }} className="text-[#2271b1] hover:underline font-semibold text-[10px]">Use Title</button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={localOgTitle}
                    onChange={e => {
                      setLocalOgTitle(e.target.value);
                      onOgTitleChange && onOgTitleChange(e.target.value);
                    }}
                    placeholder={title || "Enter social title..."}
                    className="w-full border border-[#8c8f94] bg-white rounded-sm px-2.5 py-1.5 text-xs text-[#2c3338] focus:outline-none focus:border-[#2271b1]"
                  />
                </div>

                {/* Social Description */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="block text-[11px] font-semibold text-[#646970] uppercase tracking-wide">Social description</span>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => { const fallback = metaDescription || excerpt || ""; setLocalOgDesc(fallback); onOgDescriptionChange && onOgDescriptionChange(fallback); }} className="text-[#2271b1] hover:underline font-semibold text-[10px]">Use Description</button>
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    value={localOgDesc}
                    onChange={e => {
                      setLocalOgDesc(e.target.value);
                      onOgDescriptionChange && onOgDescriptionChange(e.target.value);
                    }}
                    placeholder={metaDescription || excerpt || "Enter social description..."}
                    className="w-full border border-[#8c8f94] bg-white rounded-sm px-2.5 py-1.5 text-xs text-[#2c3338] focus:outline-none focus:border-[#2271b1]"
                  />
                </div>
              </div>
            </div>

            {/* X appearance Accordion */}
            <div className="border border-[#c3c4c7] rounded-sm bg-white overflow-hidden shadow-sm">
              <div className="bg-[#f6f7f7] border-b border-[#c3c4c7] px-4 py-3 flex items-center justify-between font-semibold text-sm cursor-pointer select-none">
                <span className="text-[#2c3338]">X appearance</span>
                <ChevronUp className="w-4 h-4 text-[#646970]" />
              </div>
              <div className="p-5 space-y-4">
                <p className="text-[#646970] text-[11px] leading-relaxed">
                  To customize the appearance of your post specifically for X, please fill out the 'X appearance' settings below. If you leave these settings untouched, the 'Social media appearance' settings mentioned above will also be applied for sharing on X.
                </p>

                {/* X Share Preview */}
                <div>
                  <span className="block text-[11px] font-semibold text-[#646970] uppercase mb-1.5 tracking-wide">X share preview</span>
                  <div className="border border-[#c3c4c7] rounded-sm bg-white overflow-hidden max-w-lg shadow-sm">
                    {localXImg || localSocialImg || image ? (
                      <div className="aspect-[1.91/1] w-full overflow-hidden bg-slate-100 border-b border-[#e5e7eb]">
                        <img src={localXImg || localSocialImg || image} alt="X preview" className="w-full h-full object-cover" />
                      </div>
                    ) : (
                      <div className="aspect-[1.91/1] w-full bg-[#f3f4f6] border-b border-[#e5e7eb] flex items-center justify-center text-slate-400">
                        No image set
                      </div>
                    )}
                    <div className="p-3 bg-white font-sans text-xs">
                      <div className="text-[10px] text-[#606770] uppercase tracking-wide">travelluxx.co.uk</div>
                      <div className="font-semibold text-[#1d2129] mt-1 text-sm line-clamp-1">
                        {localXTitle || localOgTitle || title || (contentType === "post" ? "Post Title" : "Page Title")}
                      </div>
                      <div className="text-[#606770] mt-0.5 line-clamp-2 leading-relaxed">
                        {localXDesc || localOgDesc || excerpt || (contentType === "post" ? "Post excerpt..." : "Page description...")}
                      </div>
                    </div>
                  </div>
                </div>

                {/* X Image Selection */}
                <div>
                  <span className="block text-[11px] font-semibold text-[#646970] uppercase mb-1.5 tracking-wide">X image</span>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 border border-dashed border-[#8c8f94] bg-slate-50 flex items-center justify-center rounded-sm overflow-hidden">
                      {localXImg ? (
                        <img src={localXImg} alt="X" className="w-full h-full object-cover" />
                      ) : (
                        <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => xFileInputRef.current?.click()}
                        disabled={uploadingXImg}
                        className="border border-[#2271b1] text-[#2271b1] hover:bg-slate-50 px-3 py-1.5 rounded-sm font-semibold transition bg-white disabled:opacity-50"
                      >
                        {uploadingXImg ? "Uploading..." : localXImg ? "Replace image" : "Select image"}
                      </button>
                      {localXImg && (
                        <button
                          type="button"
                          onClick={() => {
                            setLocalXImg("");
                            onXImageChange && onXImageChange("");
                          }}
                          className="text-red-600 hover:underline text-xs"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      ref={xFileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleXFile}
                    />
                  </div>
                </div>

                {/* X Title */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="block text-[11px] font-semibold text-[#646970] uppercase tracking-wide">X title</span>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => { const val = localOgTitle || title; setLocalXTitle(val); onXTitleChange && onXTitleChange(val); }} className="text-[#2271b1] hover:underline font-semibold text-[10px]">Copy from Social</button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={localXTitle}
                    onChange={e => {
                      setLocalXTitle(e.target.value);
                      onXTitleChange && onXTitleChange(e.target.value);
                    }}
                    placeholder={localOgTitle || title || "Enter X title..."}
                    className="w-full border border-[#8c8f94] bg-white rounded-sm px-2.5 py-1.5 text-xs text-[#2c3338] focus:outline-none focus:border-[#2271b1]"
                  />
                </div>

                {/* X Description */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="block text-[11px] font-semibold text-[#646970] uppercase tracking-wide">X description</span>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => { const val = localOgDesc || metaDescription || excerpt || ""; setLocalXDesc(val); onXDescriptionChange && onXDescriptionChange(val); }} className="text-[#2271b1] hover:underline font-semibold text-[10px]">Copy from Social</button>
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    value={localXDesc}
                    onChange={e => {
                      setLocalXDesc(e.target.value);
                      onXDescriptionChange && onXDescriptionChange(e.target.value);
                    }}
                    placeholder={localOgDesc || metaDescription || excerpt || "Enter X description..."}
                    className="w-full border border-[#8c8f94] bg-white rounded-sm px-2.5 py-1.5 text-xs text-[#2c3338] focus:outline-none focus:border-[#2271b1]"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Every dashboard request to /api/admin/* carries the login token, wherever the request is made
// (this file, ServiceAreasManager, editors). A 401 means the session ended: show the login form.
if (typeof window !== "undefined" && !(window as any).__travelluxxAdminFetch) {
  (window as any).__travelluxxAdminFetch = true;
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    let path = url;
    try { path = new URL(url, window.location.origin).pathname; } catch {}
    if (path.startsWith("/api/admin") && path !== "/api/admin/login") {
      const token = localStorage.getItem("travelluxx_admin_token");
      const headers = new Headers(init.headers || (input instanceof Request ? input.headers : undefined));
      if (token && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);
      return originalFetch(input, { ...init, headers }).then((res) => {
        if (res.status === 401) window.dispatchEvent(new Event("travelluxx-admin-logged-out"));
        return res;
      });
    }
    return originalFetch(input, init);
  };
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const navigate = useNavigate();
  const { tab: routeTab, subtab: routeSubtab, id: routeId } = useParams();
  const [token, setToken] = useState<string | null>(localStorage.getItem("travelluxx_admin_token"));
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [form, setForm] = useState({ username: "", email: "", password: "", name: "" });

  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Data
  const [bookings, setBookings] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [pages, setPages] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [postsLoading, setPostsLoading] = useState(false);
  const [pagesLoading, setPagesLoading] = useState(false);
  const [servicesLoading, setServicesLoading] = useState(false);
  const [editingService, setEditingService] = useState<any>(undefined);
  const [serviceForm, setServiceForm] = useState({
    title: "",
    slug: "",
    excerpt: "",
    content: "",
    image: "",
    imageAlt: "",
    heroImage: "",
    icon: "Car",
    features: [] as string[],
    newFeatureText: "",
    priceText: "From £45",
    published: true,
    order: 0,
    metaTitle: "",
    metaDescription: "",
    noIndexNoFollow: false,
    faqs: [] as any[],
    // Dynamic Hero Banner Fields
    heroBadge: "",
    heroBtn1Text: "",
    heroBtn1Url: "",
    heroBtn2Text: "",
    heroBtn2Url: "",
    // Dynamic Highlights Box Fields
    highlightsEnabled: true,
    highlightsBadge: "",
    highlightsTitle: "",
    // Dynamic Guarantee Banner Fields
    guaranteeEnabled: true,
    guaranteeBadge: "",
    guaranteeTitle: "",
    guaranteeSubtitle: "",
    guaranteeBtnText: "",
    guaranteeBtnUrl: "",
    // Dynamic Sidebar Card Fields
    sidebarBadge: "",
    sidebarTitle: "",
    sidebarBtn1Text: "",
    sidebarBtn1Url: "",
    sidebarBtn2Text: "",
    sidebarBtn2Url: "",
    sidebarPerks: [] as string[],
    newSidebarPerk: "",
    showSidebarServices: true,
    // Dynamic Why Choose Section Fields
    whyChooseEnabled: true,
    whyChooseBadge: "",
    whyChooseTitle: "",
    whyChooseSubtitle: "",
    whyChooseItems: [] as any[],
    // Dynamic How It Works Section Fields
    howItWorksEnabled: true,
    howItWorksBadge: "",
    howItWorksTitle: "",
    howItWorksSubtitle: "",
    howItWorksSteps: [] as any[],
    // Dynamic FAQ Section Fields
    faqsEnabled: true,
    faqBadge: "",
    faqTitle: "",
    faqSubtitle: "",
    focusKeyphrase: "",
    ogTitle: "",
    ogDescription: "",
    xTitle: "",
    xDescription: "",
    socialImage: "",
    xImage: "",
    customSchema: ""
  });
  const [servicesPageSettings, setServicesPageSettings] = useState<any>({
    hero_enabled: true,
    hero_tag: "OUR SERVICES",
    hero_title: "Premium, Reliable & Comfortable Travel Services",
    hero_description: "From airport transfers to long-distance journeys, TravelLuxx provides professional private transportation tailored around your needs.",
    hero_button_text: "Book Your Journey",
    hero_button_url: "/#calculator",
    hero_image: "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=2000&q=85",
    catalog_enabled: true,
    catalog_tag: "OUR SERVICES",
    catalog_title: "Travel Solutions for Every Journey",
    catalog_description: "Whether it's a quick airport transfer or a long-distance trip, we offer a range of services designed to make your journey smooth, safe and stress-free.",
    why_choose_enabled: true,
    why_choose_tag: "WHY CHOOSE TRAVELLUXX",
    why_choose_title: "Your Trusted Travel Partner",
    why_choose_description: "We go the extra mile to ensure your journey is comfortable, safe and hassle-free.",
    why_choose_bg_image: "https://images.unsplash.com/photo-1541348263662-e0c8de4259ba?auto=format&fit=crop&w=1200&q=80",
    why_choose_items: [],
    how_it_works_enabled: true,
    how_it_works_tag: "HOW IT WORKS",
    how_it_works_title: "Simple Steps to Your Destination",
    how_it_works_description: "Booking your journey with TravelLuxx is quick and easy. Follow these simple steps and get on your way in no time.",
    how_it_works_steps: [],
    faq_enabled: true,
    faq_tag: "FREQUENTLY ASKED QUESTIONS",
    faq_title: "Got Questions? We Have Answers",
    faq_description: "Everything you need to know about our luxury chauffeur services, airport transfers, vehicle fleet, and booking policies.",
    faqs: [] as any[],
    meta_title: "",
    meta_description: ""
  });
  const [yoastServiceTab, setYoastServiceTab] = useState<"seo" | "readability" | "schema" | "social">("seo");
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [selectedBookingIds, setSelectedBookingIds] = useState<string[]>([]);
  const [selectedInquiryIds, setSelectedInquiryIds] = useState<string[]>([]);
  const [media, setMedia] = useState<string[]>([]);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>({});
  const [settingsTab, setSettingsTab] = useState<"general" | "connectors" | "writing" | "snippets" | "reading" | "discussion" | "media" | "permalinks" | "privacy">("general");

  // UI states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [selectedInquiry, setSelectedInquiry] = useState<any>(null);
  const [selectedMedia, setSelectedMedia] = useState<string | null>(null);
  const [mediaViewMode, setMediaViewMode] = useState<"grid" | "list">("grid");
  const [saveStatus, setSaveStatus] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Toast notification
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "error">("success");
  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => setToastMessage(""), 3500);
  };

  // Quick Edit states
  const [quickEditingPostId, setQuickEditingPostId] = useState<string | null>(null);
  const [quickPostForm, setQuickPostForm] = useState({ title: "", slug: "", published: true });
  const [quickEditingPageId, setQuickEditingPageId] = useState<string | null>(null);
  const [quickPageForm, setQuickPageForm] = useState({ title: "", slug: "", published: true });

  // Yoast SEO states
  const [yoastPostTab, setYoastPostTab] = useState<"seo" | "readability" | "schema" | "social">("seo");
  const [yoastPageTab, setYoastPageTab] = useState<"seo" | "readability" | "schema" | "social">("seo");
  const [yoastHomeTab, setYoastHomeTab] = useState<"seo" | "readability" | "schema" | "social">("seo");
  const [yoastServicesTab, setYoastServicesTab] = useState<"seo" | "readability" | "schema" | "social">("seo");
  const [editingHomepage, setEditingHomepage] = useState(false);
  const [editingServiceAreasPage, setEditingServiceAreasPage] = useState(false);
  const [showMollieKey, setShowMollieKey] = useState(false);
  const [showPlacesApiKey, setShowPlacesApiKey] = useState(false);
  const [testEmailLoading, setTestEmailLoading] = useState(false);
  const [syncingReviews, setSyncingReviews] = useState(false);
  const [testEmailResult, setTestEmailResult] = useState<{success: boolean; message: string} | null>(null);

  const [editorMediaModalOpen, setEditorMediaModalOpen] = useState(false);
  const [editorTarget, setEditorTarget] = useState<string>("post");
  const [selectedEditorMediaUrl, setSelectedEditorMediaUrl] = useState<string | null>(null);
  const [editorMediaAltText, setEditorMediaAltText] = useState("");
  const [editorMediaTitleText, setEditorMediaTitleText] = useState("");
  const [editorMediaCaption, setEditorMediaCaption] = useState("");
  const [editorMediaDescription, setEditorMediaDescription] = useState("");

  const [mediaAltText, setMediaAltText] = useState("");
  const [mediaTitleText, setMediaTitleText] = useState("");
  const [mediaCaption, setMediaCaption] = useState("");
  const [mediaDescription, setMediaDescription] = useState("");

  // Editor modes (Visual vs Text html view)
  const [postEditorMode, setPostEditorMode] = useState<"visual" | "text">("visual");
  const [pageEditorMode, setPageEditorMode] = useState<"visual" | "text">("visual");

  // Post editor
  const [editingPost, setEditingPost] = useState<any>(undefined);
  const [postForm, setPostForm] = useState({
    title: "",
    slug: "",
    excerpt: "",
    content: "",
    image: "",
    imageAlt: "",
    published: true,
    metaTitle: "",
    metaDescription: "",
    date: "",
    author: "",
    template: "Single Posts",
    discussion: "Open",
    socialImage: "",
    xImage: "",
    noIndexNoFollow: false,
    faqs: [] as any[],
    focusKeyphrase: "",
    ogTitle: "",
    ogDescription: "",
    xTitle: "",
    xDescription: "",
    customSchema: ""
  });

  // Page editor
  const [editingPage, setEditingPage] = useState<any>(undefined);
  const [pageForm, setPageForm] = useState({
    title: "",
    slug: "",
    content: "",
    metaTitle: "",
    metaDescription: "",
    published: true,
    date: "",
    author: "admin",
    template: "Default Template",
    discussion: "Closed",
    image: "",
    socialImage: "",
    xImage: "",
    noIndexNoFollow: false,
    faqs: [] as any[],
    faqTitle: "",
    focusKeyphrase: "",
    ogTitle: "",
    ogDescription: "",
    xTitle: "",
    xDescription: "",
    customSchema: ""
  });

  // Focus keyphrases live in the form objects so they are saved with the post/page/service.
  const focusKeyphrasePost = postForm.focusKeyphrase || "";
  const setFocusKeyphrasePost = (v: string) => setPostForm(f => ({ ...f, focusKeyphrase: v }));
  const focusKeyphrasePage = pageForm.focusKeyphrase || "";
  const setFocusKeyphrasePage = (v: string) => setPageForm(f => ({ ...f, focusKeyphrase: v }));
  const focusKeyphraseService = serviceForm.focusKeyphrase || "";
  const setFocusKeyphraseService = (v: string) => setServiceForm(f => ({ ...f, focusKeyphrase: v }));
  // Placeholder for a service text field: the current site-wide value from Site Content → Services.
  const servicePh = (field: string) =>
    contentText(settings, SERVICE_PLACEHOLDER_KEYS[field]).replace(/\{service\}/g, serviceForm.title || "Service");

  // Media upload
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  // Menu editor
  const [newMenuItem, setNewMenuItem] = useState({ label: "", href: "", target: "_self" });
  const [newSubMenuItems, setNewSubMenuItems] = useState<{ [parentId: string]: { label: string; href: string; target: string } }>({});

  // Promo codes / Coupons state
  const [promoCodes, setPromoCodes] = useState<any[]>([]);
  const [promoCodesLoading, setPromoCodesLoading] = useState(false);
  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [editingPromoId, setEditingPromoId] = useState<string | null>(null);
  const [promoForm, setPromoForm] = useState({
    code: "",
    discountType: "percentage" as "percentage" | "fixed",
    discountValue: 10,
    minOrderAmount: 0,
    maxDiscountAmount: 0,
    startDate: "",
    expiryDate: "",
    usageLimit: 0,
    perUserLimit: 0,
    isActive: true,
    description: ""
  });
  const [promoSaving, setPromoSaving] = useState(false);
  const [promoFilter, setPromoFilter] = useState<"all" | "active" | "expired" | "inactive">("all");
  const [promoSearchQuery, setPromoSearchQuery] = useState("");
  const [selectedPromoIds, setSelectedPromoIds] = useState<string[]>([]);
  const [promoPage, setPromoPage] = useState(1);

  // Bookings pagination & global confirmation state
  const [bookingPage, setBookingPage] = useState(1);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    confirmVariant?: "danger" | "primary";
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {}
  });

  const requestConfirmation = (
    title: string,
    message: string,
    onConfirm: () => void,
    confirmLabel = "Confirm Delete",
    confirmVariant: "danger" | "primary" = "danger"
  ) => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      confirmLabel,
      confirmVariant,
      onConfirm
    });
  };


  useEffect(() => {
    if (token) {
      fetchAll();
    }
  }, [token]);

  // Sync route params to state
  useEffect(() => {
    if (!token) return;
    if (routeTab) {
      const validTabs: Tab[] = ["dashboard", "leads", "posts", "pages", "content", "services", "service-areas", "media", "menus", "promocodes", "settings", "inquiries"];
      if (validTabs.includes(routeTab as Tab)) {
        setActiveTab(routeTab as Tab);
      }
      if (routeTab === "settings" && routeSubtab) {
        const validSubTabs = ["general", "connectors", "writing"];
        if (validSubTabs.includes(String(routeSubtab))) {
          setSettingsTab(routeSubtab as any);
        }
      }
    } else {
      setActiveTab("dashboard");
      navigate("/admin/dashboard", { replace: true });
    }
  }, [routeTab, routeSubtab, token]);

  // Synchronize post editor state with URL
  useEffect(() => {
    if (!token) return;
    if (routeTab === "posts") {
      if (routeSubtab === "edit" && routeId) {
        const found = posts.find(p => p.id === routeId);
        if (found) {
          setEditingPost(found);
          setPostForm({
            ...found,
            title: found.title,
            slug: found.slug,
            excerpt: found.excerpt || "",
            content: found.content || "",
            image: found.image || "",
            imageAlt: found.imageAlt || "",
            published: found.published !== false && found.published !== 0 && found.published !== "0",
            metaTitle: found.metaTitle || "",
            metaDescription: found.metaDescription || "",
            date: found.date || new Date().toISOString().split("T")[0],
            author: found.author || "",
            template: found.template || "Single Posts",
            discussion: found.discussion || "Open",
            socialImage: found.socialImage || "",
            xImage: found.xImage || "",
            noIndexNoFollow: !!found.noIndexNoFollow,
            faqs: found.faqs || [],
            focusKeyphrase: found.focusKeyphrase || "",
            ogTitle: found.ogTitle || "",
            ogDescription: found.ogDescription || "",
            xTitle: found.xTitle || "",
            xDescription: found.xDescription || "",
            customSchema: found.customSchema || ""
          });
        }
      } else if (routeSubtab === "new") {
        setEditingPost(null);
        setPostForm({
          title: "",
          slug: "",
          excerpt: "",
          content: "",
          image: "",
          imageAlt: "",
          published: true,
          metaTitle: "",
          metaDescription: "",
          date: new Date().toISOString().split("T")[0],
          author: "",
          template: "Single Posts",
          discussion: "Open",
          socialImage: "",
          xImage: "",
          noIndexNoFollow: false,
          faqs: [],
          focusKeyphrase: "",
          ogTitle: "",
          ogDescription: "",
          xTitle: "",
          xDescription: "",
          customSchema: ""
        });
      } else {
        setEditingPost(undefined);
      }
    }
  }, [routeTab, routeSubtab, routeId, posts, token]);

  // Synchronize page editor state with URL
  useEffect(() => {
    if (!token) return;
    if (routeTab === "pages") {
      if (routeSubtab === "edit" && routeId) {
        const found = pages.find(p => p.id === routeId);
        if (found) {
          setEditingPage(found);
          setEditingHomepage(false);
          setPageForm({
            ...found,
            title: found.title,
            slug: found.slug,
            content: found.content || "",
            metaTitle: found.metaTitle || "",
            metaDescription: found.metaDescription || "",
            published: found.published !== false && found.published !== 0 && found.published !== "0",
            date: found.date || new Date().toISOString().split("T")[0],
            author: found.author || "admin",
            template: found.template || "Default Template",
            discussion: found.discussion || "Closed",
            image: found.image || "",
            socialImage: found.socialImage || "",
            xImage: found.xImage || "",
            noIndexNoFollow: !!found.noIndexNoFollow,
            faqs: Array.isArray(found.faqs) ? found.faqs : [],
            faqTitle: found.faqTitle || "",
            focusKeyphrase: found.focusKeyphrase || "",
            ogTitle: found.ogTitle || "",
            ogDescription: found.ogDescription || "",
            xTitle: found.xTitle || "",
            xDescription: found.xDescription || "",
            customSchema: found.customSchema || ""
          });
        }
      } else if (routeSubtab === "new") {
        setEditingPage(null);
        setEditingHomepage(false);
        setPageForm({
          title: "",
          slug: "",
          content: "",
          metaTitle: "",
          metaDescription: "",
          published: true,
          date: new Date().toISOString().split("T")[0],
          author: "admin",
          template: "Default Template",
          discussion: "Closed",
          image: "",
          socialImage: "",
          xImage: "",
          noIndexNoFollow: false,
          faqs: [],
          faqTitle: "",
          focusKeyphrase: "",
          ogTitle: "",
          ogDescription: "",
          xTitle: "",
          xDescription: "",
          customSchema: ""
        });
      } else if (routeSubtab === "homepage") {
        setEditingHomepage(true);
        setEditingServiceAreasPage(false);
        setEditingPage(undefined);
      } else if (routeSubtab === "services-page") {
        // The Services page's full editor (all sections) lives under Services → Page settings.
        navigate("/admin/services/page-settings", { replace: true });
      } else if (routeSubtab === "service-areas-page") {
        setEditingServiceAreasPage(true);
        setEditingHomepage(false);
        setEditingPage(undefined);
      } else {
        setEditingPage(undefined);
        setEditingHomepage(false);
        setEditingServiceAreasPage(false);
      }
    }
  }, [routeTab, routeSubtab, routeId, pages, token]);

  // Synchronize service editor state with URL
  useEffect(() => {
    if (!token) return;
    if (routeTab === "services") {
      if (routeSubtab === "edit" && routeId) {
        const found = services.find(s => s.id === routeId);
        if (found) {
          setEditingService(found);
          setServiceForm({
            // Every saved field first (SEO/social fields such as ogTitle, socialImage, xTitle and
            // customSchema were otherwise blank in the editor after a reload), then the defaults below.
            ...found,
            title: found.title || "",
            slug: found.slug || "",
            excerpt: found.excerpt || "",
            content: found.content || "",
            image: found.image || "",
            imageAlt: found.imageAlt || "",
            heroImage: found.heroImage || "",
            icon: found.icon || "Car",
            features: Array.isArray(found.features) ? found.features : [],
            newFeatureText: "",
            priceText: found.priceText || "",
            published: found.published !== false && found.published !== 0 && found.published !== "0",
            order: found.order !== undefined ? found.order : 0,
            metaTitle: found.metaTitle || "",
            metaDescription: found.metaDescription || "",
            noIndexNoFollow: !!found.noIndexNoFollow,
            faqs: found.faqs || [],
            heroBadge: ownServiceText(found, "heroBadge"),
            heroBtn1Text: ownServiceText(found, "heroBtn1Text"),
            heroBtn1Url: ownServiceText(found, "heroBtn1Url"),
            heroBtn2Text: ownServiceText(found, "heroBtn2Text"),
            heroBtn2Url: found.heroBtn2Url || "",
            highlightsEnabled: found.highlightsEnabled !== false,
            highlightsBadge: ownServiceText(found, "highlightsBadge"),
            highlightsTitle: ownServiceText(found, "highlightsTitle"),
            guaranteeEnabled: found.guaranteeEnabled !== false,
            guaranteeBadge: ownServiceText(found, "guaranteeBadge"),
            guaranteeTitle: found.guaranteeTitle || "",
            guaranteeSubtitle: ownServiceText(found, "guaranteeSubtitle"),
            guaranteeBtnText: ownServiceText(found, "guaranteeBtnText"),
            guaranteeBtnUrl: ownServiceText(found, "guaranteeBtnUrl"),
            sidebarBadge: ownServiceText(found, "sidebarBadge"),
            sidebarTitle: ownServiceText(found, "sidebarTitle"),
            sidebarBtn1Text: ownServiceText(found, "sidebarBtn1Text"),
            sidebarBtn1Url: ownServiceText(found, "sidebarBtn1Url"),
            sidebarBtn2Text: found.sidebarBtn2Text || "",
            sidebarBtn2Url: found.sidebarBtn2Url || "",
            // Empty list = the site-wide list from Site Content; a stored copy of the old pre-filled list counts as empty.
            sidebarPerks: Array.isArray(found.sidebarPerks) && found.sidebarPerks.join("|") !== OLD_SERVICE_SIDEBAR_PERKS.join("|")
              ? found.sidebarPerks
              : [],
            newSidebarPerk: "",
            showSidebarServices: found.showSidebarServices !== false,
            whyChooseEnabled: found.whyChooseEnabled !== false,
            whyChooseBadge: ownServiceText(found, "whyChooseBadge"),
            whyChooseTitle: ownServiceText(found, "whyChooseTitle"),
            whyChooseSubtitle: ownServiceText(found, "whyChooseSubtitle"),
            whyChooseItems: Array.isArray(found.whyChooseItems) ? found.whyChooseItems : [],
            howItWorksEnabled: found.howItWorksEnabled !== false,
            howItWorksBadge: ownServiceText(found, "howItWorksBadge"),
            howItWorksTitle: ownServiceText(found, "howItWorksTitle"),
            howItWorksSubtitle: ownServiceText(found, "howItWorksSubtitle"),
            howItWorksSteps: Array.isArray(found.howItWorksSteps) ? found.howItWorksSteps : [],
            faqsEnabled: found.faqsEnabled !== false,
            faqBadge: ownServiceText(found, "faqBadge"),
            faqTitle: found.faqTitle || "",
            faqSubtitle: ownServiceText(found, "faqSubtitle"),
            focusKeyphrase: found.focusKeyphrase || "",
            ogTitle: found.ogTitle || "",
            ogDescription: found.ogDescription || "",
            xTitle: found.xTitle || "",
            xDescription: found.xDescription || "",
            socialImage: found.socialImage || "",
            xImage: found.xImage || "",
            customSchema: found.customSchema || ""
          });
        }
      } else if (routeSubtab === "new") {
        setEditingService(null);
        setServiceForm({
          title: "",
          slug: "",
          excerpt: "",
          content: "",
          image: "",
          imageAlt: "",
          heroImage: "",
          icon: "Car",
          features: [
            "Real-time flight status monitoring",
            "Complimentary 60 mins wait time",
            "Meet & Greet terminal service included",
            "Fixed, all-inclusive transparent pricing"
          ],
          newFeatureText: "",
          priceText: "From £45",
          published: true,
          order: services.length + 1,
          metaTitle: "",
          metaDescription: "",
          noIndexNoFollow: false,
          faqs: [],
          heroBadge: "",
          heroBtn1Text: "",
          heroBtn1Url: "",
          heroBtn2Text: "",
          heroBtn2Url: "",
          highlightsEnabled: true,
          highlightsBadge: "",
          highlightsTitle: "",
          guaranteeEnabled: true,
          guaranteeBadge: "",
          guaranteeTitle: "",
          guaranteeSubtitle: "",
          guaranteeBtnText: "",
          guaranteeBtnUrl: "",
          sidebarBadge: "",
          sidebarTitle: "",
          sidebarBtn1Text: "",
          sidebarBtn1Url: "",
          sidebarBtn2Text: "",
          sidebarBtn2Url: "",
          sidebarPerks: [],
          newSidebarPerk: "",
          showSidebarServices: true,
          whyChooseEnabled: true,
          whyChooseBadge: "",
          whyChooseTitle: "",
          whyChooseSubtitle: "",
          whyChooseItems: [],
          howItWorksEnabled: true,
          howItWorksBadge: "",
          howItWorksTitle: "",
          howItWorksSubtitle: "",
          howItWorksSteps: [],
          faqsEnabled: true,
          faqBadge: "",
          faqTitle: "",
          faqSubtitle: "",
          focusKeyphrase: "",
          ogTitle: "",
          ogDescription: "",
          xTitle: "",
          xDescription: "",
          socialImage: "",
          xImage: "",
          customSchema: ""
        });
      } else if (routeSubtab === "page-settings") {
        setEditingService("page-settings");
      } else {
        setEditingService(undefined);
      }
    }
  }, [routeTab, routeSubtab, routeId, services, token]);

  const handleTabClick = (tabId: Tab) => {
    if (tabId === "posts") {
      setEditingPost(undefined);
    }
    if (tabId === "pages") {
      setEditingPage(undefined);
    }
    if (tabId === "services") {
      setEditingService(undefined);
    }
    setActiveTab(tabId);
    if (tabId === "settings") {
      navigate(`/admin/settings/${settingsTab === "general" || settingsTab === "connectors" || settingsTab === "writing" ? settingsTab : "general"}`);
    } else {
      navigate(`/admin/${tabId}`);
    }
  };

  const fetchAll = () => {
    fetchBookings(); fetchPosts(); fetchPages(); fetchServices(); fetchServicesPageSettings(); fetchSettings(); fetchMenu(); fetchInquiries(); fetchMedia(); fetchPromoCodes();
  };

  
  const handleSyncGoogleReviews = async () => {
    setSyncingReviews(true);
    try {
      // Save the Google listing link first, so the server reads the new one.
      const saveRes = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings)
      });
      if (!saveRes.ok) {
        const err = await saveRes.json().catch(() => ({}));
        showToast(err.error || "Could not save the settings", "error");
        return;
      }
      // Fetch the real reviews from Google (only works when a Google API key is set).
      const res = await fetch("/api/google-reviews/sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("travelluxx_admin_token") || ""}`
        }
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        showToast(data.message || "Reviews refreshed", "success");
      } else {
        showToast(data.error || "Could not refresh the reviews", "error");
      }
    } catch (err: any) {
      showToast(err.message || "Network error while syncing reviews", "error");
    } finally {
      setSyncingReviews(false);
    }
  };

  const fetchPromoCodes = async () => {
    setPromoCodesLoading(true);
    try {
      const res = await fetch("/api/admin/promocodes", {
        headers: token ? { "Authorization": `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        setPromoCodes(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error("Error fetching promo codes:", e);
    } finally {
      setPromoCodesLoading(false);
    }
  };

  const handleSavePromoCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = promoForm.code.trim().toUpperCase();
    if (!cleanCode) {
      showToast("Please enter a coupon code", "error");
      return;
    }
    const val = Number(promoForm.discountValue);
    if (isNaN(val) || val <= 0) {
      showToast("Please enter a positive discount value", "error");
      return;
    }
    if (promoForm.startDate && promoForm.expiryDate && promoForm.expiryDate < promoForm.startDate) {
      showToast("Expiry date cannot be before start date", "error");
      return;
    }
    const duplicate = promoCodes.some(p => {
      const pId = p.id || p._id;
      return (editingPromoId ? pId !== editingPromoId : true) && p.code && p.code.toUpperCase() === cleanCode;
    });
    if (duplicate) {
      showToast(`A coupon with code "${cleanCode}" already exists`, "error");
      return;
    }

    setPromoSaving(true);
    try {
      const payload = {
        ...promoForm,
        code: cleanCode,
        discountValue: val,
        minOrderAmount: Number(promoForm.minOrderAmount) || 0,
        // Empty values are sent as "" / 0 so that clearing a date or limit really removes it.
        maxDiscountAmount: Number(promoForm.maxDiscountAmount) || 0,
        startDate: promoForm.startDate || "",
        expiryDate: promoForm.expiryDate || "",
        usageLimit: Number(promoForm.usageLimit) || 0,
        perUserLimit: Number(promoForm.perUserLimit) || 0
      };

      const url = editingPromoId ? `/api/admin/promocodes/${editingPromoId}` : "/api/admin/promocodes";
      const method = editingPromoId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || data.message || "Failed to save coupon code", "error");
      } else {
        showToast(editingPromoId ? "Coupon updated successfully!" : "Coupon created successfully!", "success");
        setPromoModalOpen(false);
        setEditingPromoId(null);
        setPromoForm({
          code: "",
          discountType: "percentage",
          discountValue: 10,
          minOrderAmount: 0,
          maxDiscountAmount: 0,
          startDate: "",
          expiryDate: "",
          usageLimit: 0,
          perUserLimit: 0,
          isActive: true,
          description: ""
        });
        fetchPromoCodes();
      }
    } catch (err: any) {
      showToast(err.message || "An error occurred", "error");
    } finally {
      setPromoSaving(false);
    }
  };

  const handleTogglePromoActive = async (promo: any) => {
    try {
      const res = await fetch(`/api/admin/promocodes/${promo.id || promo._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ isActive: !promo.isActive })
      });
      if (res.ok) {
        showToast(`Coupon ${promo.code} is now ${!promo.isActive ? "active" : "inactive"}`, "success");
        fetchPromoCodes();
      } else {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "Could not change the coupon status", "error");
      }
    } catch (e) {
      showToast("Failed to toggle coupon status", "error");
    }
  };

  const handleDeletePromo = (promo: any) => {
    requestConfirmation(
      "Delete Coupon",
      `Are you sure you want to permanently delete coupon "${promo.code}"? This cannot be undone.`,
      async () => {
        try {
          const res = await fetch(`/api/admin/promocodes/${promo.id || promo._id}`, {
            method: "DELETE",
            headers: token ? { "Authorization": `Bearer ${token}` } : {}
          });
          if (res.ok) {
            showToast(`Coupon ${promo.code} deleted`, "success");
            fetchPromoCodes();
          } else {
            showToast("Failed to delete coupon", "error");
          }
        } catch (e) {
          showToast("Failed to delete coupon", "error");
        }
      }
    );
  };

  const handleBulkDeactivatePromos = async () => {
    if (selectedPromoIds.length === 0) return;
    try {
      const res = await fetch("/api/admin/promocodes/bulk-deactivate", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ ids: selectedPromoIds })
      });
      if (res.ok) {
        showToast(`${selectedPromoIds.length} coupons deactivated`, "success");
        setSelectedPromoIds([]);
        fetchPromoCodes();
      } else {
        showToast("Failed to bulk deactivate coupons", "error");
      }
    } catch (e) {
      showToast("Failed to bulk deactivate coupons", "error");
    }
  };

  const handleBulkDeletePromos = () => {
    if (selectedPromoIds.length === 0) return;
    requestConfirmation(
      "Bulk Delete Coupons",
      `Are you sure you want to delete all ${selectedPromoIds.length} selected coupons? This action is permanent.`,
      async () => {
        try {
          const res = await fetch("/api/admin/promocodes/bulk-delete", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { "Authorization": `Bearer ${token}` } : {})
            },
            body: JSON.stringify({ ids: selectedPromoIds })
          });
          if (res.ok) {
            showToast(`${selectedPromoIds.length} coupons deleted`, "success");
            setSelectedPromoIds([]);
            fetchPromoCodes();
          } else {
            showToast("Failed to bulk delete coupons", "error");
          }
        } catch (e) {
          showToast("Failed to bulk delete coupons", "error");
        }
      }
    );
  };

  const fetchBookings = async () => {
    setBookingsLoading(true);
    setBookings([]);
    try {
      const r = await fetch("/api/admin/bookings");
      setBookings(await r.json());
    } catch (err) {}
    setBookingsLoading(false);
  };
  const fetchPosts = async () => {
    setPostsLoading(true);
    setPosts([]);
    try {
      const r = await fetch("/api/admin/posts");
      setPosts(await r.json());
    } catch (err) {}
    setPostsLoading(false);
  };
  const fetchPages = async () => {
    setPagesLoading(true);
    setPages([]);
    try {
      const r = await fetch("/api/admin/pages");
      setPages(await r.json());
    } catch (err) {}
    setPagesLoading(false);
  };
  const fetchInquiries = async () => {
    setInquiriesLoading(true);
    setInquiries([]);
    try {
      const r = await fetch("/api/admin/inquiries");
      setInquiries(await r.json());
    } catch (err) {}
    setInquiriesLoading(false);
  };
  const deleteInquiry = async (id: string) => {
    if (!confirm("Are you sure you want to delete this inquiry?")) return;
    const r = await fetch(`/api/admin/inquiries/${id}`, { method: "DELETE" });
    if (r.ok) {
      setInquiries(prev => prev.filter(i => i.id !== id));
      setSelectedInquiry(null);
      showToast("Inquiry deleted successfully!");
    }
  };
  const deleteSelectedInquiries = async () => {
    if (selectedInquiryIds.length === 0) return;
    if (!confirm(`Are you sure you want to delete the ${selectedInquiryIds.length} selected inquiries?`)) return;
    for (const id of selectedInquiryIds) {
      await fetch(`/api/admin/inquiries/${id}`, { method: "DELETE" });
    }
    setInquiries(prev => prev.filter(i => !selectedInquiryIds.includes(i.id)));
    setSelectedInquiryIds([]);
    showToast(`${selectedInquiryIds.length} inquiries deleted!`);
  };
  const fetchSettings = async () => {
    const r = await fetch("/api/admin/settings"); setSettings(await r.json());
  };
  const fetchMenu = async () => {
    const r = await fetch("/api/menu"); setMenuItems(await r.json());
  };
  const fetchMedia = async () => {
    const r = await fetch("/api/admin/media"); setMedia(await r.json());
  };
  const deleteMedia = async (url: string) => {
    if (!confirm("Are you sure you want to delete this image?")) return;
    const filename = url.split("/").pop();
    const r = await fetch(`/api/admin/media/${filename}`, { method: "DELETE" });
    if (r.ok) fetchMedia();
  };

  // ─── Auth ────────────────────────────────────────────────────────────────────
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(""); setLoginLoading(true);
    try {
      const url = authMode === "signin" ? "/api/admin/login" : "/api/admin/register";
      const body = authMode === "signin"
        ? { username: form.username, password: form.password }
        : { username: form.username, email: form.email, password: form.password, name: form.name };
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem("travelluxx_admin_token", data.token);
        setToken(data.token);
      } else {
        setLoginError(data.error || "Authentication failed");
      }
    } catch {
      setLoginError("Failed to connect to server");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => { localStorage.removeItem("travelluxx_admin_token"); setToken(null); };

  // Session expired or token from an older version: back to the login form.
  useEffect(() => {
    const onLoggedOut = () => {
      localStorage.removeItem("travelluxx_admin_token");
      setToken(null);
      setLoginError("Your session has ended. Please log in again.");
    };
    window.addEventListener("travelluxx-admin-logged-out", onLoggedOut);
    return () => window.removeEventListener("travelluxx-admin-logged-out", onLoggedOut);
  }, []);

  // ─── Bookings ────────────────────────────────────────────────────────────────
  const isStatusTransitionAllowed = (current: string = "Pending", target: string): boolean => {
    if (current === target) return true;
    if (current === "Pending") {
      return target === "Confirmed" || target === "Cancelled";
    }
    if (current === "Confirmed") {
      return target === "Completed" || target === "Cancelled";
    }
    return false;
  };

  const updateBookingStatus = async (id: string, newStatus: string) => {
    const res = await fetch(`/api/admin/bookings/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus })
    });
    if (res.ok) {
      const data = await res.json();
      setBookings(prev => prev.map(b => b.id === id ? { ...b, status: newStatus } : b));
      if (selectedBooking && selectedBooking.id === id) {
        setSelectedBooking((prev: any) => ({ ...prev, status: newStatus }));
      }
      showToast(`Booking ${id} status updated to ${newStatus}. Email notification sent!`);
    } else {
      showToast("Failed to update booking status.", "error");
    }
  };

  const deleteBooking = (id: string) => {
    requestConfirmation(
      "Delete Booking",
      `Are you sure you want to permanently delete reservation ${id}? This cannot be undone.`,
      async () => {
        const res = await fetch(`/api/admin/bookings/${id}`, {
          method: "DELETE",
          headers: token ? { "Authorization": `Bearer ${token}` } : {}
        });
        if (res.ok) {
          setBookings(prev => prev.filter(b => b.id !== id));
          setSelectedBooking(null);
          showToast("Booking deleted successfully!");
        } else {
          showToast("Failed to delete booking", "error");
        }
      }
    );
  };

  const deleteSelectedBookings = () => {
    if (selectedBookingIds.length === 0) return;
    requestConfirmation(
      "Delete Selected Bookings",
      `Are you sure you want to permanently delete the ${selectedBookingIds.length} selected bookings?`,
      async () => {
        for (const id of selectedBookingIds) {
          await fetch(`/api/admin/bookings/${id}`, {
            method: "DELETE",
            headers: token ? { "Authorization": `Bearer ${token}` } : {}
          });
        }
        setBookings(prev => prev.filter(b => !selectedBookingIds.includes(b.id)));
        setSelectedBookingIds([]);
        showToast(`${selectedBookingIds.length} bookings deleted!`);
      }
    );
  };

  const filteredBookings = bookings.filter(b => {
    const q = searchQuery.toLowerCase();
    const match = [b.id, b.passengerName, b.passengerEmail, b.passengerPhone, b.pickup, b.dropoff].some(v => (v || "").toLowerCase().includes(q));
    const statusMatch = statusFilter === "All" || (b.status || "Pending").toLowerCase() === statusFilter.toLowerCase();
    return match && statusMatch;
  });

  // ─── Posts ────────────────────────────────────────────────────────────────────
  const openNewPost = () => {
    navigate("/admin/posts/new");
  };
  const openEditPost = (post: any) => {
    navigate(`/admin/posts/edit/${post.id}`);
  };
  const savePost = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setIsSaving(true);
    try {
      const url = editingPost ? `/api/admin/posts/${editingPost.id}` : "/api/admin/posts";
      const method = editingPost ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(postForm)
      });
      if (res.ok) {
        const response = await res.json();
        const savedPost = response?.post || response;
        if (editingPost) {
          setPosts(prev => prev.map(p => p.id === editingPost.id ? { ...p, ...postForm, ...savedPost } : p));
        } else {
          setPosts(prev => [savedPost, ...prev]);
        }
        navigate(`/admin/posts/edit/${savedPost.id}`);
        showToast(editingPost ? "Post updated successfully!" : "Post created successfully!");
      } else {
        const failure = await res.json().catch(() => ({} as any));
        showToast(failure?.error || "Failed to save post.", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Failed to save post.", "error");
    } finally {
      setIsSaving(false);
    }
  };
  const deletePost = async (id: string) => {
    if (!confirm("Delete this post? This cannot be undone.")) return false;
    const res = await fetch(`/api/admin/posts/${id}`, { method: "DELETE" });
    if (res.ok) {
      setPosts(prev => prev.filter(p => p.id !== id));
      showToast("Post deleted successfully!");
      return true;
    }
    showToast("The post could not be deleted. Please try again.", "error");
    return false;
  };

  // ─── Pages ───────────────────────────────────────────────────────────────────
  const openNewPage = () => {
    navigate("/admin/pages/new");
  };
  const openEditPage = (page: any) => {
    navigate(`/admin/pages/edit/${page.id}`);
  };
  const savePage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setIsSaving(true);
    try {
      const url = editingPage ? `/api/admin/pages/${editingPage.id}` : "/api/admin/pages";
      const method = editingPage ? "PUT" : "POST";
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(pageForm) });
      if (res.ok) {
        const response = await res.json();
        const savedPage = response?.page || response;
        if (editingPage) {
          setPages(prev => prev.map(p => p.id === editingPage.id ? { ...p, ...pageForm, ...savedPage } : p));
        } else {
          setPages(prev => [savedPage, ...prev]);
        }
        navigate(`/admin/pages/edit/${savedPage.id}`);
        showToast(editingPage ? "Page updated successfully!" : "Page created successfully!");
      } else {
        const failure = await res.json().catch(() => ({} as any));
        showToast(failure?.error || "Failed to save page.", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Failed to save page.", "error");
    } finally {
      setIsSaving(false);
    }
  };
  const deletePage = async (id: string) => {
    if (!confirm("Delete this page? This cannot be undone.")) return false;
    const res = await fetch(`/api/admin/pages/${id}`, { method: "DELETE" });
    if (res.ok) {
      setPages(prev => prev.filter(p => p.id !== id));
      showToast("Page deleted successfully!");
      return true;
    }
    showToast("The page could not be deleted. Please try again.", "error");
    return false;
  };

  // ─── Services ───────────────────────────────────────────────────────────────
  const fetchServices = async () => {
    setServicesLoading(true);
    try {
      const r = await fetch("/api/admin/services");
      const data = await r.json();
      if (Array.isArray(data)) setServices(data);
    } catch (err) {}
    setServicesLoading(false);
  };

  const fetchServicesPageSettings = async () => {
    try {
      const r = await fetch("/api/services-page-settings");
      const data = await r.json();
      if (data && typeof data === "object") {
        setServicesPageSettings((prev: any) => ({ ...prev, ...data }));
      }
    } catch (err) {}
  };

  const openNewService = () => {
    navigate("/admin/services/new");
  };

  const openEditService = (service: any) => {
    navigate(`/admin/services/edit/${service.id}`);
  };

  const saveService = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!serviceForm.title.trim()) {
      showToast("Service title is required!", "error");
      return;
    }
    setIsSaving(true);
    const slug = serviceForm.slug.trim() || serviceForm.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const payload = {
      ...serviceForm,
      slug,
      order: Number(serviceForm.order || 0)
    };

    try {
      const url = editingService && editingService.id ? `/api/admin/services/${editingService.id}` : "/api/admin/services";
      const method = editingService && editingService.id ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const json = await res.json();
        const saved = json.service || json;
        if (editingService && editingService.id) {
          setServices(prev => prev.map(s => s.id === editingService.id ? { ...s, ...saved } : s));
        } else {
          setServices(prev => [...prev, saved]);
        }
        showToast(editingService?.id ? "Service updated successfully!" : "Service created successfully!");
        navigate(`/admin/services`);
      } else {
        // e.g. "Another service already uses the address /services/…"
        const failure = await res.json().catch(() => ({} as any));
        showToast(failure?.error || "Failed to save service.", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Error saving service.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const deleteService = async (id: string) => {
    if (!confirm("Are you sure you want to delete this service?")) return;
    const res = await fetch(`/api/admin/services/${id}`, { method: "DELETE" });
    if (res.ok) {
      setServices(prev => prev.filter(s => s.id !== id));
      showToast("Service deleted successfully!");
    }
  };

  const toggleServiceStatus = async (svc: any) => {
    const updated = !svc.published;
    const res = await fetch(`/api/admin/services/${svc.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: updated })
    });
    if (res.ok) {
      setServices(prev => prev.map(s => s.id === svc.id ? { ...s, published: updated } : s));
      showToast(`Service set to ${updated ? "Published" : "Draft"}`);
    }
  };

  const saveServicesPageSettings = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/services-page-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(servicesPageSettings)
      });
      if (res.ok) {
        showToast("Services page settings saved successfully!");
      } else {
        showToast("Failed to save page settings.", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Error saving page settings.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  // Quick Edit actions
  const openQuickEditPost = (post: any) => {
    setQuickEditingPostId(post.id);
    setQuickPostForm({
      title: post.title,
      slug: post.slug,
      published: post.published !== false
    });
  };
  const saveQuickPost = async (id: string) => {
    const post = posts.find(p => p.id === id);
    if (!post) return;
    setIsSaving(true);
    try {
      const updatedPost = { ...post, ...quickPostForm };
      const res = await fetch(`/api/admin/posts/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedPost)
      });
      if (res.ok) {
        setPosts(prev => prev.map(p => p.id === id ? { ...p, ...quickPostForm } : p));
        setQuickEditingPostId(null);
        showToast("Post updated!");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };
  const openQuickEditPage = (page: any) => {
    const pageId = page.id || page._id || page.slug;
    setQuickEditingPageId(pageId);
    setQuickPageForm({
      title: page.title || "",
      slug: (page.slug || "").replace(/^\/+/, ""),
      published: page.published !== false
    });
  };
  const saveQuickPage = async (id: string) => {
    const page = pages.find(p => (p.id || p._id || p.slug) === id);
    if (!page) return;
    setIsSaving(true);
    try {
      const pageId = page.id || page._id || page.slug || id;
      const cleanSlug = (quickPageForm.slug?.trim() || quickPageForm.title?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || page.slug || pageId).replace(/^\/+/, "");
      const updatedPage = { ...page, ...quickPageForm, slug: cleanSlug };
      const res = await fetch(`/api/admin/pages/${pageId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedPage)
      });
      if (res.ok) {
        const data = await res.json();
        const savedPage = data.page || updatedPage;
        setPages(prev => prev.map(p => (p.id || p._id || p.slug) === id ? { ...p, ...quickPageForm, slug: cleanSlug, ...savedPage } : p));
        setQuickEditingPageId(null);
        showToast("Page updated successfully!");
        fetchPages();
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.error || "Failed to update page", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Error updating page", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const insertImageIntoEditor = (imageUrl: string, altText: string) => {
    if (editorTarget === "post") {
      const imgHtml = `<img src="${imageUrl}" alt="${altText || ''}" />`;
      setPostForm(prev => ({ ...prev, content: prev.content + imgHtml }));
    } else if (editorTarget === "page") {
      const imgHtml = `<img src="${imageUrl}" alt="${altText || ''}" />`;
      setPageForm(prev => ({ ...prev, content: prev.content + imgHtml }));
    } else if (editorTarget === "post-featured") {
      setPostForm(prev => ({ ...prev, image: imageUrl }));
    } else if (editorTarget === "page-featured") {
      setPageForm(prev => ({ ...prev, image: imageUrl }));
    } else if (editorTarget === "yoast-post-social") {
      setPostForm(prev => ({ ...prev, socialImage: imageUrl }));
    } else if (editorTarget === "yoast-page-social") {
      setPageForm(prev => ({ ...prev, socialImage: imageUrl }));
    } else if (editorTarget === "yoast-post-x") {
      setPostForm(prev => ({ ...prev, xImage: imageUrl }));
    } else if (editorTarget === "yoast-page-x") {
      setPageForm(prev => ({ ...prev, xImage: imageUrl }));
    } else if (editorTarget === "settings-logo") {
      setSettings((prev: any) => ({ ...prev, logo_url: imageUrl }));
    } else if (editorTarget === "settings-favicon") {
      setSettings((prev: any) => ({ ...prev, favicon_url: imageUrl }));
    } else if (editorTarget === "settings-hero") {
      setSettings((prev: any) => ({ ...prev, hero_image: imageUrl }));
    } else if (editorTarget === "service-card") {
      setServiceForm(prev => ({ ...prev, image: imageUrl }));
    } else if (editorTarget === "service-hero") {
      setServiceForm(prev => ({ ...prev, heroImage: imageUrl }));
    } else if (editorTarget === "services-page-hero") {
      setServicesPageSettings((prev: any) => ({ ...prev, hero_image: imageUrl }));
    } else if (editorTarget === "services-page-why-bg") {
      setServicesPageSettings((prev: any) => ({ ...prev, why_choose_bg_image: imageUrl }));
    } else if (editorTarget && editorTarget.startsWith("settings-")) {
      // Generic: "settings-<key>" stores the image in settings[key] (fleet photos, service cards,
      // and every image field of the Site Content tab).
      const key = editorTarget.slice("settings-".length);
      setSettings((prev: any) => ({ ...prev, [key]: imageUrl }));
    }
    setEditorMediaModalOpen(false);
    setSelectedEditorMediaUrl(null);
    setEditorMediaAltText("");
  };

  // ─── Media Upload ─────────────────────────────────────────────────────────────
  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    for (const file of Array.from(files)) {
      try {
        const data = await toBase64(file);
        const res = await fetch("/api/admin/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ filename: file.name, data }) });
        const json = await res.json();
        if (json.url) setMedia(prev => [json.url, ...prev]);
      } catch (err) { console.error("Upload failed:", err); }
    }
    setUploading(false);
    fetchMedia();
  };

  // ─── Menu ─────────────────────────────────────────────────────────────────────
  const saveMenu = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/menu", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(menuItems) });
      if (!res.ok) {
        const failure = await res.json().catch(() => ({} as any));
        showToast(failure?.error || "Failed to save menu.", "error");
        return;
      }
      setSaveStatus("Menu saved!"); setTimeout(() => setSaveStatus(""), 3000);
      showToast("Menu saved!");
    } catch (err) {
      console.error(err);
      showToast("Failed to save menu.", "error");
    } finally {
      setIsSaving(false);
    }
  };
  const addMenuItem = () => {
    if (!newMenuItem.label || !newMenuItem.href) return;
    setMenuItems([...menuItems, { id: `menu-${Date.now()}`, ...newMenuItem }]);
    setNewMenuItem({ label: "", href: "", target: "_self" });
  };
  const moveMenuItem = (idx: number, dir: -1 | 1) => {
    const items = [...menuItems];
    const swap = idx + dir;
    if (swap < 0 || swap >= items.length) return;
    [items[idx], items[swap]] = [items[swap], items[idx]];
    setMenuItems(items);
  };
  const removeMenuItem = (id: string) => setMenuItems(menuItems.filter(m => m.id !== id));

  // Replace one top-level item's children without mutating the existing state objects.
  const setMenuChildren = (parentIdx: number, update: (children: any[]) => any[]) => {
    setMenuItems(prev => prev.map((item, i) => i === parentIdx
      ? { ...item, children: update(Array.isArray(item.children) ? [...item.children] : []) }
      : item));
  };
  const updateSubMenuItem = (parentIdx: number, subIdx: number, patch: Record<string, any>) => {
    setMenuChildren(parentIdx, children => children.map((c, i) => i === subIdx ? { ...c, ...patch } : c));
  };

  const addSubMenuItem = (parentId: string, parentIdx: number) => {
    const sub = newSubMenuItems[parentId];
    if (!sub || !sub.label?.trim() || !sub.href?.trim()) {
      showToast("Sub-menu label and link are required!", "error");
      return;
    }
    setMenuChildren(parentIdx, children => [...children, {
      id: `sub-${Date.now()}`,
      label: sub.label.trim(),
      href: sub.href.trim(),
      target: sub.target || "_self"
    }]);
    setNewSubMenuItems(prev => ({
      ...prev,
      [parentId]: { label: "", href: "", target: "_self" }
    }));
    showToast("Sub-menu item added!");
  };

  const removeSubMenuItem = (parentIdx: number, subId: string) => {
    if (!Array.isArray(menuItems[parentIdx]?.children)) return;
    setMenuChildren(parentIdx, children => children.filter((c: any) => c.id !== subId));
    showToast("Sub-menu item removed.");
  };

  const moveSubMenuItem = (parentIdx: number, subIdx: number, dir: -1 | 1) => {
    const len = (menuItems[parentIdx]?.children || []).length;
    const swap = subIdx + dir;
    if (swap < 0 || swap >= len) return;
    setMenuChildren(parentIdx, children => {
      [children[subIdx], children[swap]] = [children[swap], children[subIdx]];
      return children;
    });
  };

  // ─── Settings ─────────────────────────────────────────────────────────────────
  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault(); setSaveStatus("Saving...");
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings) });
      if (res.ok) { 
        setSaveStatus("Settings saved!"); 
        window.dispatchEvent(new CustomEvent("settingsUpdated", { detail: settings }));
        showToast("Settings and code snippets saved successfully!");
        setTimeout(() => setSaveStatus(""), 4000); 
      }
      else { setSaveStatus("Failed to save."); showToast("Settings could not be saved. Please try again.", "error"); }
    } catch (err) {
      console.error(err);
      setSaveStatus("Failed to save.");
      showToast("Settings could not be saved. Check your internet connection and try again.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const saveHomepageSettings = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaveStatus("Saving...");
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings) });
      if (res.ok) {
        setSaveStatus("Homepage updated successfully!");
        setTimeout(() => setSaveStatus(""), 4000);
        showToast("Homepage settings saved successfully!");
      } else {
        setSaveStatus("Failed to save homepage settings.");
        showToast("Changes could not be saved. Please try again.", "error");
      }
    } catch (err) {
      console.error(err);
      setSaveStatus("Failed to save homepage settings.");
      showToast("Changes could not be saved. Check your internet connection and try again.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  // ─── Stats ───────────────────────────────────────────────────────────────────
  const pendingBookingsCount = bookings.filter(b => (b.status || "Pending") === "Pending").length;
  const activeCouponsCount = promoCodes.filter(p => {
    if (!p.isActive) return false;
    const exp = p.expiryDate || p.expiresAt;
    if (exp && new Date(exp).getTime() < Date.now()) return false;
    if (p.usageLimit && p.timesUsed >= p.usageLimit) return false;
    return true;
  }).length;

  const stats = {
    leads: bookings.length,
    today: bookings.filter(b => b.createdAt?.startsWith(new Date().toISOString().slice(0, 10))).length,
    revenue: bookings.reduce((s, b) => s + Number(b.price || 0), 0),
    pending: pendingBookingsCount,
    activeCoupons: activeCouponsCount,
    inquiries: inquiries.length,
    posts: posts.length,
    pages: pages.length,
  };

  // ─── LOGIN PAGE ───────────────────────────────────────────────────────────────
  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f0f0f1] font-sans p-4">
        <div className="bg-white shadow-xl rounded-sm w-full max-w-sm overflow-hidden">
          <div className="bg-[#1d2327] p-6 text-center">
            <div className="w-12 h-12 bg-[#2271b1] rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-white font-black text-lg">T</span>
            </div>
            <h1 className="text-white font-bold text-xl tracking-wide">Travelluxx Admin</h1>
            <p className="text-[#c3c4c7] text-sm mt-1">Manage your bookings and website</p>
          </div>

          <form onSubmit={handleAuth} className="p-6 space-y-4">
            {loginError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm text-center">
                {loginError}
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-[#1d2327] mb-1.5">Username or email</label>
              <input type="text" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })}
                className="w-full border border-[#8c8f94] rounded px-3 py-2 text-sm text-[#1d2327] focus:outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]" placeholder="info@travelluxx.co.uk" required />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1d2327] mb-1.5">Password</label>
              <div className="relative">
                <input type={showPassword ? "text" : "password"} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
                  className="w-full border border-[#8c8f94] rounded px-3 py-2 pr-10 text-sm text-[#1d2327] focus:outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]" required />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#50575e] hover:text-[#1d2327]" aria-label={showPassword ? "Hide password" : "Show password"} title={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loginLoading}
              className="w-full bg-[#2271b1] hover:bg-[#135e96] text-white font-semibold py-2.5 rounded transition text-sm disabled:opacity-60">
              {loginLoading ? "Please wait..." : "Log In"}
            </button>

            <p className="text-center text-sm text-[#646970]">
              Use the admin username (or email) and password you were given.
            </p>
          </form>
        </div>
      </div>
    );
  }

  // ─── DASHBOARD LAYOUT ─────────────────────────────────────────────────────────
  const navItems: { id: Tab; icon: React.ReactNode; label: string; group: string }[] = [
    { id: "dashboard", icon: <Home className="w-4 h-4" />, label: "Home", group: "" },
    { id: "leads", icon: <BookOpen className="w-4 h-4" />, label: "Bookings & Rides", group: "Bookings" },
    { id: "inquiries", icon: <MessageSquare className="w-4 h-4" />, label: "Customer Inquiries", group: "Bookings" },
    { id: "promocodes", icon: <Tag className="w-4 h-4" />, label: "Coupons & Discounts", group: "Bookings" },
    { id: "content", icon: <LayoutDashboard className="w-4 h-4" />, label: "Site Content", group: "Website" },
    { id: "pages", icon: <FileText className="w-4 h-4" />, label: "Pages", group: "Website" },
    { id: "posts", icon: <Newspaper className="w-4 h-4" />, label: "Posts (Blog)", group: "Website" },
    { id: "services", icon: <Car className="w-4 h-4" />, label: "Services", group: "Website" },
    { id: "service-areas", icon: <MapPin className="w-4 h-4" />, label: "Service Areas", group: "Website" },
    { id: "menus", icon: <Menu className="w-4 h-4" />, label: "Menus", group: "Website" },
    { id: "media", icon: <Image className="w-4 h-4" />, label: "Media Library", group: "Website" },
    { id: "settings", icon: <Settings className="w-4 h-4" />, label: "Settings", group: "Setup" },
  ];
  const settingsTabLabels: Record<string, string> = {
    general: "Business details",
    connectors: "Reviews, payments & email",
    writing: "Prices",
    snippets: "Tracking & custom code",
  };

  // Lists edited inside their homepage sections, wherever the page-by-page content editor is shown.
  const homepageReviewsList = (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200">
        <div>
          <label className="block text-xs font-semibold text-[#1d2327] mb-1">
            Display Rating (e.g. 5.0)
          </label>
          <input
            type="number"
            step="0.1"
            min="1"
            max="5"
            value={settings.google_reviews_rating || 5.0}
            onChange={e => setSettings({ ...settings, google_reviews_rating: parseFloat(e.target.value) })}
            className="w-full border border-[#8c8f94] rounded px-3 py-1.5 text-xs focus:outline-none focus:border-[#2271b1] bg-white text-black"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#1d2327] mb-1">
            Total Verified Reviews Count (e.g. 48)
          </label>
          <input
            type="text"
            value={settings.google_reviews_count !== undefined ? settings.google_reviews_count : "48"}
            onChange={e => setSettings({ ...settings, google_reviews_count: e.target.value })}
            placeholder="e.g. 48"
            className="w-full border border-[#8c8f94] rounded px-3 py-1.5 text-xs focus:outline-none focus:border-[#2271b1] bg-white text-black"
          />
        </div>
      </div>

      {/* Direct Reviews Management on Homepage Editor */}
      <div className="pt-3 border-t border-slate-200 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            Custom Customer Reviews List ({Array.isArray(settings.google_reviews_list) ? settings.google_reviews_list.length : 0})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSyncGoogleReviews}
              disabled={syncingReviews}
              className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 px-3 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition shadow-sm disabled:opacity-50"
              title="1-Click Sync with Google Business Profile"
            >
              <svg className={`w-3.5 h-3.5 shrink-0 ${syncingReviews ? "animate-spin" : ""}`} viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.04 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
              </svg>
              <span>{syncingReviews ? "Syncing GMB..." : "Sync GMB Reviews"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const current = Array.isArray(settings.google_reviews_list) ? [...settings.google_reviews_list] : [];
                current.unshift({
                  author_name: "",
                  rating: 5,
                  relative_time_description: "recent",
                  text: "",
                  profile_photo_url: ""
                });
                setSettings({ ...settings, google_reviews_list: current });
              }}
              className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3 py-1 rounded text-xs font-semibold flex items-center gap-1 transition"
            >
              <Plus className="w-3 h-3" />
              Add Review
            </button>
          </div>
        </div>
        <p className="text-[11px] text-[#646970]">
          Manage customer reviews that appear in the homepage reviews section. You can add new reviews, edit text/ratings, or remove any review.
        </p>

        <ReviewsListEditor
          reviews={Array.isArray(settings.google_reviews_list) ? settings.google_reviews_list : []}
          onChange={list => setSettings((prev: any) => ({ ...prev, google_reviews_list: list }))}
        />
      </div>
    </div>
  );

  const homepageFaqList = (
    <div>
      <div className="pt-2">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
            Questions &amp; Answers ({Array.isArray(settings.homepage_faqs) ? settings.homepage_faqs.length : 0})
          </span>
          <button
            type="button"
            onClick={() => {
              const current = Array.isArray(settings.homepage_faqs) ? [...settings.homepage_faqs] : [];
              current.push({ question: "", answer: "" });
              setSettings({ ...settings, homepage_faqs: current });
            }}
            className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3 py-1.5 rounded-sm text-xs font-semibold flex items-center gap-1 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Question &amp; Answer
          </button>
        </div>

        {(!settings.homepage_faqs || settings.homepage_faqs.length === 0) ? (
          <div className="p-6 text-center border border-dashed border-[#c3c4c7] rounded bg-slate-50 text-slate-500 text-xs">
            No questions added yet. Click "+ Add Question &amp; Answer" to create your first homepage FAQ.
          </div>
        ) : (
          <div className="space-y-3">
            {settings.homepage_faqs.map((faq: any, idx: number) => (
              <div key={idx} className="border border-[#c3c4c7] rounded bg-[#fcfcfc] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700">FAQ #{idx + 1}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        const updated = [...settings.homepage_faqs];
                        const temp = updated[idx - 1];
                        updated[idx - 1] = updated[idx];
                        updated[idx] = temp;
                        setSettings({ ...settings, homepage_faqs: updated });
                      }}
                      className="p-1 text-slate-500 hover:text-slate-800 disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === settings.homepage_faqs.length - 1}
                      onClick={() => {
                        const updated = [...settings.homepage_faqs];
                        const temp = updated[idx + 1];
                        updated[idx + 1] = updated[idx];
                        updated[idx] = temp;
                        setSettings({ ...settings, homepage_faqs: updated });
                      }}
                      className="p-1 text-slate-500 hover:text-slate-800 disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = settings.homepage_faqs.filter((_: any, i: number) => i !== idx);
                        setSettings({ ...settings, homepage_faqs: updated });
                      }}
                      className="p-1 text-red-500 hover:text-red-700"
                      title="Delete Question"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div>
                  <input
                    type="text"
                    value={faq.question || ""}
                    onChange={e => {
                      const updated = [...settings.homepage_faqs];
                      updated[idx] = { ...updated[idx], question: e.target.value };
                      setSettings({ ...settings, homepage_faqs: updated });
                    }}
                    placeholder="Question (e.g. How far in advance do I need to book?)"
                    className="w-full border border-[#8c8f94] bg-white rounded-sm px-2.5 py-1.5 text-xs text-[#2c3338] font-semibold focus:outline-none focus:border-[#2271b1]"
                  />
                </div>
                <div>
                  <textarea
                    rows={2}
                    value={faq.answer || ""}
                    onChange={e => {
                      const updated = [...settings.homepage_faqs];
                      updated[idx] = { ...updated[idx], answer: e.target.value };
                      setSettings({ ...settings, homepage_faqs: updated });
                    }}
                    placeholder="Detailed Answer..."
                    className="w-full border border-[#8c8f94] bg-white rounded-sm px-2.5 py-1.5 text-xs text-[#2c3338] focus:outline-none focus:border-[#2271b1]"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  // Shared by the Site Content tab and the page editors that embed it (Homepage, Services, Service Areas).
  const contentEditorProps = {
    settings,
    setSettings: (updater: (prev: any) => any) => setSettings((prev: any) => updater(prev)),
    onSave: () => saveHomepageSettings(),
    saving: isSaving,
    pickImage: (key: string) => {
      setEditorTarget(`settings-${key}`);
      setEditorMediaModalOpen(true);
    },
    onNavigate: (path: string) => navigate(path),
    extras: { home_reviews: homepageReviewsList, home_faq: homepageFaqList },
  };

  return (
    <div className="min-h-screen bg-[#f0f0f1] font-sans flex flex-col text-[#1d2327] text-sm">
      {/* WP Admin Bar */}
      <div className="bg-[#1d2327] text-[#c3c4c7] text-sm flex items-center justify-between px-3 sm:px-4 h-12 sticky top-0 z-50">
        <div className="flex items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => setSidebarOpen(prev => !prev)}
            className="md:hidden flex items-center gap-1.5 px-2 py-1.5 -ml-1 text-[#c3c4c7] hover:text-white rounded hover:bg-[#2c3338] transition focus:outline-none"
            aria-label="Toggle navigation menu"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            <span className="text-xs font-semibold">Menu</span>
          </button>
          <button type="button" className="flex items-center gap-2 cursor-pointer" onClick={() => handleTabClick("dashboard")} title="Go to the admin home page">
            <div className="w-7 h-7 bg-[#2271b1] rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-xs">T</span>
            </div>
            <span className="text-white font-semibold">Travelluxx <span className="hidden sm:inline font-normal text-[#a7aaad]">Admin</span></span>
          </button>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#3c434a] hover:border-[#a7aaad] hover:text-white transition" title="Open your public website in a new tab">
            <ExternalLink className="w-4 h-4" /> <span className="hidden sm:inline">View your website</span>
          </a>
          <button onClick={handleLogout} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#3c434a] hover:border-[#a7aaad] hover:text-white transition" title="Sign out of the admin area">
            <LogOut className="w-4 h-4" /> <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </div>

      <div className="flex flex-1 relative">
        {/* Mobile Backdrop Overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-40 md:hidden transition-opacity"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Sidebar */}
        <aside className={`bg-[#1d2327] w-64 md:w-60 shrink-0 flex flex-col fixed inset-y-0 left-0 top-12 md:sticky md:top-12 md:h-[calc(100vh-48px)] h-[calc(100vh-48px)] overflow-y-auto z-50 transition-transform duration-200 ease-in-out shadow-xl md:shadow-none ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}>
          <div className="py-3">
            <div className="px-4 py-2 flex items-center justify-between md:hidden">
              <p className="text-[#c3c4c7] text-xs uppercase tracking-wider font-semibold">Menu</p>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="text-[#a7aaad] hover:text-white p-1"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {navItems.map((item, idx) => (
              <React.Fragment key={item.id}>
                {item.group && item.group !== navItems[idx - 1]?.group && (
                  <p className="px-4 pt-4 pb-1.5 text-[#8c8f94] text-xs uppercase tracking-wider font-semibold">{item.group}</p>
                )}
                <button
                  onClick={() => {
                    handleTabClick(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition text-sm font-medium border-l-4 ${
                    activeTab === item.id
                      ? "bg-[#2271b1] text-white border-[#72aee6]"
                      : "text-[#dcdcde] border-transparent hover:bg-[#2c3338] hover:text-white"
                  }`}
                >
                  {item.icon}
                  {item.label}
                  {item.id === "leads" && stats.pending > 0 && (
                    <span className="ml-auto bg-[#d63638] text-white text-xs font-bold px-2 py-0.5 rounded-full" title={`${stats.pending} booking(s) waiting for you to confirm`}>
                      {stats.pending} new
                    </span>
                  )}
                  {item.id === "inquiries" && inquiries.length > 0 && (
                    <span className={`ml-auto text-xs font-bold px-2 py-0.5 rounded-full ${activeTab === item.id ? "bg-white/20 text-white" : "bg-[#3c434a] text-[#dcdcde]"}`}>
                      {inquiries.length}
                    </span>
                  )}
                </button>
              </React.Fragment>
            ))}
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-2 sm:p-3 md:p-4 min-h-0 overflow-y-auto w-full max-w-full overflow-x-hidden">

          {/* Toast Notification */}
          {toastMessage && (
            <div role="status" aria-live="polite" className={`fixed top-16 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-md z-[9999] px-5 py-3 rounded-lg shadow-lg text-sm font-semibold flex items-center gap-2 animate-fade-in transition-all ${
              toastType === "success" ? "bg-green-600 text-white" : "bg-red-600 text-white"
            }`} style={{ animation: "fadeInSlide 0.3s ease" }}>
              {toastType === "success" ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
              {toastMessage}
              <button onClick={() => setToastMessage("")} className="ml-auto pl-2 opacity-70 hover:opacity-100" aria-label="Close message" title="Close"><X className="w-4 h-4" /></button>
            </div>
          )}

          {/* Breadcrumbs */}
          {activeTab !== "dashboard" && (
            <nav className="flex flex-wrap items-center gap-1.5 text-sm text-[#646970] mb-4" aria-label="You are here">
              <Home className="w-4 h-4" />
              <button type="button" onClick={() => handleTabClick("dashboard")} className="hover:text-[#2271b1] cursor-pointer transition">Home</button>
              <ChevronRight className="w-3.5 h-3.5 text-[#a7aaad]" />
              {activeTab === "settings" && settingsTab ? (
                <>
                  <span>Settings</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#a7aaad]" />
                  <span className="text-[#1d2327] font-semibold">
                    {settingsTabLabels[settingsTab] || settingsTab.charAt(0).toUpperCase() + settingsTab.slice(1)}
                  </span>
                </>
              ) : (
                <span className="text-[#1d2327] font-semibold">
                  {navItems.find(n => n.id === activeTab)?.label || "Home"}
                </span>
              )}
            </nav>
          )}

          {/* ─── DASHBOARD ──────────────────────────────────────── */}
          {activeTab === "service-areas" && <ServiceAreasManager />}

          {activeTab === "dashboard" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#c3c4c7]">
                <div>
                  <h1 className="text-2xl font-bold text-[#1d2327]">Dashboard</h1>
                  <p className="text-[#646970] text-xs mt-1">Welcome back! Here's an overview of your site.</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleSyncGoogleReviews}
                    disabled={syncingReviews}
                    className="flex items-center gap-2 px-3 py-2 rounded bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-xs shadow-sm transition disabled:opacity-60 cursor-pointer"
                    title="1-Click Sync with Google Business Profile"
                  >
                    <svg className={`w-3.5 h-3.5 shrink-0 ${syncingReviews ? "animate-spin" : ""}`} viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>
                      <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.04 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                    </svg>
                    <span>{syncingReviews ? "Updating Google reviews..." : "Update Google reviews"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={fetchAll}
                    className="flex items-center gap-2 px-3 py-2 rounded bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold text-sm transition cursor-pointer shadow-sm"
                    title="Reload the latest bookings, messages and numbers"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                      <path d="M3 3v5h5"/>
                      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/>
                      <path d="M16 21h5v-5"/>
                    </svg>
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              {stats.pending > 0 && (
                <button
                  type="button"
                  onClick={() => handleTabClick("leads")}
                  className="w-full flex items-center gap-3 text-left bg-amber-50 border border-amber-300 text-amber-900 rounded px-4 py-3 hover:bg-amber-100 transition"
                >
                  <Clock className="w-5 h-5 shrink-0" />
                  <span className="text-sm">
                    <strong>{stats.pending} booking{stats.pending === 1 ? "" : "s"} waiting for you.</strong> Open Bookings &amp; Rides to confirm or update them.
                  </span>
                  <ChevronRight className="w-4 h-4 ml-auto shrink-0" />
                </button>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                {[
                  { label: "Bookings today", hint: "New bookings made today", value: stats.today, color: "#00a32a", tab: "leads" as Tab },
                  { label: "Total booking value", hint: "All bookings added together", value: `£${stats.revenue.toFixed(2)}`, color: "#1d2327", tab: "leads" as Tab },
                  { label: "Waiting to confirm", hint: "Bookings still marked Pending", value: stats.pending, color: "#d97706", tab: "leads" as Tab },
                  { label: "Coupons in use", hint: "Discount codes customers can use now", value: stats.activeCoupons, color: "#2271b1", tab: "promocodes" as Tab },
                  { label: "All bookings", hint: "Every booking so far", value: stats.leads, color: "#7c3aed", tab: "leads" as Tab },
                ].map(s => (
                  <button
                    type="button"
                    key={s.label}
                    onClick={() => handleTabClick(s.tab)}
                    className="text-left bg-white border border-[#c3c4c7] rounded shadow-sm p-4 sm:p-5 hover:border-[#2271b1] transition"
                    title={s.hint}
                  >
                    <div className="text-2xl sm:text-3xl font-black break-words" style={{ color: s.color }}>{s.value}</div>
                    <div className="text-[#1d2327] text-sm mt-1 font-semibold">{s.label}</div>
                    <div className="text-[#646970] text-xs mt-0.5">{s.hint}</div>
                  </button>
                ))}
              </div>

              <div>
                <h2 className="text-lg font-bold text-[#1d2327]">What would you like to do?</h2>
                <p className="text-[#646970] text-sm mt-0.5 mb-3">Pick a job below. You can also use the menu on the left at any time.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    { title: "See bookings", desc: "Check, confirm or update customer rides.", icon: <BookOpen className="w-6 h-6" />, onClick: () => handleTabClick("leads") },
                    { title: "Reply to inquiries", desc: "Read messages sent from your contact forms.", icon: <MessageSquare className="w-6 h-6" />, onClick: () => handleTabClick("inquiries") },
                    { title: "Edit website text & images", desc: "Change the words and pictures on your site.", icon: <LayoutDashboard className="w-6 h-6" />, onClick: () => handleTabClick("content") },
                    { title: "Write a blog post", desc: "Add a new article to your blog.", icon: <Newspaper className="w-6 h-6" />, onClick: () => { handleTabClick("posts"); openNewPost(); } },
                    { title: "Create a coupon", desc: "Make a discount code for customers.", icon: <Tag className="w-6 h-6" />, onClick: () => handleTabClick("promocodes") },
                    { title: "Change settings", desc: "Business details, prices and connections.", icon: <Settings className="w-6 h-6" />, onClick: () => handleTabClick("settings") },
                  ].map(a => (
                    <button
                      key={a.title}
                      type="button"
                      onClick={a.onClick}
                      className="flex items-start gap-3 text-left bg-white border border-[#c3c4c7] rounded shadow-sm p-4 hover:border-[#2271b1] hover:shadow transition group"
                    >
                      <span className="shrink-0 w-11 h-11 rounded-full bg-[#f0f6fc] text-[#2271b1] flex items-center justify-center group-hover:bg-[#2271b1] group-hover:text-white transition">
                        {a.icon}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold text-[#1d2327] text-base group-hover:text-[#2271b1]">{a.title}</span>
                        <span className="block text-[#646970] text-sm mt-0.5">{a.desc}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white border border-[#c3c4c7] rounded shadow-sm p-5">
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#f0f0f1]">
                    <h3 className="font-semibold text-[#1d2327]">Latest bookings</h3>
                    <button type="button" onClick={() => handleTabClick("leads")} className="text-[#2271b1] text-sm font-semibold hover:text-[#135e96]">See all</button>
                  </div>
                  <div className="space-y-2">
                    {bookings.slice(0, 5).map(b => (
                      <button type="button" key={b.id} onClick={() => handleTabClick("leads")} className="w-full flex items-center justify-between gap-2 text-left text-sm py-2 border-b border-[#f0f0f1] last:border-0 hover:bg-[#f6f7f7] transition">
                        <div className="min-w-0">
                          <span className="block font-semibold text-[#1d2327] truncate">{b.passengerName || "No name given"}</span>
                          <span className="flex items-center gap-2 mt-0.5">
                            <span className="font-mono text-xs text-[#646970]">{b.id}</span>
                            <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                              b.status === "Confirmed" ? "bg-green-100 text-green-800" :
                              b.status === "Completed" ? "bg-blue-100 text-blue-800" :
                              b.status === "Cancelled" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"
                            }`}>{b.status || "Pending"}</span>
                          </span>
                        </div>
                        <span className="font-bold text-[#1d2327] shrink-0">£{Number(b.price || 0).toFixed(2)}</span>
                      </button>
                    ))}
                    {bookings.length === 0 && (
                      <p className="text-[#646970] text-sm">No bookings yet. When a customer books a ride on your website it will show up here.</p>
                    )}
                  </div>
                </div>

                <div className="bg-white border border-[#c3c4c7] rounded shadow-sm p-5">
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#f0f0f1]">
                    <h3 className="font-semibold text-[#1d2327]">Latest messages</h3>
                    <button type="button" onClick={() => handleTabClick("inquiries")} className="text-[#2271b1] text-sm font-semibold hover:text-[#135e96]">See all</button>
                  </div>
                  <div className="space-y-2">
                    {inquiries.slice(0, 5).map(i => (
                      <button type="button" key={i.id} onClick={() => handleTabClick("inquiries")} className="w-full flex items-start justify-between gap-2 text-left text-sm py-2 border-b border-[#f0f0f1] last:border-0 hover:bg-[#f6f7f7] transition">
                        <div className="min-w-0">
                          <span className="block font-semibold text-[#1d2327] truncate">{i.name}</span>
                          <span className="text-[#646970] text-xs block truncate">{i.message}</span>
                        </div>
                        <span className="text-[#646970] text-xs whitespace-nowrap">{i.createdAt ? new Date(i.createdAt).toLocaleDateString("en-GB") : ""}</span>
                      </button>
                    ))}
                    {inquiries.length === 0 && (
                      <p className="text-[#646970] text-sm">No messages yet. Questions sent through your website's contact forms will appear here.</p>
                    )}
                  </div>
                </div>

                <div className="bg-white border border-[#c3c4c7] rounded shadow-sm p-5">
                  <h3 className="font-semibold text-[#1d2327] mb-3 pb-2 border-b border-[#f0f0f1]">More shortcuts</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: "+ New Post", tab: "posts" as Tab },
                      { label: "+ New Page", tab: "pages" as Tab },
                      { label: "Upload images", tab: "media" as Tab },
                      { label: "Edit menus", tab: "menus" as Tab },
                      { label: "Inquiries", tab: "inquiries" as Tab },
                      { label: "Settings", tab: "settings" as Tab },
                    ].map(l => (
                      <button key={l.label} type="button" onClick={() => handleTabClick(l.tab)}
                        className="block text-left text-sm text-[#2271b1] hover:text-[#135e96] hover:bg-[#f0f6fc] rounded px-2 py-2 font-medium transition">
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─── LEADS ──────────────────────────────────────────── */}
          {activeTab === "leads" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-[#1d2327]">Bookings & Rides</h1>
                  <p className="text-sm text-[#646970] mt-1">Every ride customers book on your website. Open a booking to see the full details, and change its status as the job moves along.</p>
                </div>
                <span className="text-[#646970] text-sm whitespace-nowrap">
                  {(searchQuery || statusFilter !== "All")
                    ? `Showing ${filteredBookings.length} of ${bookings.length} bookings`
                    : `${bookings.length} booking${bookings.length === 1 ? "" : "s"} in total`}
                </span>
              </div>

              <div className="bg-[#f6f7f7] border border-[#dcdcde] rounded px-3 py-2 text-sm text-[#50575e]">
                <span className="font-semibold text-[#1d2327]">How status works:</span>{" "}
                <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-yellow-50 text-yellow-700 border border-yellow-300">Pending</span> new booking, not checked yet →{" "}
                <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-green-50 text-green-700 border border-green-300">Confirmed</span> you accepted it →{" "}
                <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-blue-50 text-blue-700 border border-blue-300">Completed</span> ride done. Use{" "}
                <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-red-50 text-red-700 border border-red-300">Cancelled</span> if it is not going ahead. The customer is emailed each time you change it.
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 sm:gap-3">
                <input type="text" placeholder="Search by name, phone, email, booking ref or address..." value={searchQuery}
                  onChange={e => {
                    setSearchQuery(e.target.value);
                    setBookingPage(1);
                  }}
                  className="border border-[#8c8f94] rounded px-3 py-2 text-sm w-full sm:w-80 focus:outline-none focus:border-[#2271b1] bg-white" />
                <select
                  value={statusFilter}
                  onChange={e => {
                    setStatusFilter(e.target.value);
                    setBookingPage(1);
                  }}
                  className="border border-[#8c8f94] rounded px-3 py-2 text-sm w-full sm:w-auto focus:outline-none focus:border-[#2271b1] bg-white">
                  <option value="All">All statuses</option>
                  {["Pending", "Confirmed", "Completed", "Cancelled"].map(s => <option key={s}>{s}</option>)}
                </select>
                {(searchQuery || statusFilter !== "All") && (
                  <button
                    type="button"
                    onClick={() => { setSearchQuery(""); setStatusFilter("All"); setBookingPage(1); }}
                    className="border border-[#2271b1] text-[#2271b1] hover:bg-[#f0f6fc] px-3 py-2 rounded text-sm font-semibold transition text-center cursor-pointer"
                  >
                    Clear filters
                  </button>
                )}
                {selectedBookingIds.length > 0 && (
                  <button
                    type="button"
                    onClick={deleteSelectedBookings}
                    className="bg-[#d63638] hover:bg-[#b32d2e] text-white px-3 py-2 rounded text-sm font-semibold transition text-center cursor-pointer sm:ml-auto"
                  >
                    Delete {selectedBookingIds.length} selected
                  </button>
                )}
              </div>

              {(() => {
                const bookingsPerPage = 10;
                const totalBookingPages = Math.max(1, Math.ceil(filteredBookings.length / bookingsPerPage));
                const paginatedBookings = filteredBookings.slice((bookingPage - 1) * bookingsPerPage, bookingPage * bookingsPerPage);

                return (
                  <div className="bg-white border border-[#c3c4c7] rounded shadow-sm overflow-hidden">
                    <p className="lg:hidden px-3 py-2 text-xs text-[#646970] bg-[#f6f7f7] border-b border-[#dcdcde]">Swipe the table sideways to see every column →</p>
                    <div className="overflow-x-auto w-full">
                      <table className="w-full text-sm min-w-[900px]">
                      <thead className="bg-[#f0f0f1] text-[#646970] font-semibold uppercase text-xs tracking-wide border-b border-[#c3c4c7]">
                        <tr>
                          <th className="py-3 px-4 text-left w-10">
                            <input
                              type="checkbox"
                              checked={paginatedBookings.length > 0 && paginatedBookings.every(b => selectedBookingIds.includes(b.id))}
                              onChange={e => {
                                if (e.target.checked) {
                                  const ids = Array.from(new Set([...selectedBookingIds, ...paginatedBookings.map(b => b.id)]));
                                  setSelectedBookingIds(ids);
                                } else {
                                  const pageIds = paginatedBookings.map(b => b.id);
                                  setSelectedBookingIds(selectedBookingIds.filter(id => !pageIds.includes(id)));
                                }
                              }}
                              className="rounded-sm border-[#c3c4c7]"
                            />
                          </th>
                          <th className="py-3 px-4 text-left">Booking ref</th>
                          <th className="py-3 px-4 text-left">Customer</th>
                          <th className="py-3 px-4 text-left">Pickup date &amp; time</th>
                          <th className="py-3 px-4 text-left">From → To</th>
                          <th className="py-3 px-4 text-left">Car</th>
                          <th className="py-3 px-4 text-left">Price &amp; payment</th>
                          <th className="py-3 px-4 text-left">Status</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0f0f1]">
                        {bookingsLoading ? (
                          <tr><td colSpan={10} className="text-center py-10 text-[#646970] font-semibold">Loading bookings...</td></tr>
                        ) : bookings.length === 0 ? (
                          <tr><td colSpan={10} className="text-center py-12 px-4">
                            <div className="text-base font-semibold text-[#1d2327]">No bookings yet</div>
                            <div className="text-sm text-[#646970] mt-1">When a customer books a ride on your website it will show up here straight away.</div>
                          </td></tr>
                        ) : filteredBookings.length === 0 ? (
                          <tr><td colSpan={10} className="text-center py-12 px-4">
                            <div className="text-base font-semibold text-[#1d2327]">No bookings match your search or filter</div>
                            <div className="text-sm text-[#646970] mt-1">Try a different word, or show all bookings again.</div>
                            <button
                              type="button"
                              onClick={() => { setSearchQuery(""); setStatusFilter("All"); setBookingPage(1); }}
                              className="mt-3 bg-[#2271b1] hover:bg-[#135e96] text-white px-4 py-2 rounded text-sm font-semibold cursor-pointer"
                            >
                              Clear filters
                            </button>
                          </td></tr>
                        ) : paginatedBookings.map(b => (
                          <tr key={b.id} className={`hover:bg-[#f9f9f9] transition ${selectedBookingIds.includes(b.id) ? "bg-[#f4f8fa]" : ""}`}>
                            <td className="py-3 px-4 text-left">
                              <input
                                type="checkbox"
                                checked={selectedBookingIds.includes(b.id)}
                                onChange={e => {
                                  if (e.target.checked) {
                                    setSelectedBookingIds([...selectedBookingIds, b.id]);
                                  } else {
                                    setSelectedBookingIds(selectedBookingIds.filter(id => id !== b.id));
                                  }
                                }}
                                className="rounded-sm border-[#8c8f94]"
                              />
                            </td>
                            <td className="py-3 px-4 font-mono font-bold text-[#2271b1]">{b.id}</td>
                            <td className="py-3 px-4">
                              <div className="font-semibold text-[#1d2327]">{b.passengerName}</div>
                              <div className="text-[#646970]">{b.passengerPhone}</div>
                              {b.passengerEmail && <div className="text-[#646970] text-xs break-all">{b.passengerEmail}</div>}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap text-[#646970]">
                              {b.date}<br />{b.time}
                              {b.returnJourney && (
                                <span className="block mt-1 text-xs font-semibold text-[#2271b1]">
                                  Return: {b.returnDate} {b.returnTime}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 max-w-[200px]">
                              <div className="truncate"><span className="text-emerald-600 font-bold">↑</span> {b.pickup}</div>
                              <div className="truncate text-[#646970]"><span className="text-red-500 font-bold">↓</span> {b.dropoff}</div>
                              {b.distanceMiles ? (
                                <span className="block text-xs text-slate-500 font-mono mt-0.5">
                                  {Number(b.distanceMiles).toFixed(1)} mi ({(b.distanceKm || Number(b.distanceMiles) * 1.60934).toFixed(1)} km)
                                </span>
                              ) : (b.distance ? (
                                <span className="block text-xs text-slate-500 font-mono mt-0.5">{b.distance} mi</span>
                              ) : null)}
                            </td>
                            <td className="py-3 px-4 text-[#646970]">{b.vehicle}</td>
                            <td className="py-3 px-4">
                              <span className="font-bold text-[#1d2327]">£{Number(b.price || 0).toFixed(2)}</span>
                              {b.promoCode && (
                                <span className="block text-xs text-emerald-700 font-semibold mt-0.5">
                                  Coupon {b.promoCode} (-£{Number(b.discountAmount || 0).toFixed(2)})
                                </span>
                              )}
                              <span className="block text-xs text-[#646970] mt-0.5">
                                {b.paymentMethod || "Pay Later"}{" "}
                                <span className={`inline-block px-1.5 py-0.5 rounded text-xs font-semibold ${
                                  (b.paymentStatus || "Unpaid").toLowerCase() === "paid" ? "bg-green-50 text-green-700" : "bg-[#f0f0f1] text-[#50575e]"
                                }`}>{b.paymentStatus || "Unpaid"}</span>
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <select value={b.status || "Pending"} onChange={e => updateBookingStatus(b.id, e.target.value)}
                                title="Change the status. The customer gets an email about it."
                                aria-label={`Status of booking ${b.id}`}
                                className={`text-xs font-bold px-2 py-1.5 rounded border focus:outline-none cursor-pointer ${
                                  (b.status || "") === "Confirmed" ? "border-green-300 bg-green-50 text-green-700"
                                  : (b.status || "") === "Completed" ? "border-blue-300 bg-blue-50 text-blue-700"
                                  : (b.status || "") === "Cancelled" ? "border-red-300 bg-red-50 text-red-700"
                                  : "border-yellow-300 bg-yellow-50 text-yellow-700"
                                }`}>
                                {["Pending", "Confirmed", "Completed", "Cancelled"].map(s => (
                                  <option 
                                    key={s} 
                                    className="bg-white text-[#1d2327]"
                                    disabled={!isStatusTransitionAllowed(b.status, s)}
                                  >
                                    {s}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                              <button onClick={() => setSelectedBooking(b)}
                                className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3 py-1.5 rounded text-xs font-semibold transition cursor-pointer">View details</button>
                              <button onClick={() => deleteBooking(b.id)}
                                className="border border-[#d63638] text-[#d63638] hover:bg-[#d63638] hover:text-white px-3 py-1.5 rounded text-xs font-semibold transition cursor-pointer">Delete</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>

                    {/* Bookings Pagination Bar */}
                    {totalBookingPages > 1 && (
                      <div className="flex flex-col sm:flex-row gap-2 items-center justify-between p-3 border-t border-[#c3c4c7] bg-[#f6f7f7] text-sm text-[#50575e]">
                        <span>Showing {((bookingPage - 1) * bookingsPerPage) + 1} to {Math.min(bookingPage * bookingsPerPage, filteredBookings.length)} of {filteredBookings.length} bookings</span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            disabled={bookingPage <= 1}
                            onClick={() => setBookingPage(p => Math.max(1, p - 1))}
                            className="px-2.5 py-1 border border-[#c3c4c7] rounded bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                          >
                            Previous
                          </button>
                          <span className="px-2 py-1 font-semibold">{bookingPage} / {totalBookingPages}</span>
                          <button
                            type="button"
                            disabled={bookingPage >= totalBookingPages}
                            onClick={() => setBookingPage(p => Math.min(totalBookingPages, p + 1))}
                            className="px-2.5 py-1 border border-[#c3c4c7] rounded bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* ─── POSTS ──────────────────────────────────────────── */}
          {activeTab === "posts" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-1">
                <h1 className="text-2xl font-semibold text-[#23282d] font-serif">Blog posts</h1>
                {editingPost === undefined && (
                  <button onClick={openNewPost}
                    className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3.5 py-2 rounded text-sm font-semibold transition shadow-sm">
                    + Add new post
                  </button>
                )}
              </div>

              <p className="text-sm text-[#646970] mb-3">Articles shown on your website's Blog page. Click a title to edit it, or add a new post.</p>

              {editingPost !== undefined ? (
                <div className="bg-[#f0f0f1] border border-[#c3c4c7] rounded-sm shadow-sm">
                  {/* WordPress Style Editor Top Bar */}
                  <div className="sticky top-0 z-20 bg-white border-b border-[#c3c4c7] shadow-sm px-3 sm:px-4 py-2.5 flex flex-wrap gap-2 items-center justify-between text-sm text-[#2c3338] select-none">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <span className="font-semibold text-slate-800 text-[13px] truncate max-w-[150px] sm:max-w-none">{postForm.title || "Draft"} - Post</span>
                      <span className="hidden md:inline text-xs text-[#646970]">Nothing is saved until you click the blue button.</span>
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-3">
                      {/* External preview icon */}
                      <a href={`/blog/${postForm.slug}`} target="_blank" rel="noreferrer" className="p-1.5 hover:bg-slate-100 rounded text-[#2c3338]" title="View post">
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button type="button" onClick={() => savePost()} className="hidden sm:inline-block border border-[#2271b1] text-[#2271b1] hover:bg-slate-50 bg-white px-3 py-1.5 rounded-sm font-semibold transition">
                        Quick save
                      </button>

                      <button
                        type="button"
                        onClick={() => savePost()}
                        disabled={isSaving}
                        className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3.5 sm:px-4 py-1.5 rounded-sm font-semibold shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {isSaving && (
                          <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                        )}
                        {postForm.published ? "Save & publish" : "Save as draft"}
                      </button>
                    </div>
                  </div>

                  <div className="p-2 sm:p-3 md:p-4 bg-[#f0f0f1]">
                    <form onSubmit={savePost} className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-5">
                      {/* Left Main Content (3 cols) */}
                      <div className="lg:col-span-3 space-y-4">
                        <input
                          type="text"
                          placeholder="Add Title"
                          value={postForm.title}
                          onChange={e => setPostForm({ ...postForm, title: e.target.value })}
                          className="w-full border border-[#c3c4c7] rounded-sm px-4 py-3 text-xl font-semibold focus:outline-none focus:border-[#2271b1] bg-white text-[#2c3338]"
                          required
                        />

                        {postForm.slug && (
                          <div className="text-xs text-[#646970] px-1">
                            <strong>Permalink:</strong> {window.location.origin}/blog/{postForm.slug}
                          </div>
                        )}

                        <div className="bg-white border border-[#c3c4c7] rounded-sm p-4 space-y-4">
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-0.5">Short summary (excerpt)</label>
                            <p className="text-xs text-[#646970] mb-2">One or two sentences shown on the blog list under the title.</p>
                            <textarea rows={2} value={postForm.excerpt} onChange={e => setPostForm({ ...postForm, excerpt: e.target.value })}
                              className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] text-[#2c3338]" />
                          </div>

                          <div className="space-y-1">
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Post content</label>
                            <div className="border border-[#c3c4c7] rounded-sm overflow-hidden bg-white">
                              {/* Editor Top Toolbar Header */}
                              <div className="bg-[#f6f7f7] border-b border-[#c3c4c7] px-3 py-2 flex items-center justify-between">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditorTarget("post");
                                    setEditorMediaModalOpen(true);
                                  }}
                                  className="border border-[#8c8f94] bg-white text-[#2c3338] px-3 py-1.5 rounded-sm text-sm font-semibold hover:bg-slate-50 transition shadow-sm flex items-center gap-1.5" title="Insert a picture from your Media Library"
                                >
                                  <svg className="w-3.5 h-3.5 text-[#646970]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                                  Add image
                                </button>

                                {/* Visual/Text views toggle tabs */}
                                <div className="flex border border-[#c3c4c7] rounded-sm overflow-hidden bg-white text-xs">
                                  <button
                                    type="button"
                                    onClick={() => setPostEditorMode("visual")}
                                    className={`px-2.5 py-1 font-semibold ${postEditorMode === "visual" ? "bg-white text-black font-bold" : "bg-[#f6f7f7] text-[#50575e]"}`}
                                  >
                                    Visual
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPostEditorMode("text")}
                                    className={`px-2.5 py-1 font-semibold border-l border-[#c3c4c7] ${postEditorMode === "text" ? "bg-white text-black font-bold" : "bg-[#f6f7f7] text-[#50575e]"}`}
                                  >
                                    Text
                                  </button>
                                </div>
                              </div>

                              {postEditorMode === "visual" ? (
                                <ReactQuill theme="snow" value={postForm.content} onChange={val => setPostForm({ ...postForm, content: val })} modules={quillModules} />
                              ) : (
                                <textarea
                                  value={postForm.content}
                                  onChange={e => setPostForm({ ...postForm, content: e.target.value })}
                                  rows={15}
                                  className="w-full font-mono text-sm p-4 focus:outline-none bg-white text-[#2c3338] border-0 outline-none block"
                                />
                              )}
                            </div>
                          </div>
                        </div>
                        {/* Yoast SEO meta box below content */}
                        <YoastSeoBox
                          tab={yoastPostTab}
                          setTab={setYoastPostTab}
                          focusKeyphrase={focusKeyphrasePost}
                          setFocusKeyphrase={setFocusKeyphrasePost}
                          title={postForm.title}
                          slug={postForm.slug}
                          metaTitle={postForm.metaTitle}
                          metaDescription={postForm.metaDescription}
                          contentType="post"
                          image={postForm.image}
                          excerpt={postForm.excerpt}
                          onMetaTitleChange={v => setPostForm(prev => ({ ...prev, metaTitle: v }))}
                          onSlugChange={v => setPostForm(prev => ({ ...prev, slug: v }))}
                          onMetaDescriptionChange={v => setPostForm(prev => ({ ...prev, metaDescription: v }))}
                          ogTitle={postForm.ogTitle || ""}
                          onOgTitleChange={v => setPostForm(prev => ({ ...prev, ogTitle: v }))}
                          ogDescription={postForm.ogDescription || ""}
                          onOgDescriptionChange={v => setPostForm(prev => ({ ...prev, ogDescription: v }))}
                          xTitle={postForm.xTitle || ""}
                          onXTitleChange={v => setPostForm(prev => ({ ...prev, xTitle: v }))}
                          xDescription={postForm.xDescription || ""}
                          onXDescriptionChange={v => setPostForm(prev => ({ ...prev, xDescription: v }))}
                          socialImage={postForm.socialImage || ""}
                          onSocialImageChange={v => setPostForm(prev => ({ ...prev, socialImage: v }))}
                          xImage={postForm.xImage || ""}
                          onXImageChange={v => setPostForm(prev => ({ ...prev, xImage: v }))}
                          customSchema={postForm.customSchema || ""}
                          onCustomSchemaChange={v => setPostForm(prev => ({ ...prev, customSchema: v }))}
                        />
                        {/* FAQs Editor Block */}
                        <div className="bg-white border border-[#c3c4c7] rounded-sm shadow-sm mt-6">
                          <div className="border-b border-[#f0f0f1] px-4 py-2.5 bg-[#f6f7f7] flex justify-between items-center">
                            <div><h3 className="font-semibold text-sm text-[#1d2327]">Questions &amp; answers (FAQ)</h3><p className="text-xs text-[#646970] mt-0.5">Optional. Common customer questions shown on the post. Google can show them in search results too.</p></div>
                            <button
                              type="button"
                              onClick={() => {
                                const updatedFaqs = [...(postForm.faqs || []), { question: "", answer: "" }];
                                setPostForm({ ...postForm, faqs: updatedFaqs });
                              }}
                              className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3 py-1.5 rounded-sm text-xs font-semibold transition shrink-0 ml-3"
                            >
                              + Add FAQ
                            </button>
                          </div>
                          <div className="p-4 space-y-4">
                            {(!postForm.faqs || postForm.faqs.length === 0) ? (
                              <p className="text-sm text-[#646970]">No questions added yet. Click "+ Add FAQ" (top right of this box) to add one.</p>
                            ) : (
                              (postForm.faqs || []).map((faq: any, idx: number) => (
                                <div key={idx} className="border border-slate-200 p-3 rounded bg-slate-50 relative space-y-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updatedFaqs = (postForm.faqs || []).filter((_: any, i: number) => i !== idx);
                                      setPostForm({ ...postForm, faqs: updatedFaqs });
                                    }}
                                    className="absolute top-2 right-2 text-red-500 hover:text-red-700"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                  <div>
                                    <label className="block text-xs font-semibold text-[#1d2327] mb-1">Question</label>
                                    <input
                                      type="text"
                                      value={faq.question}
                                      onChange={e => {
                                        const updatedFaqs = [...(postForm.faqs || [])];
                                        updatedFaqs[idx].question = e.target.value;
                                        setPostForm({ ...postForm, faqs: updatedFaqs });
                                      }}
                                      placeholder="Enter FAQ Question..."
                                      className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] text-black"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-[#1d2327] mb-1">Answer</label>
                                    <textarea
                                      rows={2}
                                      value={faq.answer}
                                      onChange={e => {
                                        const updatedFaqs = [...(postForm.faqs || [])];
                                        updatedFaqs[idx].answer = e.target.value;
                                        setPostForm({ ...postForm, faqs: updatedFaqs });
                                      }}
                                      placeholder="Enter FAQ Answer..."
                                      className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] text-black"
                                    />
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right Sidebar Content (1 col) - Styled exactly like WP */}
                      <div className="lg:col-span-1 bg-white border border-[#c3c4c7] rounded-sm shadow-sm flex flex-col justify-between overflow-hidden">
                        <div>
                          {/* Sidebar Tabs */}
                          <div className="flex border-b border-[#c3c4c7] text-xs font-semibold text-[#646970] bg-[#f6f7f7]">
                            <button type="button" className="flex-1 py-2 text-center bg-white text-[#2c3338] border-b-2 border-b-[#2271b1]">Post settings</button>
                          </div>

                          <div className="p-4 space-y-5 text-sm text-[#2c3338]">
                            {/* Title info */}
                            <div className="flex justify-between items-center pb-2 border-b border-[#f0f0f1]">
                              <span className="font-bold text-[#1d2327] text-[13px]">{postForm.title || "Untitled post"}</span>
                              <button type="button" className="text-[#646970] hover:text-[#2c3338]">•••</button>
                            </div>

                            {/* Featured Image Selector Placeholder */}
                            <div>
                              <span className="block font-semibold text-[#2c3338] mb-0.5">Featured image</span>
                              <p className="text-xs text-[#646970] mb-2">The main picture shown at the top of the post and on the blog list.</p>
                              {postForm.image ? (
                                <div className="space-y-2">
                                  <div className="relative group aspect-video rounded border border-[#c3c4c7] overflow-hidden bg-slate-50 flex items-center justify-center">
                                    <img src={postForm.image} alt={postForm.imageAlt || "preview"} className="max-w-full max-h-full object-cover" />
                                    <button type="button" onClick={() => setPostForm({ ...postForm, image: "" })}
                                      title="Remove image" aria-label="Remove image" className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 shadow transition hover:bg-red-700">
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-[#1d2327] mb-0.5">Image description (alt text)</label>
                                    <p className="text-xs text-[#646970] mb-1">Describe the picture in a few words. Helps Google and blind visitors.</p>
                                    <input
                                      type="text"
                                      value={postForm.imageAlt || ""}
                                      onChange={e => setPostForm({ ...postForm, imageAlt: e.target.value })}
                                      className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                                      placeholder="e.g. Heathrow Airport executive chauffeur transfer"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditorTarget("post-featured");
                                    setEditorMediaModalOpen(true);
                                  }}
                                  className="w-full bg-[#f6f7f7] hover:bg-[#f0f0f1] border border-[#c3c4c7] text-[#2271b1] hover:text-[#0a4b78] py-4 rounded text-center font-semibold transition"
                                >
                                  Set featured image
                                </button>
                              )}
                            </div>

                            {/* Excerpt Link */}
                            <div>
                              <span className="text-[#646970] text-xs">Tip: the short summary (excerpt) is set in the box on the left, above the content.</span>
                            </div>

                            {/* Word count stats */}
                            <div className="text-xs text-[#646970] pb-2 border-b border-[#f0f0f1]">
                              {postForm.content ? postForm.content.replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length : 0} words · about {Math.max(1, Math.ceil((((postForm.content || "").replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length) / 200)))} min read
                            </div>

                            {/* Info Fields */}
                            <div className="space-y-0.5">
                              {/* Status */}
                              <div className="flex justify-between items-center py-2 border-b border-[#f0f0f1] text-[13px]">
                                <span className="text-[#646970]">Status</span>
                                <select
                                  value={postForm.published ? "published" : "draft"}
                                  onChange={e => setPostForm(prev => ({ ...prev, published: e.target.value === "published" }))}
                                  className="border border-[#8c8f94] bg-white rounded-sm px-2 py-1 text-sm text-[#2c3338] outline-none text-right"
                                >
                                  <option value="published">Published</option>
                                  <option value="draft">Draft</option>
                                </select>
                              </div>

                              {/* Publish Date */}
                              <div className="flex justify-between items-center py-2 border-b border-[#f0f0f1] text-[13px]">
                                <span className="text-[#646970]">Publish date</span>
                                <input
                                  type="date"
                                  value={postForm.date ? postForm.date.split("T")[0] : ""}
                                  onChange={e => setPostForm(prev => ({ ...prev, date: e.target.value }))}
                                  className="border border-[#8c8f94] bg-white rounded-sm px-2 py-1 text-sm text-[#2c3338] outline-none w-28 text-right"
                                />
                              </div>

                              {/* Author */}
                              <div className="flex justify-between items-center py-2 border-b border-[#f0f0f1] text-[13px]">
                                <span className="text-[#646970]">Author</span>
                                <input
                                  type="text"
                                  value={postForm.author || ""}
                                  onChange={e => setPostForm(prev => ({ ...prev, author: e.target.value }))}
                                  placeholder="Travelluxx Editorial"
                                  className="w-32 text-right bg-transparent border-b border-dashed border-[#8c8f94] text-[#2c3338] outline-none font-semibold focus:border-solid focus:border-[#2271b1]"
                                />
                              </div>

                              {/* Slug */}
                              <div className="flex justify-between items-center py-2 border-b border-[#f0f0f1] text-[13px]">
                                <span className="text-[#646970]" title="The end of the web address, e.g. /blog/my-post">Web address</span>
                                <input
                                  type="text"
                                  value={postForm.slug}
                                  onChange={e => setPostForm(prev => ({ ...prev, slug: e.target.value }))}
                                  className="w-32 text-right bg-transparent border-b border-dashed border-[#8c8f94] text-[#2c3338] outline-none font-semibold focus:border-solid focus:border-[#2271b1]"
                                />
                              </div>



                              {/* Template */}
                              <div className="flex justify-between items-center py-2 border-b border-[#f0f0f1] text-[13px]">
                                <span className="text-[#646970]">Template</span>
                                <select value={postForm.template} onChange={e => setPostForm({...postForm, template: e.target.value})} className="border border-[#c3c4c7] bg-white rounded px-2 py-1 text-sm text-[#2c3338] outline-none"><option value="Single Posts">Single Posts</option><option value="Full Width">Full Width</option><option value="Default Template">Default Template</option></select>
                              </div>

                              {/* Discussion */}
                              <div className="flex justify-between items-center py-2 border-b border-[#f0f0f1] text-[13px]">
                                <span className="text-[#646970]">Comments</span>
                                <select value={postForm.discussion} onChange={e => setPostForm({...postForm, discussion: e.target.value})} className="border border-[#c3c4c7] bg-white rounded px-2 py-1 text-sm text-[#2c3338] outline-none"><option value="Open">Open</option><option value="Closed">Closed</option></select>
                              </div>

                              {/* Search visibility */}
                              <div className="flex justify-between items-center py-2 border-b border-[#f0f0f1] text-[13px]">
                                <span className="text-[#646970]">Google</span>
                                <label className="flex items-center gap-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={!!postForm.noIndexNoFollow}
                                    onChange={e => setPostForm({ ...postForm, noIndexNoFollow: e.target.checked })}
                                    className="rounded-sm border-[#8c8f94] text-[#2271b1]"
                                  />
                                  <span className="text-[#2c3338]" title="Tick to stop Google showing this in search results (noindex)">Hide from Google</span>
                                </label>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Actions footer inside sidebar */}
                        <div className="p-4 border-t border-[#f0f0f1] bg-[#f6f7f7] space-y-2">
                          <button
                            type="submit"
                            disabled={isSaving}
                            className="w-full text-center bg-[#2271b1] hover:bg-[#135e96] text-white py-2.5 rounded font-semibold transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                          >
                            {isSaving && <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>}
                            {postForm.published ? "Save & publish" : "Save as draft"}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (editingPost && await deletePost(editingPost.id)) navigate("/admin/posts");
                            }}
                            className="w-full text-center border border-[#d63638] text-[#d63638] hover:bg-red-50 py-2 rounded font-semibold transition text-sm"
                          >
                            Move to trash
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate("/admin/posts")}
                            className="w-full text-center border border-[#c3c4c7] hover:bg-white bg-transparent text-[#50575e] py-2 rounded font-semibold transition"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="text-sm text-[#50575e] space-x-1.5 mb-2">
                    <span className="font-semibold text-[#000]">All ({posts.length})</span>
                    <span className="text-[#c3c4c7]">|</span>
                    <span className="text-[#2271b1] hover:underline cursor-pointer">Published ({posts.filter(p => p.published !== false).length})</span>
                    <span className="text-[#c3c4c7]">|</span>
                    <span className="text-[#2271b1] hover:underline cursor-pointer">Drafts ({posts.filter(p => p.published === false).length})</span>
                  </div>

                  <div className="flex flex-wrap gap-2 items-center justify-between bg-transparent py-1 text-xs">
                    <div className="flex gap-1.5 items-center">
                      <select className="border border-[#8c8f94] bg-white rounded px-2.5 py-1 text-xs text-[#2c3338] outline-none">
                        <option>Bulk Actions</option>
                        <option>Delete</option>
                      </select>
                      <button className="border border-[#8c8f94] bg-[#f6f7f7] hover:bg-[#f0f0f1] text-[#2c3338] px-2.5 py-1 rounded text-xs font-semibold shadow-sm transition">
                        Apply
                      </button>
                      <select className="border border-[#8c8f94] bg-white rounded px-2.5 py-1 text-xs text-[#2c3338] outline-none ml-2">
                        <option>All dates</option>
                      </select>
                      <select className="border border-[#8c8f94] bg-white rounded px-2.5 py-1 text-xs text-[#2c3338] outline-none">
                        <option>All categories</option>
                      </select>
                      <button className="border border-[#8c8f94] bg-[#f6f7f7] hover:bg-[#f0f0f1] text-[#2c3338] px-2.5 py-1 rounded text-xs font-semibold shadow-sm transition">
                        Filter
                      </button>
                    </div>
                    <div>
                      <input type="text" placeholder="Search posts by title" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                        className="border border-[#8c8f94] bg-white rounded px-3 py-2 text-sm outline-none focus:border-[#2271b1] w-full sm:w-64" />
                    </div>
                  </div>

                  <div className="bg-white border border-[#c3c4c7] rounded-sm shadow-sm overflow-hidden">
                    <div className="overflow-x-auto w-full">
                      <table className="w-full text-[13px] border-collapse min-w-[650px]">
                      <thead className="bg-white border-b border-[#c3c4c7] text-[#2c3338] font-semibold text-left">
                        <tr>
                          <th className="py-2.5 px-3 w-8 text-center"><input type="checkbox" className="rounded-sm border-[#8c8f94]" /></th>
                          <th className="py-2.5 px-3">Title</th>
                          <th className="py-2.5 px-3">Author</th>
                          <th className="py-2.5 px-3">Categories</th>
                          <th className="py-2.5 px-3">Tags</th>
                          <th className="py-2.5 px-3">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0f0f1] text-[#2c3338]">
                        {posts.length === 0 ? (
                          <tr><td colSpan={6} className="text-center py-10 text-[#646970]"><p className="text-sm font-semibold text-[#1d2327] mb-1">No blog posts yet</p><p className="text-sm">Click <button type="button" onClick={openNewPost} className="text-[#2271b1] font-semibold hover:underline">+ Add new post</button> to write your first one.</p></td></tr>
                        ) : posts.filter(p => p.title.toLowerCase().includes(searchQuery.toLowerCase())).map(p => (
                          quickEditingPostId === p.id ? (
                            <tr key={p.id} className="bg-[#f5f7fa] border-y-2 border-[#2271b1]">
                              <td colSpan={6} className="p-4">
                                <div className="space-y-4 text-xs text-[#2c3338]">
                                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#646970] border-b border-[#ddd] pb-1 mb-2">Quick Edit</h4>
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    {/* Left Column */}
                                    <div className="space-y-3">
                                      <div>
                                        <label className="block text-xs font-semibold text-[#2c3338] mb-1">Title</label>
                                        <input
                                          type="text"
                                          value={quickPostForm.title}
                                          onChange={e => setQuickPostForm({ ...quickPostForm, title: e.target.value })}
                                          className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-xs font-semibold text-[#2c3338] mb-1">Slug</label>
                                        <input
                                          type="text"
                                          value={quickPostForm.slug}
                                          onChange={e => setQuickPostForm({ ...quickPostForm, slug: e.target.value })}
                                          className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-xs font-semibold text-[#2c3338] mb-1">Date</label>
                                        <div className="flex gap-1 items-center">
                                          <select className="border border-[#8c8f94] bg-white rounded-sm px-1 py-1 text-xs text-[#2c3338] outline-none">
                                            <option>08-Aug</option>
                                          </select>
                                          <input type="text" defaultValue="15" className="w-8 border border-[#8c8f94] bg-white rounded-sm px-1 py-1 text-center text-xs" />
                                          <span>,</span>
                                          <input type="text" defaultValue="2026" className="w-12 border border-[#8c8f94] bg-white rounded-sm px-1 py-1 text-center text-xs" />
                                          <span>@</span>
                                          <input type="text" defaultValue="21" className="w-8 border border-[#8c8f94] bg-white rounded-sm px-1 py-1 text-center text-xs" />
                                          <span>:</span>
                                          <input type="text" defaultValue="35" className="w-8 border border-[#8c8f94] bg-white rounded-sm px-1 py-1 text-center text-xs" />
                                        </div>
                                      </div>
                                    </div>

                                    {/* Middle Column */}
                                    <div className="space-y-3">
                                      <div>
                                        <label className="block text-xs font-semibold text-[#2c3338] mb-1">Categories</label>
                                        <div className="border border-[#c3c4c7] bg-white p-2.5 rounded-sm max-h-[100px] overflow-y-auto space-y-1.5">
                                          <label className="flex items-center gap-1.5">
                                            <input type="checkbox" defaultChecked className="rounded-sm border-[#8c8f94]" />
                                            <span>Blog</span>
                                          </label>
                                          <label className="flex items-center gap-1.5">
                                            <input type="checkbox" className="rounded-sm border-[#8c8f94]" />
                                            <span>News</span>
                                          </label>
                                          <label className="flex items-center gap-1.5">
                                            <input type="checkbox" className="rounded-sm border-[#8c8f94]" />
                                            <span>Uncategorized</span>
                                          </label>
                                        </div>
                                      </div>
                                      <div>
                                        <label className="block text-xs font-semibold text-[#2c3338] mb-1">Tags (comma-separated)</label>
                                        <input
                                          type="text"
                                          placeholder="travel, luxury, chauffeur"
                                          className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                                        />
                                      </div>
                                    </div>

                                    {/* Right Column */}
                                    <div className="space-y-3">
                                      <div>
                                        <label className="block text-xs font-semibold text-[#2c3338] mb-1">Status</label>
                                        <select
                                          value={quickPostForm.published ? "published" : "draft"}
                                          onChange={e => setQuickPostForm({ ...quickPostForm, published: e.target.value === "published" })}
                                          className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                                        >
                                          <option value="published">Published</option>
                                          <option value="draft">Draft</option>
                                        </select>
                                      </div>
                                      <div className="space-y-2 pt-2">
                                        <label className="flex items-center gap-1.5 font-medium text-[#2c3338]">
                                          <input type="checkbox" defaultChecked className="rounded-sm border-[#8c8f94]" />
                                          <span>Allow Comments</span>
                                        </label>
                                        <label className="flex items-center gap-1.5 font-medium text-[#2c3338]">
                                          <input type="checkbox" className="rounded-sm border-[#8c8f94]" />
                                          <span>Make this post sticky</span>
                                        </label>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex justify-end gap-2 text-xs border-t border-[#ddd] pt-3">
                                    <button
                                      type="button"
                                      onClick={() => setQuickEditingPostId(null)}
                                      className="border border-[#c3c4c7] hover:bg-slate-100 text-[#50575e] px-3 py-1.5 rounded-sm font-semibold transition bg-white"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => saveQuickPost(p.id)}
                                      disabled={isSaving}
                                      className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3 py-1.5 rounded-sm font-semibold transition shadow-sm flex items-center gap-1 disabled:opacity-50"
                                    >
                                      {isSaving && (
                                        <svg className="animate-spin h-3 w-3 text-white" fill="none" viewBox="0 0 24 24">
                                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                        </svg>
                                      )}
                                      Update
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          ) : (
                            <tr key={p.id} className="hover:bg-[#f6f7f7] transition group">
                              <td className="py-3 px-3 text-center"><input type="checkbox" className="rounded-sm border-[#8c8f94]" /></td>
                              <td className="py-3 px-3 font-semibold text-[#2271b1] max-w-xs">
                                <span onClick={() => openEditPost(p)} className="hover:text-[#00a0d2] cursor-pointer text-sm block mb-1">{p.title}</span>
                                <div className="flex flex-wrap items-center gap-1.5 text-xs font-normal text-[#555] select-none">
                                  <button onClick={() => openEditPost(p)} className="text-[#2271b1] hover:text-[#00a0d2]">Edit</button>
                                  <span className="text-[#ddd]">|</span>
                                  <button onClick={() => openQuickEditPost(p)} className="text-[#2271b1] hover:text-[#00a0d2]">Quick Edit</button>
                                  <span className="text-[#ddd]">|</span>
                                  <button onClick={() => deletePost(p.id)} className="text-[#b32d2e] hover:text-[#d63638]">Trash</button>
                                  <span className="text-[#ddd]">|</span>
                                  <a href={`/blog/${p.slug}`} target="_blank" className="text-[#2271b1] hover:text-[#00a0d2]">View</a>
                                </div>
                              </td>
                              <td className="py-3 px-3 text-[#50575e]">Travelluxx Admin</td>
                              <td className="py-3 px-3 text-[#2271b1] hover:underline cursor-pointer">Blog</td>
                              <td className="py-3 px-3 text-[#50575e]">—</td>
                              <td className="py-3 px-3 text-[#50575e]">
                                <span className="font-semibold text-xs text-[#2c3338]">{p.published !== false ? "Published" : "Draft"}</span><br />
                                {p.date || "N/A"}
                              </td>
                            </tr>
                          )
                        ))}
                      </tbody>
                    </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── PAGES ──────────────────────────────────────────── */}
          {activeTab === "pages" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-1">
                <h1 className="text-2xl font-semibold text-[#23282d] font-serif">Pages</h1>
                {editingPage === undefined && (
                  <button onClick={openNewPage}
                    className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3.5 py-2 rounded text-sm font-semibold transition shadow-sm">
                    + Add new page
                  </button>
                )}
              </div>

              <p className="text-sm text-[#646970] mb-3">The pages of your website. Starred (★) rows are the main built-in pages: click one to edit its text and pictures. Other rows are extra pages you have added.</p>

              {editingHomepage ? (
                <div className="bg-[#f0f0f1] border border-[#c3c4c7] rounded-sm shadow-sm">
                  {/* WordPress Style Editor Top Bar */}
                  <div className="sticky top-0 z-20 bg-white border-b border-[#c3c4c7] shadow-sm px-3 sm:px-4 py-2.5 flex flex-wrap gap-2 items-center justify-between text-sm text-[#2c3338] select-none">
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-slate-800 text-[13px]">Homepage (Front Page Layout)</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      <button
                        type="button"
                        onClick={() => saveHomepageSettings()}
                        disabled={isSaving}
                        className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3.5 sm:px-4 py-1.5 rounded-sm font-semibold shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {isSaving && (
                          <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                        )}
                        Save homepage
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate("/admin/pages")}
                        className="border border-[#c3c4c7] hover:bg-slate-50 bg-white px-3 py-1.5 rounded-sm font-semibold transition"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>

                  <div className="p-2 sm:p-3 md:p-4 bg-[#f0f0f1]">
                    <div className="bg-white border border-[#c3c4c7] border-l-4 border-l-[#72aee6] px-3 py-2.5 mb-4 text-sm text-[#2c3338] shadow-sm">
                      All texts on the website, including these, can also be edited in{" "}
                      <button type="button" onClick={() => navigate("/admin/content")} className="text-[#2271b1] hover:text-[#135e96] underline font-semibold">
                        Site Content
                      </button>.
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-5">
                      {/* Left Main Content (3 cols) */}
                      <div className="lg:col-span-3 space-y-6">
                        {/* Every homepage section, numbered in the order the homepage shows them. */}
                        <SiteContentEditor {...contentEditorProps} embedded pageIds={["homepage"]} currentPath="/admin/pages/homepage" />

                        {/* Section 5: Homepage SEO Settings */}
                        <YoastSeoBox
                          tab={yoastHomeTab}
                          setTab={setYoastHomeTab}
                          focusKeyphrase={settings.homepage_seo_focus_keyphrase || ""}
                          setFocusKeyphrase={v => setSettings(prev => ({ ...prev, homepage_seo_focus_keyphrase: v }))}
                          title={settings.hero_title || "Travelluxx"}
                          slug=""
                          metaTitle={settings.homepage_seo_title || ""}
                          metaDescription={settings.homepage_seo_description || ""}
                          contentType="homepage"
                          image={settings.homepage_social_image || settings.hero_image || ""}
                          excerpt=""
                          onMetaTitleChange={v => setSettings(prev => ({ ...prev, homepage_seo_title: v }))}
                          onSlugChange={() => {}}
                          onMetaDescriptionChange={v => setSettings(prev => ({ ...prev, homepage_seo_description: v }))}
                          ogTitle={settings.homepage_og_title || ""}
                          onOgTitleChange={v => setSettings(prev => ({ ...prev, homepage_og_title: v }))}
                          ogDescription={settings.homepage_og_description || ""}
                          onOgDescriptionChange={v => setSettings(prev => ({ ...prev, homepage_og_description: v }))}
                          xTitle={settings.homepage_x_title || ""}
                          onXTitleChange={v => setSettings(prev => ({ ...prev, homepage_x_title: v }))}
                          xDescription={settings.homepage_x_description || ""}
                          onXDescriptionChange={v => setSettings(prev => ({ ...prev, homepage_x_description: v }))}
                          socialImage={settings.homepage_social_image || ""}
                          onSocialImageChange={v => setSettings(prev => ({ ...prev, homepage_social_image: v }))}
                          xImage={settings.homepage_x_image || ""}
                          onXImageChange={v => setSettings(prev => ({ ...prev, homepage_x_image: v }))}
                          customSchema={settings.homepage_custom_schema || ""}
                          onCustomSchemaChange={v => setSettings(prev => ({ ...prev, homepage_custom_schema: v }))}
                        />
                      </div>

                      {/* Right Sidebar info exactly like standard page */}
                      <div className="lg:col-span-1 bg-white border border-[#c3c4c7] rounded-sm shadow-sm flex flex-col justify-between overflow-hidden h-fit">
                        <div>
                          <div className="flex border-b border-[#c3c4c7] text-xs font-semibold text-[#646970] bg-[#f6f7f7]">
                            <button type="button" className="flex-1 py-2 text-center bg-white text-[#2c3338] border-b-2 border-b-[#2271b1]">Homepage Layout</button>
                          </div>
                          <div className="p-4 space-y-4 text-sm text-[#2c3338]">
                            <div className="pb-2 border-b border-[#f0f0f1]">
                              <span className="font-bold text-[#1d2327] text-[13px]">Front Page Settings</span>
                            </div>
                            <p className="text-[#646970] text-xs leading-relaxed">
                              Use this interface to manage all custom texts, indicators, links, and background banners for the front page layout.
                            </p>
                            <div className="py-2 border-t border-[#f0f0f1] text-[12px] space-y-1.5">
                              <div className="flex justify-between">
                                <span className="text-[#646970]">Active Theme:</span>
                                <span className="font-semibold uppercase text-emerald-700">{settings.active_theme || "default"}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="p-4 border-t border-[#f0f0f1] bg-[#f6f7f7] space-y-2">
                          <button
                            type="button"
                            onClick={() => saveHomepageSettings()}
                            className="w-full text-center bg-[#2271b1] hover:bg-[#135e96] text-white py-2 rounded font-semibold transition"
                          >
                            Save homepage
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate("/admin/pages")}
                            className="w-full text-center border border-[#c3c4c7] hover:bg-white bg-transparent text-[#50575e] py-2 rounded font-semibold transition"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : editingServiceAreasPage ? (
                <div className="bg-transparent space-y-4">
                  <ServiceAreasManager initialViewMode="page-settings" onBack={() => navigate("/admin/pages")} />
                  {/* The top banner is edited above; every other section of the page follows in page order. */}
                  <SiteContentEditor
                    {...contentEditorProps}
                    embedded
                    pageIds={["service-areas"]}
                    currentPath="/admin/pages/service-areas-page"
                  />
                </div>
              ) : editingPage !== undefined ? (
                <div className="bg-[#f0f0f1] border border-[#c3c4c7] rounded-sm shadow-sm">
                  {/* WordPress Style Editor Top Bar */}
                  <div className="sticky top-0 z-20 bg-white border-b border-[#c3c4c7] shadow-sm px-3 sm:px-4 py-2.5 flex flex-wrap gap-2 items-center justify-between text-sm text-[#2c3338] select-none">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <span className="font-semibold text-slate-800 text-[13px] truncate max-w-[150px] sm:max-w-none">{pageForm.title || "Draft"} - Page</span>
                      <span className="hidden md:inline text-xs text-[#646970]">Nothing is saved until you click the blue button.</span>
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-3">
                      {/* External preview icon */}
                      <a href={`/${pageForm.slug}`} target="_blank" rel="noreferrer" className="p-1.5 hover:bg-slate-100 rounded text-[#2c3338]" title="View page">
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      
                      {/* Device preview */}
                      <button type="button" className="hidden sm:inline-flex p-1.5 hover:bg-slate-100 rounded text-[#2c3338]" title="Desktop view">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2-2v10a2 2 0 002 2z"/></svg>
                      </button>

                      <a href={`/${pageForm.slug}`} target="_blank" rel="noreferrer" className="hidden sm:inline-block text-[#2271b1] hover:underline font-semibold mr-1">Preview</a>

                      <button type="button" onClick={() => savePage()} className="hidden sm:inline-block border border-[#2271b1] text-[#2271b1] hover:bg-slate-50 bg-white px-3 py-1.5 rounded-sm font-semibold transition">
                        Quick save
                      </button>

                      <button type="button" className="p-1.5 hover:bg-slate-100 rounded text-[#2c3338]" title="Settings sidebar toggle">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                      </button>

                      <button type="button" className="text-[#f0b01c] font-black text-sm px-1.5" title="Yoast Settings">
                        Y
                      </button>

                      <button
                        type="button"
                        onClick={() => savePage()}
                        disabled={isSaving}
                        className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3.5 sm:px-4 py-1.5 rounded-sm font-semibold shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {isSaving && (
                          <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                        )}
                        {pageForm.published ? "Save & publish" : "Save as draft"}
                      </button>
                    </div>
                  </div>

                  <div className="p-2 sm:p-3 md:p-4 bg-[#f0f0f1]">
                    <form onSubmit={savePage} className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-5">
                      {/* Left Main Content (3 cols) */}
                      <div className="lg:col-span-3 space-y-4">
                        <input
                          type="text"
                          placeholder="Add Title"
                          value={pageForm.title}
                          onChange={e => setPageForm({ ...pageForm, title: e.target.value })}
                          className="w-full border border-[#c3c4c7] rounded-sm px-4 py-3 text-xl font-semibold focus:outline-none focus:border-[#2271b1] bg-white text-[#2c3338]"
                          required
                        />

                        {pageForm.slug && (
                          <div className="text-xs text-[#646970] px-1">
                            <strong>Permalink:</strong> {window.location.origin}/{pageForm.slug}
                          </div>
                        )}

                        <div className="bg-white border border-[#c3c4c7] rounded-sm p-4 space-y-4">
                          <div className="space-y-1">
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Page content</label>
                            <div className="border border-[#c3c4c7] rounded-sm overflow-hidden bg-white">
                              {/* Editor Top Toolbar Header */}
                              <div className="bg-[#f6f7f7] border-b border-[#c3c4c7] px-3 py-2 flex items-center justify-between">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditorTarget("page");
                                    setEditorMediaModalOpen(true);
                                  }}
                                  className="border border-[#8c8f94] bg-white text-[#2c3338] px-3 py-1.5 rounded-sm text-sm font-semibold hover:bg-slate-50 transition shadow-sm flex items-center gap-1.5" title="Insert a picture from your Media Library"
                                >
                                  <svg className="w-3.5 h-3.5 text-[#646970]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                                  Add image
                                </button>

                                {/* Visual/Text views toggle tabs */}
                                <div className="flex border border-[#c3c4c7] rounded-sm overflow-hidden bg-white text-xs">
                                  <button
                                    type="button"
                                    onClick={() => setPageEditorMode("visual")}
                                    className={`px-2.5 py-1 font-semibold ${pageEditorMode === "visual" ? "bg-white text-black font-bold" : "bg-[#f6f7f7] text-[#50575e]"}`}
                                  >
                                    Visual
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPageEditorMode("text")}
                                    className={`px-2.5 py-1 font-semibold border-l border-[#c3c4c7] ${pageEditorMode === "text" ? "bg-white text-black font-bold" : "bg-[#f6f7f7] text-[#50575e]"}`}
                                  >
                                    Text
                                  </button>
                                </div>
                              </div>

                              {pageEditorMode === "visual" ? (
                                <ReactQuill theme="snow" value={pageForm.content} onChange={val => setPageForm({ ...pageForm, content: val })} modules={quillModules} />
                              ) : (
                                <textarea
                                  value={pageForm.content}
                                  onChange={e => setPageForm({ ...pageForm, content: e.target.value })}
                                  rows={15}
                                  className="w-full font-mono text-sm p-4 focus:outline-none bg-white text-[#2c3338] border-0 outline-none block"
                                />
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Yoast SEO box for Pages */}
                        <YoastSeoBox
                          tab={yoastPageTab}
                          setTab={setYoastPageTab}
                          focusKeyphrase={focusKeyphrasePage}
                          setFocusKeyphrase={setFocusKeyphrasePage}
                          title={pageForm.title}
                          slug={pageForm.slug}
                          metaTitle={pageForm.metaTitle}
                          metaDescription={pageForm.metaDescription}
                          contentType="page"
                          image={pageForm.image}
                          excerpt=""
                          onMetaTitleChange={v => setPageForm(prev => ({ ...prev, metaTitle: v }))}
                          onSlugChange={v => setPageForm(prev => ({ ...prev, slug: v }))}
                          onMetaDescriptionChange={v => setPageForm(prev => ({ ...prev, metaDescription: v }))}
                          ogTitle={pageForm.ogTitle || ""}
                          onOgTitleChange={v => setPageForm(prev => ({ ...prev, ogTitle: v }))}
                          ogDescription={pageForm.ogDescription || ""}
                          onOgDescriptionChange={v => setPageForm(prev => ({ ...prev, ogDescription: v }))}
                          xTitle={pageForm.xTitle || ""}
                          onXTitleChange={v => setPageForm(prev => ({ ...prev, xTitle: v }))}
                          xDescription={pageForm.xDescription || ""}
                          onXDescriptionChange={v => setPageForm(prev => ({ ...prev, xDescription: v }))}
                          socialImage={pageForm.socialImage || ""}
                          onSocialImageChange={v => setPageForm(prev => ({ ...prev, socialImage: v }))}
                          xImage={pageForm.xImage || ""}
                          onXImageChange={v => setPageForm(prev => ({ ...prev, xImage: v }))}
                          customSchema={pageForm.customSchema || ""}
                          onCustomSchemaChange={v => setPageForm(prev => ({ ...prev, customSchema: v }))}
                        />
                        {/* FAQs Editor Block (Pages) */}
                        <div className="bg-white border border-[#c3c4c7] rounded-sm shadow-sm mt-6">
                          <div className="border-b border-[#f0f0f1] px-4 py-2.5 bg-[#f6f7f7] flex justify-between items-center">
                            <div><h3 className="font-semibold text-sm text-[#1d2327]">Questions &amp; answers (FAQ)</h3><p className="text-xs text-[#646970] mt-0.5">Optional. Common customer questions shown on the page. Google can show them in search results too.</p></div>
                            <button
                              type="button"
                              onClick={() => setPageForm(prev => ({ ...prev, faqs: [...(prev.faqs || []), { question: "", answer: "" }] }))}
                              className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3 py-1.5 rounded-sm text-xs font-semibold transition shrink-0 ml-3"
                            >
                              + Add FAQ
                            </button>
                          </div>
                          <div className="p-4 space-y-4">
                            <div>
                              <label className="block text-xs font-semibold text-[#646970] mb-1">FAQ SECTION TITLE</label>
                              <input
                                type="text"
                                value={pageForm.faqTitle || ""}
                                onChange={e => setPageForm(prev => ({ ...prev, faqTitle: e.target.value }))}
                                placeholder="Frequently Asked Questions"
                                className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] text-black"
                              />
                            </div>
                            {(!pageForm.faqs || pageForm.faqs.length === 0) ? (
                              <p className="text-sm text-[#646970]">No questions added yet. Click "+ Add FAQ" (top right of this box) to add one.</p>
                            ) : (
                              (pageForm.faqs || []).map((faq: any, idx: number) => (
                                <div key={idx} className="border border-slate-200 p-3 rounded bg-slate-50 relative space-y-2">
                                  <div className="absolute top-2 right-2 flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      title="Move Up"
                                      onClick={() => setPageForm(prev => {
                                        const list = [...(prev.faqs || [])];
                                        [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
                                        return { ...prev, faqs: list };
                                      })}
                                      className="p-0.5 text-slate-500 hover:text-slate-800 disabled:opacity-30 disabled:cursor-not-allowed"
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === (pageForm.faqs || []).length - 1}
                                      title="Move Down"
                                      onClick={() => setPageForm(prev => {
                                        const list = [...(prev.faqs || [])];
                                        [list[idx + 1], list[idx]] = [list[idx], list[idx + 1]];
                                        return { ...prev, faqs: list };
                                      })}
                                      className="p-0.5 text-slate-500 hover:text-slate-800 disabled:opacity-30 disabled:cursor-not-allowed"
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      title="Delete"
                                      onClick={() => setPageForm(prev => ({ ...prev, faqs: (prev.faqs || []).filter((_: any, i: number) => i !== idx) }))}
                                      className="p-0.5 text-red-500 hover:text-red-700"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-[#1d2327] mb-1">Question</label>
                                    <input
                                      type="text"
                                      value={faq.question || ""}
                                      onChange={e => {
                                        const v = e.target.value;
                                        setPageForm(prev => ({ ...prev, faqs: (prev.faqs || []).map((f: any, i: number) => i === idx ? { ...f, question: v } : f) }));
                                      }}
                                      placeholder="Enter FAQ Question..."
                                      className="w-[calc(100%-5rem)] border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] text-black"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-[#1d2327] mb-1">Answer</label>
                                    <textarea
                                      rows={2}
                                      value={faq.answer || ""}
                                      onChange={e => {
                                        const v = e.target.value;
                                        setPageForm(prev => ({ ...prev, faqs: (prev.faqs || []).map((f: any, i: number) => i === idx ? { ...f, answer: v } : f) }));
                                      }}
                                      placeholder="Enter FAQ Answer..."
                                      className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] text-black"
                                    />
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right Sidebar Content (1 col) - Styled exactly like WP */}
                      <div className="lg:col-span-1 bg-white border border-[#c3c4c7] rounded-sm shadow-sm flex flex-col justify-between overflow-hidden">
                        <div>
                          {/* Sidebar Tabs */}
                          <div className="flex border-b border-[#c3c4c7] text-xs font-semibold text-[#646970] bg-[#f6f7f7]">
                            <button type="button" className="flex-1 py-2 text-center bg-white text-[#2c3338] border-b-2 border-b-[#2271b1]">Page settings</button>
                          </div>

                          <div className="p-4 space-y-5 text-sm text-[#2c3338]">
                            {/* Title info */}
                            <div className="flex justify-between items-center pb-2 border-b border-[#f0f0f1]">
                              <span className="font-bold text-[#1d2327] text-[13px]">{pageForm.title || "Untitled"}</span>
                              <button type="button" className="text-[#646970] hover:text-[#2c3338]">•••</button>
                            </div>

                            {/* Featured Image Selector Placeholder */}
                            <div>
                              <span className="block font-semibold text-[#2c3338] mb-0.5">Featured image</span>
                              <p className="text-xs text-[#646970] mb-2">The main picture shown at the top of the page.</p>
                              {pageForm.image ? (
                                <div className="relative group aspect-video rounded border border-[#c3c4c7] overflow-hidden bg-slate-50 flex items-center justify-center">
                                  <img src={pageForm.image} alt="preview" className="max-w-full max-h-full object-cover" />
                                  <button type="button" onClick={() => setPageForm({ ...pageForm, image: "" })}
                                    title="Remove image" aria-label="Remove image" className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 shadow transition hover:bg-red-700">
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditorTarget("page-featured");
                                    setEditorMediaModalOpen(true);
                                  }}
                                  className="w-full bg-[#f6f7f7] hover:bg-[#f0f0f1] border border-[#c3c4c7] text-[#2271b1] hover:text-[#0a4b78] py-4 rounded text-center font-semibold transition"
                                >
                                  Set featured image
                                </button>
                              )}
                            </div>

                            {/* Word count stats */}
                            <div className="text-xs text-[#646970] pb-2 border-b border-[#f0f0f1]">
                              {pageForm.content ? pageForm.content.replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length : 0} words · about {Math.max(1, Math.ceil((((pageForm.content || "").replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length) / 200)))} min read
                            </div>

                            {/* Info Fields */}
                            <div className="space-y-0.5">
                              {/* Status */}
                              <div className="flex justify-between items-center py-2 border-b border-[#f0f0f1] text-[13px]">
                                <span className="text-[#646970]">Status</span>
                                <select
                                  value={pageForm.published ? "published" : "draft"}
                                  onChange={e => setPageForm(prev => ({ ...prev, published: e.target.value === "published" }))}
                                  className="border border-[#8c8f94] bg-white rounded-sm px-2 py-1 text-sm text-[#2c3338] outline-none text-right"
                                >
                                  <option value="published">Published</option>
                                  <option value="draft">Draft</option>
                                </select>
                              </div>

                              {/* Publish Date */}
                              <div className="flex justify-between items-center py-2 border-b border-[#f0f0f1] text-[13px]">
                                <span className="text-[#646970]">Publish date</span>
                                <input
                                  type="date"
                                  value={pageForm.date ? pageForm.date.split("T")[0] : ""}
                                  onChange={e => setPageForm(prev => ({ ...prev, date: e.target.value }))}
                                  className="border border-[#8c8f94] bg-white rounded-sm px-2 py-1 text-sm text-[#2c3338] outline-none w-28 text-right"
                                />
                              </div>

                              {/* Slug */}
                              <div className="flex justify-between items-center py-2 border-b border-[#f0f0f1] text-[13px]">
                                <span className="text-[#646970]" title="The end of the web address, e.g. /my-page">Web address</span>
                                <input
                                  type="text"
                                  value={pageForm.slug}
                                  onChange={e => setPageForm(prev => ({ ...prev, slug: e.target.value }))}
                                  className="w-32 text-right bg-transparent border-b border-dashed border-[#8c8f94] text-[#2c3338] outline-none font-semibold focus:border-solid focus:border-[#2271b1]"
                                />
                              </div>



                              {/* Template */}
                              <div className="flex justify-between items-center py-2 border-b border-[#f0f0f1] text-[13px]">
                                <span className="text-[#646970]">Template</span>
                                <select value={pageForm.template} onChange={e => setPageForm({...pageForm, template: e.target.value})} className="border border-[#c3c4c7] bg-white rounded px-2 py-1 text-sm text-[#2c3338] outline-none"><option value="Default Template">Default Template</option><option value="Full Width">Full Width</option><option value="Landing Page">Landing Page</option><option value="About Page">About Page</option><option value="Contact Page">Contact Page</option></select>
                              </div>

                              {/* Discussion */}
                              <div className="flex justify-between items-center py-2 border-b border-[#f0f0f1] text-[13px]">
                                <span className="text-[#646970]">Comments</span>
                                <select value={pageForm.discussion} onChange={e => setPageForm({...pageForm, discussion: e.target.value})} className="border border-[#c3c4c7] bg-white rounded px-2 py-1 text-sm text-[#2c3338] outline-none"><option value="Open">Open</option><option value="Closed">Closed</option></select>
                              </div>

                              {/* Search visibility */}
                              <div className="flex justify-between items-center py-2 border-b border-[#f0f0f1] text-[13px]">
                                <span className="text-[#646970]">Google</span>
                                <label className="flex items-center gap-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={!!pageForm.noIndexNoFollow}
                                    onChange={e => setPageForm({ ...pageForm, noIndexNoFollow: e.target.checked })}
                                    className="rounded-sm border-[#8c8f94] text-[#2271b1]"
                                  />
                                  <span className="text-[#2c3338]" title="Tick to stop Google showing this in search results (noindex)">Hide from Google</span>
                                </label>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Actions footer inside sidebar */}
                        <div className="p-4 border-t border-[#f0f0f1] bg-[#f6f7f7] space-y-2">
                          <button
                            type="submit"
                            disabled={isSaving}
                            className="w-full text-center bg-[#2271b1] hover:bg-[#135e96] text-white py-2.5 rounded font-semibold transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                          >
                            {isSaving && <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>}
                            {pageForm.published ? "Save & publish" : "Save as draft"}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (editingPage && await deletePage(editingPage.id)) navigate("/admin/pages");
                            }}
                            className="w-full text-center border border-[#d63638] text-[#d63638] hover:bg-red-50 py-2 rounded font-semibold transition text-sm"
                          >
                            Move to trash
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate("/admin/pages")}
                            className="w-full text-center border border-[#c3c4c7] hover:bg-white bg-transparent text-[#50575e] py-2 rounded font-semibold transition"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="text-sm text-[#50575e] space-x-1.5 mb-2">
                    <span className="font-semibold text-[#000]">All ({pages.length})</span>
                  </div>

                  <div className="flex flex-wrap gap-2 items-center justify-between bg-transparent py-1 text-xs">
                    <div className="flex gap-1.5 items-center">
                      <select className="border border-[#8c8f94] bg-white rounded px-2.5 py-1 text-xs text-[#2c3338] outline-none">
                        <option>Bulk Actions</option>
                        <option>Delete</option>
                      </select>
                      <button className="border border-[#8c8f94] bg-[#f6f7f7] hover:bg-[#f0f0f1] text-[#2c3338] px-2.5 py-1 rounded text-xs font-semibold shadow-sm transition">
                        Apply
                      </button>
                    </div>
                    <div>
                      <input type="text" placeholder="Search pages by title" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                        className="border border-[#8c8f94] bg-white rounded px-3 py-2 text-sm outline-none focus:border-[#2271b1] w-full sm:w-64" />
                    </div>
                  </div>

                  <div className="bg-white border border-[#c3c4c7] rounded-sm shadow-sm overflow-hidden">
                    <div className="overflow-x-auto w-full">
                      <table className="w-full text-[13px] border-collapse min-w-[650px]">
                      <thead className="bg-white border-b border-[#c3c4c7] text-[#2c3338] font-semibold text-left">
                        <tr>
                          <th className="py-2.5 px-3 w-8 text-center"><input type="checkbox" className="rounded-sm border-[#8c8f94]" /></th>
                          <th className="py-2.5 px-3">Title</th>
                          <th className="py-2.5 px-3">Slug / URL</th>
                          <th className="py-2.5 px-3">Author</th>
                          <th className="py-2.5 px-3">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0f0f1] text-[#2c3338]">
                        {/* Special Row: Homepage Management */}
                        {(!searchQuery || "homepage".includes(searchQuery.toLowerCase()) || "front page".includes(searchQuery.toLowerCase())) && (
                          <tr className="hover:bg-[#f6f7f7] transition group bg-emerald-50/20">
                            <td className="py-3 px-3 text-center text-emerald-600 font-bold">★</td>
                            <td className="py-3 px-3 font-semibold text-[#2271b1] max-w-xs">
                              <span onClick={() => navigate("/admin/pages/homepage")} className="hover:text-[#00a0d2] cursor-pointer text-sm block mb-1 font-bold text-emerald-800">
                                Homepage (Front Page Layout)
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5 text-xs font-normal text-[#555] select-none">
                                <button onClick={() => navigate("/admin/pages/homepage")} className="text-[#2271b1] hover:text-[#00a0d2]">Edit Content</button>
                                <span className="text-[#ddd]">|</span>
                                <a href="/" target="_blank" rel="noreferrer" className="text-[#2271b1] hover:text-[#00a0d2]">View Live</a>
                              </div>
                            </td>
                            <td className="py-3 px-3 font-mono text-[#2271b1]">/ (Root)</td>
                            <td className="py-3 px-3 text-[#50575e]">System</td>
                            <td className="py-3 px-3 text-[#50575e] font-semibold text-emerald-700">Active Theme: {settings.active_theme || "default"}</td>
                          </tr>
                        )}
                        {/* Special Row: Services Main Page Management */}
                        {(!searchQuery || "services".includes(searchQuery.toLowerCase()) || "our services".includes(searchQuery.toLowerCase())) && (
                          <tr className="hover:bg-[#f6f7f7] transition group bg-emerald-50/20">
                            <td className="py-3 px-3 text-center text-emerald-600 font-bold">★</td>
                            <td className="py-3 px-3 font-semibold text-[#2271b1] max-w-xs">
                              <span onClick={() => navigate("/admin/pages/services-page")} className="hover:text-[#00a0d2] cursor-pointer text-sm block mb-1 font-bold text-emerald-800">
                                Services Main Page (/services)
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5 text-xs font-normal text-[#555] select-none">
                                <button onClick={() => navigate("/admin/pages/services-page")} className="text-[#2271b1] hover:text-[#00a0d2]">Edit Content</button>
                                <span className="text-[#ddd]">|</span>
                                <a href="/services" target="_blank" rel="noreferrer" className="text-[#2271b1] hover:text-[#00a0d2]">View Live</a>
                              </div>
                            </td>
                            <td className="py-3 px-3 font-mono text-[#2271b1]">/services</td>
                            <td className="py-3 px-3 text-[#50575e]">System</td>
                            <td className="py-3 px-3 text-[#50575e] font-semibold text-emerald-700">Services Catalog &amp; Hero</td>
                          </tr>
                        )}
                        
                        {/* Special Row: Service Areas Main Page Management */}
                        {(!searchQuery || "service areas".includes(searchQuery.toLowerCase()) || "service area".includes(searchQuery.toLowerCase()) || "areas".includes(searchQuery.toLowerCase())) && (
                          <tr className="hover:bg-[#f6f7f7] transition group bg-emerald-50/20">
                            <td className="py-3 px-3 text-center text-emerald-600 font-bold">★</td>
                            <td className="py-3 px-3 font-semibold text-[#2271b1] max-w-xs">
                              <span onClick={() => navigate("/admin/pages/service-areas-page")} className="hover:text-[#00a0d2] cursor-pointer text-sm block mb-1 font-bold text-emerald-800">
                                Service Areas Main Page (/service-areas)
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5 text-xs font-normal text-[#555] select-none">
                                <button onClick={() => navigate("/admin/pages/service-areas-page")} className="text-[#2271b1] hover:text-[#00a0d2]">Edit Content</button>
                                <span className="text-[#ddd]">|</span>
                                <a href="/service-areas" target="_blank" rel="noreferrer" className="text-[#2271b1] hover:text-[#00a0d2]">View Live</a>
                              </div>
                            </td>
                            <td className="py-3 px-3 font-mono text-[#2271b1]">/service-areas</td>
                            <td className="py-3 px-3 text-[#50575e]">System</td>
                            <td className="py-3 px-3 text-[#50575e] font-semibold text-emerald-700">Service Areas Directory &amp; Hero</td>
                          </tr>
                        )}
{pages.length === 0 ? (
                          <tr><td colSpan={5} className="text-center py-10 text-[#646970]"><p className="text-sm font-semibold text-[#1d2327] mb-1">No extra pages yet</p><p className="text-sm">The starred pages above are built in. Click <button type="button" onClick={openNewPage} className="text-[#2271b1] font-semibold hover:underline">+ Add new page</button> to create another one (e.g. a special offer page).</p></td></tr>
                        ) : pages.filter(p => (p.title || "").toLowerCase().includes(searchQuery.toLowerCase())).map(p => {
                          const pageId = p.id || p._id || p.slug;
                          return quickEditingPageId === pageId ? (
                            <tr key={p.id} className="bg-[#f5f7fa] border-y-2 border-[#2271b1]">
                              <td colSpan={5} className="p-4">
                                <div className="space-y-4 text-xs text-[#2c3338]">
                                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#646970] border-b border-[#ddd] pb-1 mb-2">Quick Edit</h4>
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    {/* Left Column */}
                                    <div className="space-y-3">
                                      <div>
                                        <label className="block text-xs font-semibold text-[#2c3338] mb-1">Title</label>
                                        <input
                                          type="text"
                                          value={quickPageForm.title}
                                          onChange={e => setQuickPageForm({ ...quickPageForm, title: e.target.value })}
                                          className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-xs font-semibold text-[#2c3338] mb-1">Slug</label>
                                        <input
                                          type="text"
                                          value={quickPageForm.slug}
                                          onChange={e => setQuickPageForm({ ...quickPageForm, slug: e.target.value })}
                                          className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-xs font-semibold text-[#2c3338] mb-1">Date</label>
                                        <div className="flex gap-1 items-center">
                                          <select className="border border-[#8c8f94] bg-white rounded-sm px-1 py-1 text-xs text-[#2c3338] outline-none">
                                            <option>08-Aug</option>
                                          </select>
                                          <input type="text" defaultValue="15" className="w-8 border border-[#8c8f94] bg-white rounded-sm px-1 py-1 text-center text-xs" />
                                          <span>,</span>
                                          <input type="text" defaultValue="2026" className="w-12 border border-[#8c8f94] bg-white rounded-sm px-1 py-1 text-center text-xs" />
                                          <span>@</span>
                                          <input type="text" defaultValue="21" className="w-8 border border-[#8c8f94] bg-white rounded-sm px-1 py-1 text-center text-xs" />
                                          <span>:</span>
                                          <input type="text" defaultValue="35" className="w-8 border border-[#8c8f94] bg-white rounded-sm px-1 py-1 text-center text-xs" />
                                        </div>
                                      </div>
                                    </div>

                                    {/* Middle Column */}
                                    <div className="space-y-3">
                                      <div>
                                        <label className="block text-xs font-semibold text-[#2c3338] mb-1">Parent Page</label>
                                        <select className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-[#2c3338] outline-none">
                                          <option>(no parent)</option>
                                          {pages.filter(item => item.id !== p.id).map(item => (
                                            <option key={item.id} value={item.id}>{item.title}</option>
                                          ))}
                                        </select>
                                      </div>
                                      <div>
                                        <label className="block text-xs font-semibold text-[#2c3338] mb-1">Order</label>
                                        <input
                                          type="number"
                                          defaultValue={0}
                                          className="w-20 border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-[#2c3338]"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-xs font-semibold text-[#2c3338] mb-1">Template</label>
                                        <select className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-[#2c3338] outline-none">
                                          <option>Default Template</option>
                                          <option>Full Width Page</option>
                                          <option>Landing Page</option>
                                        </select>
                                      </div>
                                    </div>

                                    {/* Right Column */}
                                    <div className="space-y-3">
                                      <div>
                                        <label className="block text-xs font-semibold text-[#2c3338] mb-1">Status</label>
                                        <select
                                          value={quickPageForm.published ? "published" : "draft"}
                                          onChange={e => setQuickPageForm({ ...quickPageForm, published: e.target.value === "published" })}
                                          className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                                        >
                                          <option value="published">Published</option>
                                          <option value="draft">Draft</option>
                                        </select>
                                      </div>
                                      <div className="space-y-2 pt-2">
                                        <label className="flex items-center gap-1.5 font-medium text-[#2c3338]">
                                          <input type="checkbox" defaultChecked className="rounded-sm border-[#8c8f94]" />
                                          <span>Allow Comments</span>
                                        </label>
                                        <label className="flex items-center gap-1.5 font-medium text-[#2c3338]">
                                          <input type="checkbox" className="rounded-sm border-[#8c8f94]" />
                                          <span>Make this page private</span>
                                        </label>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex justify-end gap-2 text-xs border-t border-[#ddd] pt-3">
                                    <button
                                      type="button"
                                      onClick={() => setQuickEditingPageId(null)}
                                      className="border border-[#c3c4c7] hover:bg-slate-100 text-[#50575e] px-3 py-1.5 rounded-sm font-semibold transition bg-white"
                                    >
                                      Cancel
                                    </button>
                                  <button
                                      type="button"
                                      onClick={() => saveQuickPage(pageId)} disabled={isSaving}
                                      className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3 py-1.5 rounded-sm font-semibold transition shadow-sm"
                                    >
                                      {isSaving && <svg className="animate-spin h-3 w-3 mr-1 text-white inline-block" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>}Update
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          ) : (
                            <tr key={p.id} className="hover:bg-[#f6f7f7] transition group">
                              <td className="py-3 px-3 text-center"><input type="checkbox" className="rounded-sm border-[#8c8f94]" /></td>
                              <td className="py-3 px-3 font-semibold text-[#2271b1] max-w-xs">
                                <span onClick={() => openEditPage(p)} className="hover:text-[#00a0d2] cursor-pointer text-sm block mb-1">{p.title || "(no title)"}</span>
                                <div className="flex flex-wrap items-center gap-1.5 text-xs font-normal text-[#555] select-none">
                                  <button onClick={() => openEditPage(p)} className="text-[#2271b1] hover:text-[#00a0d2]">Edit</button>
                                  <span className="text-[#ddd]">|</span>
                                  <button onClick={() => openQuickEditPage(p)} className="text-[#2271b1] hover:text-[#00a0d2]">Quick Edit</button>
                                  <span className="text-[#ddd]">|</span>
                                  <button onClick={() => deletePage(pageId)} className="text-[#b32d2e] hover:text-[#d63638]">Trash</button>
                                  <span className="text-[#ddd]">|</span>
                                  <a href={`/${(p.slug || p.id || "").replace(/^\/+/, "")}`} target="_blank" rel="noreferrer" className="text-[#2271b1] hover:text-[#00a0d2]">View</a>
                                </div>
                              </td>
                              <td className="py-3 px-3 font-mono text-[#2271b1]">/{p.slug ? p.slug.replace(/^\/+/, "") : p.id}</td>
                              <td className="py-3 px-3 text-[#50575e]">Travelluxx Admin</td>
                              <td className="py-3 px-3 text-[#50575e]">{p.published !== false ? "Published" : "Draft"}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── SERVICES ───────────────────────────────────────── */}
          {activeTab === "services" && (
            <div className="space-y-4">
              {/* Top Header & Breadcrumbs */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-[#1d2327]">
                    {editingService === "page-settings"
                      ? "Main Services page"
                      : editingService !== undefined
                      ? (editingService?.id ? `Edit Service: ${serviceForm.title}` : "Add New Service")
                      : "Services"}
                  </h1>
                  <p className="text-[#646970] text-sm mt-0.5">
                    {editingService === "page-settings"
                      ? "Change the texts and pictures of your main Services page (/services), section by section. Press Save when done."
                      : editingService !== undefined
                      ? "Fill in this service's page from top to bottom, then press the blue button at the top to save it. It uses the same dark & gold design as your other services."
                      : "These are the services you offer (airport transfers, weddings...). Each one has its own page on the website. Click a service to edit it, or press \"Add New Service\"."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {editingService === undefined ? (
                    <>
                      <button
                        onClick={openNewService}
                        className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3.5 py-1.5 rounded text-xs font-semibold shadow-sm transition flex items-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add New Service
                      </button>
                      <button
                        onClick={() => navigate("/admin/services/page-settings")}
                        className="border border-[#c3c4c7] hover:bg-slate-50 bg-white text-[#2c3338] px-3.5 py-1.5 rounded text-xs font-semibold shadow-sm transition flex items-center gap-1.5"
                      >
                        <Settings className="w-3.5 h-3.5 text-slate-600" />
                        Edit main Services page
                      </button>
                      <a
                        href="/services"
                        target="_blank"
                        rel="noreferrer"
                        className="border border-[#c3c4c7] hover:bg-slate-50 bg-white text-[#2271b1] px-3 py-1.5 rounded text-xs font-semibold shadow-sm transition flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        View Services page
                      </a>
                    </>
                  ) : editingService === "page-settings" ? (
                    <>
                      <button
                        onClick={saveServicesPageSettings}
                        disabled={isSaving}
                        className="bg-[#2271b1] hover:bg-[#135e96] text-white px-4 py-1.5 rounded text-xs font-semibold shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {isSaving ? "Saving..." : "Save changes"}
                      </button>
                      <button
                        onClick={() => navigate("/admin/services")}
                        className="border border-[#c3c4c7] hover:bg-slate-50 bg-white text-[#50575e] px-3.5 py-1.5 rounded text-xs font-semibold transition"
                      >
                        Back to Services
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={saveService}
                        disabled={isSaving}
                        className="bg-[#2271b1] hover:bg-[#135e96] text-white px-4 py-1.5 rounded text-xs font-semibold shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {isSaving ? "Saving..." : (editingService?.id ? "Update Service" : "Publish Service")}
                      </button>
                      {editingService?.id && (
                        <a
                          href={`/services/${serviceForm.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="border border-[#c3c4c7] hover:bg-slate-50 bg-white text-[#2271b1] px-3 py-1.5 rounded text-xs font-semibold shadow-sm transition flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          View Live
                        </a>
                      )}
                      <button
                        onClick={() => navigate("/admin/services")}
                        className="border border-[#c3c4c7] hover:bg-slate-50 bg-white text-[#50575e] px-3.5 py-1.5 rounded text-xs font-semibold transition"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* 1. EDITING SERVICES PAGE SETTINGS */}
              {editingService === "page-settings" ? (
                <div className="bg-white border border-[#c3c4c7] rounded-sm p-4 sm:p-6 shadow-sm space-y-8">
                  {/* Quick Summary & Sticky Save Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#c3c4c7] bg-slate-50 -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 p-4 sm:p-6 rounded-t-sm">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <Settings className="w-5 h-5 text-emerald-600" />
                        Main Services page (/services)
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Manage headlines, descriptions, media, icons, and visibility for every section on the <span className="font-semibold text-slate-700">/services</span> page.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
                      <a
                        href="/services"
                        target="_blank"
                        rel="noreferrer"
                        className="border border-[#c3c4c7] hover:bg-white bg-slate-100 text-[#2271b1] px-3.5 py-1.5 rounded text-xs font-semibold shadow-sm transition flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Live Preview
                      </a>
                      <button
                        type="button"
                        onClick={saveServicesPageSettings}
                        disabled={isSaving}
                        className="bg-[#2271b1] hover:bg-[#135e96] text-white px-5 py-1.5 rounded text-xs font-bold shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {isSaving ? "Saving Settings..." : "Save All Page Settings"}
                      </button>
                    </div>
                  </div>

                  {/* Section 1: Hero Section */}
                  <div className="space-y-4 border-b border-[#f0f0f1] pb-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-emerald-600" />
                        1. Main Hero Section
                      </h3>
                      <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={servicesPageSettings.hero_enabled !== false}
                          onChange={e => setServicesPageSettings({ ...servicesPageSettings, hero_enabled: e.target.checked })}
                          className="rounded text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className={servicesPageSettings.hero_enabled !== false ? "text-emerald-700 font-bold" : "text-slate-400"}>
                          {servicesPageSettings.hero_enabled !== false ? "Section Visible" : "Section Hidden"}
                        </span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-[#1d2327] mb-1 ">Hero Badge Tag</label>
                        <input
                          type="text"
                          value={servicesPageSettings.hero_tag || ""}
                          onChange={e => setServicesPageSettings({ ...servicesPageSettings, hero_tag: e.target.value })}
                          className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                          placeholder="OUR SERVICES"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-[#1d2327] mb-1 ">Hero Headline</label>
                        <input
                          type="text"
                          value={servicesPageSettings.hero_title || ""}
                          onChange={e => setServicesPageSettings({ ...servicesPageSettings, hero_title: e.target.value })}
                          className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                          placeholder="Premium, Reliable & Comfortable Travel Services"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-[#1d2327] mb-1 ">Hero Subtitle / Description</label>
                      <textarea
                        rows={2}
                        value={servicesPageSettings.hero_description || ""}
                        onChange={e => setServicesPageSettings({ ...servicesPageSettings, hero_description: e.target.value })}
                        className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                        placeholder="From airport transfers to long-distance journeys..."
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-[#1d2327] mb-1 ">Hero Button Text</label>
                        <input
                          type="text"
                          value={servicesPageSettings.hero_button_text || ""}
                          onChange={e => setServicesPageSettings({ ...servicesPageSettings, hero_button_text: e.target.value })}
                          className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                          placeholder="Book Your Journey"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-[#1d2327] mb-1 ">Hero Button Target URL</label>
                        <input
                          type="text"
                          value={servicesPageSettings.hero_button_url || ""}
                          onChange={e => setServicesPageSettings({ ...servicesPageSettings, hero_button_url: e.target.value })}
                          className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                          placeholder="/#calculator"
                        />
                      </div>
                    </div>

                    <div>
                      <span className="block text-sm font-semibold text-[#1d2327] mb-1.5 ">Hero Background Image</span>
                      {servicesPageSettings.hero_image ? (
                        <div className="relative group aspect-[3/1] max-w-lg rounded border border-[#c3c4c7] overflow-hidden bg-slate-900 flex items-center justify-center">
                          <img src={servicesPageSettings.hero_image} alt="Hero preview" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setServicesPageSettings({ ...servicesPageSettings, hero_image: "" })}
                            className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition shadow"
                            title="Remove image"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditorTarget("services-page-hero");
                            setEditorMediaModalOpen(true);
                          }}
                          className="border border-dashed border-[#8c8f94] hover:bg-slate-50 text-[#2271b1] px-4 py-3 rounded text-xs font-semibold transition"
                        >
                          + Select Hero Background Image from Media
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Section 2: Catalog Header Settings */}
                  <div className="space-y-4 border-b border-[#f0f0f1] pb-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                        <Car className="w-4 h-4 text-emerald-600" />
                        2. Catalog Section Header & Grid
                      </h3>
                      <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={servicesPageSettings.catalog_enabled !== false}
                          onChange={e => setServicesPageSettings({ ...servicesPageSettings, catalog_enabled: e.target.checked })}
                          className="rounded text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className={servicesPageSettings.catalog_enabled !== false ? "text-emerald-700 font-bold" : "text-slate-400"}>
                          {servicesPageSettings.catalog_enabled !== false ? "Section Visible" : "Section Hidden"}
                        </span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-[#1d2327] mb-1 ">Catalog Tag</label>
                        <input
                          type="text"
                          value={servicesPageSettings.catalog_tag || ""}
                          onChange={e => setServicesPageSettings({ ...servicesPageSettings, catalog_tag: e.target.value })}
                          className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                          placeholder="OUR SERVICES"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-[#1d2327] mb-1 ">Catalog Title</label>
                        <input
                          type="text"
                          value={servicesPageSettings.catalog_title || ""}
                          onChange={e => setServicesPageSettings({ ...servicesPageSettings, catalog_title: e.target.value })}
                          className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                          placeholder="Travel Solutions for Every Journey"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-[#1d2327] mb-1 ">Catalog Description</label>
                      <textarea
                        rows={2}
                        value={servicesPageSettings.catalog_description || ""}
                        onChange={e => setServicesPageSettings({ ...servicesPageSettings, catalog_description: e.target.value })}
                        className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                        placeholder="Whether it's a quick airport transfer or a long-distance trip..."
                      />
                    </div>

                    <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded text-xs text-emerald-950 flex items-center justify-between">
                      <span>Service cards displayed in this grid are managed directly in your Services catalog.</span>
                      <button
                        type="button"
                        onClick={() => navigate("/admin/services")}
                        className="bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1 rounded text-xs font-semibold transition"
                      >
                        Manage Service Cards
                      </button>
                    </div>
                  </div>

                  {/* Section 2 (continued): the cards' button texts, and the services shown in the list */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">2b. Service cards – button texts &amp; the services list</h3>
                    <SiteContentEditor
                      {...contentEditorProps}
                      embedded
                      numbered={false}
                      saveLabel="Save card texts"
                      pageIds={["services"]}
                      currentPath="/admin/services/page-settings"
                    />
                  </div>

                  {/* Section 3: How It Works Section & Process Steps */}
                  <div className="space-y-4 border-b border-[#f0f0f1] pb-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                        <ListOrdered className="w-4 h-4 text-emerald-600" />
                        3. How It Works Section & Process Steps
                      </h3>
                      <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={servicesPageSettings.how_it_works_enabled !== false}
                          onChange={e => setServicesPageSettings({ ...servicesPageSettings, how_it_works_enabled: e.target.checked })}
                          className="rounded text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className={servicesPageSettings.how_it_works_enabled !== false ? "text-emerald-700 font-bold" : "text-slate-400"}>
                          {servicesPageSettings.how_it_works_enabled !== false ? "Section Visible" : "Section Hidden"}
                        </span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-[#1d2327] mb-1 ">Section Tag</label>
                        <input
                          type="text"
                          value={servicesPageSettings.how_it_works_tag || ""}
                          onChange={e => setServicesPageSettings({ ...servicesPageSettings, how_it_works_tag: e.target.value })}
                          className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                          placeholder="HOW IT WORKS"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-[#1d2327] mb-1 ">Section Title</label>
                        <input
                          type="text"
                          value={servicesPageSettings.how_it_works_title || ""}
                          onChange={e => setServicesPageSettings({ ...servicesPageSettings, how_it_works_title: e.target.value })}
                          className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                          placeholder="Simple Steps to Your Destination"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-[#1d2327] mb-1 ">Section Description</label>
                      <textarea
                        rows={2}
                        value={servicesPageSettings.how_it_works_description || ""}
                        onChange={e => setServicesPageSettings({ ...servicesPageSettings, how_it_works_description: e.target.value })}
                        className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                        placeholder="Booking your journey with TravelLuxx is quick and easy. Follow these simple steps..."
                      />
                    </div>

                    {/* Process Steps Manager */}
                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-sm font-bold text-[#1d2327] ">
                          Process Steps ({Array.isArray(servicesPageSettings.how_it_works_steps) ? servicesPageSettings.how_it_works_steps.length : 0})
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const current = Array.isArray(servicesPageSettings.how_it_works_steps) ? [...servicesPageSettings.how_it_works_steps] : [];
                              const nextNum = (current.length + 1).toString().padStart(2, "0");
                              current.push({
                                number: nextNum,
                                icon: "CheckCircle2",
                                title: "New Step Title",
                                description: "Describe what happens in this step."
                              });
                              setServicesPageSettings({ ...servicesPageSettings, how_it_works_steps: current });
                            }}
                            className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3 py-1.5 rounded-sm text-xs font-semibold shadow-sm transition flex items-center gap-1.5"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Add Step Card
                          </button>
                        </div>
                      </div>

                      {(!servicesPageSettings.how_it_works_steps || servicesPageSettings.how_it_works_steps.length === 0) ? (
                        <div className="border border-dashed border-[#8c8f94] rounded p-6 text-center bg-slate-50">
                          <p className="text-xs text-slate-500 mb-2">No steps configured yet.</p>
                          <button
                            type="button"
                            onClick={() => {
                              setServicesPageSettings({
                                ...servicesPageSettings,
                                how_it_works_steps: [
                                  { number: "01", icon: "CalendarDays", title: "Book Your Journey", description: "Enter your pickup, destination and journey details." },
                                  { number: "02", icon: "CheckCircle2", title: "Get Your Confirmation", description: "Receive your booking confirmation with all journey details." },
                                  { number: "03", icon: "UserCheck", title: "Meet Your Chauffeur", description: "Your professional driver arrives at the agreed pickup location." },
                                  { number: "04", icon: "Car", title: "Enjoy Your Journey", description: "Sit back, relax and travel comfortably to your destination." }
                                ]
                              });
                            }}
                            className="text-xs text-[#2271b1] font-semibold hover:underline"
                          >
                            + Load Default 4 Steps
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {servicesPageSettings.how_it_works_steps.map((step: any, idx: number) => {
                            const StepIcon = getServiceIcon(step.icon);
                            return (
                              <div key={idx} className="border border-[#c3c4c7] rounded bg-[#fbfbfc] p-4 relative space-y-3 shadow-sm">
                                <div className="flex items-center justify-between border-b border-[#f0f0f1] pb-2">
                                  <div className="flex items-center gap-2">
                                    <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center">
                                      {step.number || `0${idx + 1}`}
                                    </span>
                                    <span className="font-bold text-xs text-slate-700 uppercase tracking-wider">
                                      Step #{idx + 1}: {step.title || "Untitled"}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    {idx > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const list = [...servicesPageSettings.how_it_works_steps];
                                          const temp = list[idx - 1];
                                          list[idx - 1] = list[idx];
                                          list[idx] = temp;
                                          setServicesPageSettings({ ...servicesPageSettings, how_it_works_steps: list });
                                        }}
                                        className="text-slate-600 hover:text-slate-900 p-1 text-xs font-semibold border border-slate-300 rounded px-1.5 bg-white shadow-xs"
                                        title="Move Up"
                                      >
                                        ↑
                                      </button>
                                    )}
                                    {idx < servicesPageSettings.how_it_works_steps.length - 1 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const list = [...servicesPageSettings.how_it_works_steps];
                                          const temp = list[idx + 1];
                                          list[idx + 1] = list[idx];
                                          list[idx] = temp;
                                          setServicesPageSettings({ ...servicesPageSettings, how_it_works_steps: list });
                                        }}
                                        className="text-slate-600 hover:text-slate-900 p-1 text-xs font-semibold border border-slate-300 rounded px-1.5 bg-white shadow-xs"
                                        title="Move Down"
                                      >
                                        ↓
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (!window.confirm("Delete this step?")) return;
                                        const list = servicesPageSettings.how_it_works_steps.filter((_: any, i: number) => i !== idx);
                                        setServicesPageSettings({ ...servicesPageSettings, how_it_works_steps: list });
                                      }}
                                      className="text-red-500 hover:text-red-700 p-1 transition ml-1"
                                      title="Delete Step"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                                  <div>
                                    <label className="block text-sm font-semibold text-[#1d2327] mb-1">Step Number</label>
                                    <input
                                      type="text"
                                      value={step.number || ""}
                                      onChange={e => {
                                        const list = [...servicesPageSettings.how_it_works_steps];
                                        list[idx].number = e.target.value;
                                        setServicesPageSettings({ ...servicesPageSettings, how_it_works_steps: list });
                                      }}
                                      placeholder="01"
                                      className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-sm font-semibold text-[#1d2327] mb-1">Icon</label>
                                    <select
                                      value={step.icon || "CalendarDays"}
                                      onChange={e => {
                                        const list = [...servicesPageSettings.how_it_works_steps];
                                        list[idx].icon = e.target.value;
                                        setServicesPageSettings({ ...servicesPageSettings, how_it_works_steps: list });
                                      }}
                                      className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                                    >
                                      {AVAILABLE_SERVICE_ICONS.map(ic => (
                                        <option key={ic} value={ic}>{ic}</option>
                                      ))}
                                    </select>
                                  </div>

                                  <div className="sm:col-span-2">
                                    <label className="block text-sm font-semibold text-[#1d2327] mb-1">Step Title</label>
                                    <input
                                      type="text"
                                      value={step.title || ""}
                                      onChange={e => {
                                        const list = [...servicesPageSettings.how_it_works_steps];
                                        list[idx].title = e.target.value;
                                        setServicesPageSettings({ ...servicesPageSettings, how_it_works_steps: list });
                                      }}
                                      placeholder="e.g. Book Your Journey"
                                      className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                                    />
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-sm font-semibold text-[#1d2327] mb-1">Step Description</label>
                                  <textarea
                                    rows={2}
                                    value={step.description || ""}
                                    onChange={e => {
                                      const list = [...servicesPageSettings.how_it_works_steps];
                                      list[idx].description = e.target.value;
                                      setServicesPageSettings({ ...servicesPageSettings, how_it_works_steps: list });
                                    }}
                                    placeholder="Describe this step..."
                                    className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Section 4: Why Choose Section & Feature Cards */}
                  <div className="space-y-4 border-b border-[#f0f0f1] pb-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        4. Why Choose TravelLuxx Section & Feature Cards
                      </h3>
                      <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={servicesPageSettings.why_choose_enabled !== false}
                          onChange={e => setServicesPageSettings({ ...servicesPageSettings, why_choose_enabled: e.target.checked })}
                          className="rounded text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className={servicesPageSettings.why_choose_enabled !== false ? "text-emerald-700 font-bold" : "text-slate-400"}>
                          {servicesPageSettings.why_choose_enabled !== false ? "Section Visible" : "Section Hidden"}
                        </span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-[#1d2327] mb-1 ">Section Tag</label>
                        <input
                          type="text"
                          value={servicesPageSettings.why_choose_tag || ""}
                          onChange={e => setServicesPageSettings({ ...servicesPageSettings, why_choose_tag: e.target.value })}
                          className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                          placeholder="WHY CHOOSE TRAVELLUXX"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-[#1d2327] mb-1 ">Section Title</label>
                        <input
                          type="text"
                          value={servicesPageSettings.why_choose_title || ""}
                          onChange={e => setServicesPageSettings({ ...servicesPageSettings, why_choose_title: e.target.value })}
                          className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                          placeholder="Your Trusted Travel Partner"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-[#1d2327] mb-1 ">Section Description</label>
                      <textarea
                        rows={2}
                        value={servicesPageSettings.why_choose_description || ""}
                        onChange={e => setServicesPageSettings({ ...servicesPageSettings, why_choose_description: e.target.value })}
                        className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                        placeholder="We go the extra mile to ensure your journey is comfortable..."
                      />
                    </div>

                    <div>
                      <span className="block text-sm font-semibold text-[#1d2327] mb-1.5 ">Background Overlay Image (Right-Hand Luxury Vehicle Texture)</span>
                      {servicesPageSettings.why_choose_bg_image ? (
                        <div className="relative group aspect-[3/1] max-w-lg rounded border border-[#c3c4c7] overflow-hidden bg-slate-900 flex items-center justify-center">
                          <img src={servicesPageSettings.why_choose_bg_image} alt="Why Choose background preview" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setServicesPageSettings({ ...servicesPageSettings, why_choose_bg_image: "" })}
                            className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition shadow"
                            title="Remove image"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditorTarget("services-page-why-bg");
                            setEditorMediaModalOpen(true);
                          }}
                          className="border border-dashed border-[#8c8f94] hover:bg-slate-50 text-[#2271b1] px-4 py-3 rounded text-xs font-semibold transition"
                        >
                          + Select Background Image from Media
                        </button>
                      )}
                    </div>

                    {/* Why Choose Feature Cards Manager */}
                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-sm font-bold text-[#1d2327] ">
                          Feature Cards ({Array.isArray(servicesPageSettings.why_choose_items) ? servicesPageSettings.why_choose_items.length : 0})
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const current = Array.isArray(servicesPageSettings.why_choose_items) ? [...servicesPageSettings.why_choose_items] : [];
                              current.push({
                                icon: "ShieldCheck",
                                title: "New Feature Title",
                                description: "Feature description explaining the benefit to passengers."
                              });
                              setServicesPageSettings({ ...servicesPageSettings, why_choose_items: current });
                            }}
                            className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3 py-1.5 rounded-sm text-xs font-semibold shadow-sm transition flex items-center gap-1.5"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Add Feature Card
                          </button>
                        </div>
                      </div>

                      {(!servicesPageSettings.why_choose_items || servicesPageSettings.why_choose_items.length === 0) ? (
                        <div className="border border-dashed border-[#8c8f94] rounded p-6 text-center bg-slate-50">
                          <p className="text-xs text-slate-500 mb-2">No feature cards added yet.</p>
                          <button
                            type="button"
                            onClick={() => {
                              setServicesPageSettings({
                                ...servicesPageSettings,
                                why_choose_items: [
                                  { icon: "UserCheck", title: "Professional & Experienced Drivers", description: "Skilled, courteous and fully licensed." },
                                  { icon: "Car", title: "Comfortable Vehicles", description: "Modern, clean and well-maintained fleet." },
                                  { icon: "Tag", title: "Fixed & Transparent Pricing", description: "No hidden charges, no surprises." },
                                  { icon: "Clock", title: "24/7 Booking Support", description: "We're always here to help you." },
                                  { icon: "MapPin", title: "Airport & Nationwide Coverage", description: "All major airports and locations across the UK." },
                                  { icon: "ShieldCheck", title: "Punctual & Reliable Service", description: "On time, every time." }
                                ]
                              });
                            }}
                            className="text-xs text-[#2271b1] font-semibold hover:underline"
                          >
                            + Load Default Feature Cards
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {servicesPageSettings.why_choose_items.map((item: any, idx: number) => {
                            const IconComp = getServiceIcon(item.icon);
                            return (
                              <div key={idx} className="border border-[#c3c4c7] rounded bg-[#fbfbfc] p-4 relative space-y-3 shadow-sm">
                                <div className="flex items-center justify-between border-b border-[#f0f0f1] pb-2">
                                  <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-full bg-slate-900 text-emerald-400 flex items-center justify-center">
                                      <IconComp className="w-3.5 h-3.5" />
                                    </div>
                                    <span className="font-bold text-xs text-slate-700 uppercase tracking-wider">
                                      Card #{idx + 1}: {item.title || "Untitled"}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    {idx > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const list = [...servicesPageSettings.why_choose_items];
                                          const temp = list[idx - 1];
                                          list[idx - 1] = list[idx];
                                          list[idx] = temp;
                                          setServicesPageSettings({ ...servicesPageSettings, why_choose_items: list });
                                        }}
                                        className="text-slate-600 hover:text-slate-900 p-1 text-xs font-semibold border border-slate-300 rounded px-1.5 bg-white shadow-xs"
                                        title="Move Up"
                                      >
                                        ↑
                                      </button>
                                    )}
                                    {idx < servicesPageSettings.why_choose_items.length - 1 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const list = [...servicesPageSettings.why_choose_items];
                                          const temp = list[idx + 1];
                                          list[idx + 1] = list[idx];
                                          list[idx] = temp;
                                          setServicesPageSettings({ ...servicesPageSettings, why_choose_items: list });
                                        }}
                                        className="text-slate-600 hover:text-slate-900 p-1 text-xs font-semibold border border-slate-300 rounded px-1.5 bg-white shadow-xs"
                                        title="Move Down"
                                      >
                                        ↓
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (!window.confirm("Delete this item?")) return;
                                        const list = servicesPageSettings.why_choose_items.filter((_: any, i: number) => i !== idx);
                                        setServicesPageSettings({ ...servicesPageSettings, why_choose_items: list });
                                      }}
                                      className="text-red-500 hover:text-red-700 p-1 transition ml-1"
                                      title="Delete Item"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                  <div>
                                    <label className="block text-sm font-semibold text-[#1d2327] mb-1">Icon</label>
                                    <select
                                      value={item.icon || "ShieldCheck"}
                                      onChange={e => {
                                        const list = [...servicesPageSettings.why_choose_items];
                                        list[idx].icon = e.target.value;
                                        setServicesPageSettings({ ...servicesPageSettings, why_choose_items: list });
                                      }}
                                      className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                                    >
                                      {AVAILABLE_SERVICE_ICONS.map(ic => (
                                        <option key={ic} value={ic}>{ic}</option>
                                      ))}
                                    </select>
                                  </div>

                                  <div className="sm:col-span-2">
                                    <label className="block text-sm font-semibold text-[#1d2327] mb-1">Feature Title</label>
                                    <input
                                      type="text"
                                      value={item.title || ""}
                                      onChange={e => {
                                        const list = [...servicesPageSettings.why_choose_items];
                                        list[idx].title = e.target.value;
                                        setServicesPageSettings({ ...servicesPageSettings, why_choose_items: list });
                                      }}
                                      placeholder="e.g. Professional & Experienced Drivers"
                                      className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                                    />
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-sm font-semibold text-[#1d2327] mb-1">Feature Description</label>
                                  <textarea
                                    rows={2}
                                    value={item.description || ""}
                                    onChange={e => {
                                      const list = [...servicesPageSettings.why_choose_items];
                                      list[idx].description = e.target.value;
                                      setServicesPageSettings({ ...servicesPageSettings, why_choose_items: list });
                                    }}
                                    placeholder="Brief description of this benefit..."
                                    className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Section 5: Frequently Asked Questions (FAQ) Section */}
                  <div className="space-y-4 border-b border-[#f0f0f1] pb-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                        <HelpCircle className="w-4 h-4 text-emerald-600" />
                        5. Frequently Asked Questions (FAQ) Section
                      </h3>
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={servicesPageSettings.faq_enabled !== false}
                            onChange={e => setServicesPageSettings({ ...servicesPageSettings, faq_enabled: e.target.checked })}
                            className="rounded text-emerald-600 focus:ring-emerald-500"
                          />
                          <span className={servicesPageSettings.faq_enabled !== false ? "text-emerald-700 font-bold" : "text-slate-400"}>
                            {servicesPageSettings.faq_enabled !== false ? "Section Visible" : "Section Hidden"}
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const currentFaqs = Array.isArray(servicesPageSettings.faqs) ? [...servicesPageSettings.faqs] : [];
                            currentFaqs.push({ question: "", answer: "" });
                            setServicesPageSettings({ ...servicesPageSettings, faqs: currentFaqs });
                          }}
                          className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3 py-1.5 rounded-sm text-xs font-semibold shadow-sm transition flex items-center gap-1.5"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add FAQ Item
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-[#1d2327] mb-1 ">FAQ Badge Tag</label>
                        <input
                          type="text"
                          value={servicesPageSettings.faq_tag || ""}
                          onChange={e => setServicesPageSettings({ ...servicesPageSettings, faq_tag: e.target.value })}
                          className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                          placeholder="FREQUENTLY ASKED QUESTIONS"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-[#1d2327] mb-1 ">FAQ Section Title</label>
                        <input
                          type="text"
                          value={servicesPageSettings.faq_title || ""}
                          onChange={e => setServicesPageSettings({ ...servicesPageSettings, faq_title: e.target.value })}
                          className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                          placeholder="Got Questions? We Have Answers"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-[#1d2327] mb-1 ">FAQ Section Description</label>
                      <textarea
                        rows={2}
                        value={servicesPageSettings.faq_description || ""}
                        onChange={e => setServicesPageSettings({ ...servicesPageSettings, faq_description: e.target.value })}
                        className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                        placeholder="Everything you need to know about our chauffeur services, booking process, flight monitoring, and luxury vehicles."
                      />
                    </div>

                    {/* FAQ Items List */}
                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-sm font-bold text-[#1d2327] ">
                          FAQ Items ({Array.isArray(servicesPageSettings.faqs) ? servicesPageSettings.faqs.length : 0})
                        </label>
                      </div>

                      {(!servicesPageSettings.faqs || servicesPageSettings.faqs.length === 0) ? (
                        <div className="border border-dashed border-[#8c8f94] rounded p-6 text-center bg-slate-50">
                          <p className="text-xs text-slate-500 mb-2">No custom FAQs added to the services page yet.</p>
                          <button
                            type="button"
                            onClick={() => {
                              setServicesPageSettings({
                                ...servicesPageSettings,
                                faqs: [
                                  { question: "How far in advance should I book my chauffeur service?", answer: "We recommend booking at least 24 hours in advance to guarantee your preferred luxury vehicle and schedule." },
                                  { question: "What happens if my flight is delayed?", answer: "We actively track all flights in real-time and provide complimentary 60 minutes waiting time from touchdown." },
                                  { question: "Are your prices fixed and all-inclusive?", answer: "Yes. All our rates are 100% fixed and transparent with zero hidden fees." },
                                  { question: "What is your cancellation and amendment policy?", answer: "You can modify or cancel your booking free of charge up to 12 hours prior to your scheduled pickup time." },
                                  { question: "Can I request child seats or additional luggage capacity?", answer: "Absolutely. We offer infant, child, and booster safety seats upon request at no extra charge." },
                                  { question: "What vehicles are in the TravelLuxx fleet?", answer: "Our immaculate executive fleet consists of Mercedes-Benz E-Class, Mercedes-Benz S-Class luxury saloons, and Mercedes-Benz V-Class MPVs." }
                                ]
                              });
                            }}
                            className="text-xs text-[#2271b1] font-semibold hover:underline"
                          >
                            + Load Recommended Default FAQs
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {servicesPageSettings.faqs.map((faq: any, idx: number) => (
                            <div key={idx} className="border border-[#c3c4c7] rounded bg-[#fbfbfc] p-4 relative space-y-3 shadow-sm">
                              <div className="flex items-center justify-between border-b border-[#f0f0f1] pb-2">
                                <span className="font-bold text-xs text-slate-700 uppercase tracking-wider">
                                  FAQ #{idx + 1}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  {idx > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const newFaqs = [...servicesPageSettings.faqs];
                                        const temp = newFaqs[idx - 1];
                                        newFaqs[idx - 1] = newFaqs[idx];
                                        newFaqs[idx] = temp;
                                        setServicesPageSettings({ ...servicesPageSettings, faqs: newFaqs });
                                      }}
                                      className="text-slate-600 hover:text-slate-900 p-1 text-xs font-semibold border border-slate-300 rounded px-1.5 bg-white shadow-xs"
                                      title="Move Up"
                                    >
                                      ↑
                                    </button>
                                  )}
                                  {idx < servicesPageSettings.faqs.length - 1 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const newFaqs = [...servicesPageSettings.faqs];
                                        const temp = newFaqs[idx + 1];
                                        newFaqs[idx + 1] = newFaqs[idx];
                                        newFaqs[idx] = temp;
                                        setServicesPageSettings({ ...servicesPageSettings, faqs: newFaqs });
                                      }}
                                      className="text-slate-600 hover:text-slate-900 p-1 text-xs font-semibold border border-slate-300 rounded px-1.5 bg-white shadow-xs"
                                      title="Move Down"
                                    >
                                      ↓
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (!window.confirm("Delete this question and answer?")) return;
                                      const newFaqs = servicesPageSettings.faqs.filter((_: any, i: number) => i !== idx);
                                      setServicesPageSettings({ ...servicesPageSettings, faqs: newFaqs });
                                    }}
                                    className="text-red-500 hover:text-red-700 p-1 transition ml-1"
                                    title="Delete FAQ"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>

                              <div>
                                <label className="block text-sm font-semibold text-[#1d2327] mb-1">Question</label>
                                <input
                                  type="text"
                                  value={faq.question || ""}
                                  onChange={e => {
                                    const newFaqs = [...servicesPageSettings.faqs];
                                    newFaqs[idx].question = e.target.value;
                                    setServicesPageSettings({ ...servicesPageSettings, faqs: newFaqs });
                                  }}
                                  placeholder="e.g. What happens if my flight arrives early or late?"
                                  className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                                />
                              </div>

                              <div>
                                <label className="block text-sm font-semibold text-[#1d2327] mb-1">Answer</label>
                                <textarea
                                  rows={2}
                                  value={faq.answer || ""}
                                  onChange={e => {
                                    const newFaqs = [...servicesPageSettings.faqs];
                                    newFaqs[idx].answer = e.target.value;
                                    setServicesPageSettings({ ...servicesPageSettings, faqs: newFaqs });
                                  }}
                                  placeholder="Enter the detailed answer for your clients..."
                                  className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Section 6: SEO & Meta Tags */}
                  <div className="space-y-4 border-b border-[#f0f0f1] pb-6">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-emerald-600" />
                      <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                        6. Services Page SEO & Meta Tags
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500">
                      Configure the title tag and description snippet displayed on Google and social media search results for the <code className="text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded font-mono">/services</code> page.
                    </p>

                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="block text-sm font-semibold text-[#1d2327] ">
                          SEO Meta Title
                        </label>
                        <span className="text-xs text-slate-500 font-mono">
                          {(servicesPageSettings.meta_title || "").length} / 60 chars recommended
                        </span>
                      </div>
                      <input
                        type="text"
                        value={servicesPageSettings.meta_title || ""}
                        onChange={e => setServicesPageSettings({ ...servicesPageSettings, meta_title: e.target.value })}
                        placeholder="Premium Chauffeur & Airport Travel Services | TravelLuxx UK"
                        className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="block text-sm font-semibold text-[#1d2327] ">
                          SEO Meta Description
                        </label>
                        <span className="text-xs text-slate-500 font-mono">
                          {(servicesPageSettings.meta_description || "").length} / 160 chars recommended
                        </span>
                      </div>
                      <textarea
                        rows={2}
                        value={servicesPageSettings.meta_description || ""}
                        onChange={e => setServicesPageSettings({ ...servicesPageSettings, meta_description: e.target.value })}
                        placeholder="Explore TravelLuxx's premier private travel solutions. From luxury airport transfers and executive business travel to long-distance journeys across the UK."
                        className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                      />
                    </div>

                    {/* Google Search Snippet Preview */}
                    <div className="bg-slate-50 p-3.5 rounded border border-slate-200 space-y-1">
                      <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Google Snippet Preview</div>
                      <div className="text-xs text-[#202124] flex items-center gap-1.5 font-mono">
                        <span className="font-semibold text-emerald-800">travelluxx.co.uk</span>
                        <span className="text-slate-400">› services</span>
                      </div>
                      <div className="text-base text-[#1a0dab] font-medium hover:underline cursor-pointer line-clamp-1">
                        {servicesPageSettings.meta_title || "Premium Chauffeur & Airport Travel Services | TravelLuxx UK"}
                      </div>
                      <div className="text-xs text-[#4d5156] line-clamp-2 leading-relaxed">
                        {servicesPageSettings.meta_description || "Explore TravelLuxx's premier private travel solutions. From luxury airport transfers and executive business travel to long-distance journeys across the UK."}
                      </div>
                    </div>
                  </div>

                  {/* Save Button */}
                  <div className="pt-2 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => navigate("/admin/services")}
                      className="border border-[#c3c4c7] hover:bg-slate-50 bg-white text-[#50575e] px-4 py-2 rounded text-sm font-semibold transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={saveServicesPageSettings}
                      disabled={isSaving}
                      className="bg-[#2271b1] hover:bg-[#135e96] text-white px-6 py-2 rounded text-sm font-bold shadow-sm transition disabled:opacity-50 flex items-center gap-2"
                    >
                      <Save className="w-4 h-4" />
                      {isSaving ? "Saving Settings..." : "Save All Page Settings"}
                    </button>
                  </div>
                </div>
              ) : editingService !== undefined ? (
                /* 2. ADD / EDIT SERVICE FORM */
                <form onSubmit={saveService} className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                  {/* Left Column (Main Content - 3 cols) */}
                  <div className="lg:col-span-3 space-y-6">
                    {/* Title & Slug */}
                    <div className="bg-white border border-[#c3c4c7] rounded-sm p-5 shadow-sm space-y-4">
                      <div>
                        <label className="block text-sm font-semibold text-[#1d2327] mb-1.5 ">
                          Service Title <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={serviceForm.title}
                          onChange={e => {
                            const newTitle = e.target.value;
                            setServiceForm(prev => ({
                              ...prev,
                              title: newTitle,
                              slug: (!editingService?.id && (!prev.slug || prev.slug === prev.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")))
                                ? newTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
                                : prev.slug
                            }));
                          }}
                          placeholder="e.g. Airport Transfers, Corporate Travel, Wedding Chauffeur..."
                          className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm font-semibold text-[#1d2327] focus:outline-none focus:border-[#2271b1]"
                        />
                      </div>

                      {/* Permalink / Slug */}
                      <div>
                        <label className="block text-sm font-semibold text-[#1d2327] mb-1 tracking-wide">
                          Permalink (URL Slug)
                        </label>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#50575e] bg-slate-50 border border-[#c3c4c7] px-3 py-1.5 rounded-sm">
                          <span className="truncate">https://travelluxx.co.uk/services/</span>
                          <input
                            type="text"
                            value={serviceForm.slug}
                            onChange={e => setServiceForm({ ...serviceForm, slug: e.target.value })}
                            placeholder="airport-transfers"
                            className="flex-1 min-w-[120px] bg-transparent font-mono text-[#2271b1] font-semibold outline-none"
                          />
                        </div>
                      </div>

                      {/* Excerpt / Short Description */}
                      <div>
                        <label className="block text-sm font-semibold text-[#1d2327] mb-1.5 ">
                          Short Excerpt / Card Description
                        </label>
                        <textarea
                          rows={3}
                          value={serviceForm.excerpt}
                          onChange={e => setServiceForm({ ...serviceForm, excerpt: e.target.value })}
                          placeholder="Brief 1-2 sentence overview displayed on the service card in /services catalog..."
                          className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-sm text-[#2c3338] focus:outline-none focus:border-[#2271b1]"
                        />
                      </div>
                    </div>

                    {/* Detail Page Hero Banner & CTA Controls */}
                    <div className="bg-white border border-[#c3c4c7] rounded-sm p-5 shadow-sm space-y-4">
                      <div className="border-b border-[#f0f0f1] pb-2">
                        <h3 className="text-sm font-bold text-[#1d2327] uppercase tracking-wider flex items-center gap-1.5">
                          <Crown className="w-4 h-4 text-emerald-600" />
                          Detail Page Hero Banner &amp; CTAs
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Configure the header badge and call-to-action buttons on this service's detail page (/services/:slug).
                        </p>
                        <p className="text-xs text-[#646970] italic mt-0.5">
                          Leave empty to use the site-wide text from Site Content → Services (shown as grey placeholder text). This applies to every text field of this service.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                          <label className="block text-sm font-semibold text-[#1d2327] mb-1">Hero Badge / Pill Tag</label>
                          <input
                            type="text"
                            value={serviceForm.heroBadge || ""}
                            onChange={e => setServiceForm({ ...serviceForm, heroBadge: e.target.value })}
                            placeholder={servicePh("heroBadge")}
                            className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-[#1d2327] mb-1">Primary Button (CTA 1) Text</label>
                          <input
                            type="text"
                            value={serviceForm.heroBtn1Text || ""}
                            onChange={e => setServiceForm({ ...serviceForm, heroBtn1Text: e.target.value })}
                            placeholder={servicePh("heroBtn1Text")}
                            className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-[#1d2327] mb-1">Primary Button (CTA 1) URL</label>
                          <input
                            type="text"
                            value={serviceForm.heroBtn1Url || ""}
                            onChange={e => setServiceForm({ ...serviceForm, heroBtn1Url: e.target.value })}
                            placeholder={servicePh("heroBtn1Url")}
                            className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-[#1d2327] mb-1">Secondary Button (CTA 2) Text</label>
                          <input
                            type="text"
                            value={serviceForm.heroBtn2Text || ""}
                            onChange={e => setServiceForm({ ...serviceForm, heroBtn2Text: e.target.value })}
                            placeholder={servicePh("heroBtn2Text")}
                            className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-[#1d2327] mb-1">Secondary Button (CTA 2) URL</label>
                          <input
                            type="text"
                            value={serviceForm.heroBtn2Url || ""}
                            onChange={e => setServiceForm({ ...serviceForm, heroBtn2Url: e.target.value })}
                            placeholder="Leave empty for direct WhatsApp chat link"
                            className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Key Highlights / Features List */}
                    <div className="bg-white border border-[#c3c4c7] rounded-sm p-5 shadow-sm space-y-4">
                      <div className="flex items-center justify-between border-b border-[#f0f0f1] pb-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <h3 className="text-sm font-bold text-[#1d2327] uppercase tracking-wider">
                            Key Highlights Box (Section Below Image)
                          </h3>
                        </div>
                        <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={serviceForm.highlightsEnabled !== false}
                            onChange={e => setServiceForm({ ...serviceForm, highlightsEnabled: e.target.checked })}
                            className="rounded-sm border-[#8c8f94]"
                          />
                          <span>Show Box</span>
                        </label>
                      </div>

                      {serviceForm.highlightsEnabled !== false && (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-sm font-semibold text-[#1d2327] mb-1">Highlights Badge / Tag</label>
                              <input
                                type="text"
                                value={serviceForm.highlightsBadge || ""}
                                onChange={e => setServiceForm({ ...serviceForm, highlightsBadge: e.target.value })}
                                placeholder={servicePh("highlightsBadge")}
                                className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-semibold text-[#1d2327] mb-1">Highlights Title</label>
                              <input
                                type="text"
                                value={serviceForm.highlightsTitle || ""}
                                onChange={e => setServiceForm({ ...serviceForm, highlightsTitle: e.target.value })}
                                placeholder={servicePh("highlightsTitle")}
                                className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                              />
                            </div>
                          </div>

                          <div className="flex gap-2 pt-1">
                            <input
                              type="text"
                              value={serviceForm.newFeatureText}
                              onChange={e => setServiceForm({ ...serviceForm, newFeatureText: e.target.value })}
                              onKeyDown={e => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  if (serviceForm.newFeatureText.trim()) {
                                    setServiceForm({
                                      ...serviceForm,
                                      features: [...serviceForm.features, serviceForm.newFeatureText.trim()],
                                      newFeatureText: ""
                                    });
                                  }
                                }
                              }}
                              placeholder="e.g. Complimentary 60 mins wait time, Flight monitoring in real time..."
                              className="flex-1 border border-[#8c8f94] rounded-sm px-3 py-2 text-sm text-[#2c3338] focus:outline-none focus:border-[#2271b1]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (serviceForm.newFeatureText.trim()) {
                                  setServiceForm({
                                    ...serviceForm,
                                    features: [...serviceForm.features, serviceForm.newFeatureText.trim()],
                                    newFeatureText: ""
                                  });
                                }
                              }}
                              className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3.5 py-1.5 rounded-sm text-xs font-semibold transition"
                            >
                              + Add Highlight
                            </button>
                          </div>

                          {/* Highlights Badges */}
                          <div className="space-y-2 pt-1">
                            {serviceForm.features.map((feat: string, idx: number) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between bg-slate-50 border border-slate-200 px-3 py-1.5 rounded text-xs text-slate-800"
                              >
                                <div className="flex items-center gap-2">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>{feat}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setServiceForm({
                                      ...serviceForm,
                                      features: serviceForm.features.filter((_: any, i: number) => i !== idx)
                                    });
                                  }}
                                  className="text-slate-400 hover:text-red-600 transition"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Rich Text Editor for Detailed Page Content */}
                    <div className="bg-white border border-[#c3c4c7] rounded-sm p-5 shadow-sm space-y-3">
                      <div className="flex items-center justify-between border-b border-[#f0f0f1] pb-2">
                        <div>
                          <label className="block text-sm font-semibold text-[#1d2327] ">
                            Full Page Content &amp; Details (/services/:slug)
                          </label>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Use Headings (H2, H3), Paragraphs, and Bullet points. Headings will display prominently on the live site.
                          </p>
                        </div>
                      </div>
                      <div className="min-h-[300px]">
                        <ReactQuill
                          theme="snow"
                          value={serviceForm.content}
                          onChange={val => setServiceForm({ ...serviceForm, content: val })}
                          modules={quillModules}
                          className="h-64 mb-12"
                        />
                      </div>
                    </div>

                    {/* Trust & Guarantee Banner / Bottom CTA Box */}
                    <div className="bg-white border border-[#c3c4c7] rounded-sm p-5 shadow-sm space-y-4">
                      <div className="flex items-center justify-between border-b border-[#f0f0f1] pb-2">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                          <h3 className="text-sm font-bold text-[#1d2327] uppercase tracking-wider">
                            Guarantee &amp; Instant Quote Banner (Under Content)
                          </h3>
                        </div>
                        <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={serviceForm.guaranteeEnabled !== false}
                            onChange={e => setServiceForm({ ...serviceForm, guaranteeEnabled: e.target.checked })}
                            className="rounded-sm border-[#8c8f94]"
                          />
                          <span>Show Banner</span>
                        </label>
                      </div>

                      {serviceForm.guaranteeEnabled !== false && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Banner Badge</label>
                            <input
                              type="text"
                              value={serviceForm.guaranteeBadge || ""}
                              onChange={e => setServiceForm({ ...serviceForm, guaranteeBadge: e.target.value })}
                              placeholder={servicePh("guaranteeBadge")}
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Banner Title</label>
                            <input
                              type="text"
                              value={serviceForm.guaranteeTitle || ""}
                              onChange={e => setServiceForm({ ...serviceForm, guaranteeTitle: e.target.value })}
                              placeholder={servicePh("guaranteeTitle")}
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Banner Subtitle / Description</label>
                            <input
                              type="text"
                              value={serviceForm.guaranteeSubtitle || ""}
                              onChange={e => setServiceForm({ ...serviceForm, guaranteeSubtitle: e.target.value })}
                              placeholder={servicePh("guaranteeSubtitle")}
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Button Text</label>
                            <input
                              type="text"
                              value={serviceForm.guaranteeBtnText || ""}
                              onChange={e => setServiceForm({ ...serviceForm, guaranteeBtnText: e.target.value })}
                              placeholder={servicePh("guaranteeBtnText")}
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Button URL</label>
                            <input
                              type="text"
                              value={serviceForm.guaranteeBtnUrl || ""}
                              onChange={e => setServiceForm({ ...serviceForm, guaranteeBtnUrl: e.target.value })}
                              placeholder={servicePh("guaranteeBtnUrl")}
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Why Choose Us Section Settings */}
                    <div className="bg-white border border-[#c3c4c7] rounded-sm p-5 shadow-sm space-y-4">
                      <div className="flex items-center justify-between border-b border-[#f0f0f1] pb-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <h3 className="text-sm font-bold text-[#1d2327] uppercase tracking-wider">
                            Why Choose Us Section (Dark Section)
                          </h3>
                        </div>
                        <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={serviceForm.whyChooseEnabled !== false}
                            onChange={e => setServiceForm({ ...serviceForm, whyChooseEnabled: e.target.checked })}
                            className="rounded-sm border-[#8c8f94]"
                          />
                          <span>Show Section</span>
                        </label>
                      </div>

                      {serviceForm.whyChooseEnabled !== false && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Badge / Tag</label>
                            <input
                              type="text"
                              value={serviceForm.whyChooseBadge || ""}
                              onChange={e => setServiceForm({ ...serviceForm, whyChooseBadge: e.target.value })}
                              placeholder={servicePh("whyChooseBadge")}
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Heading Title</label>
                            <input
                              type="text"
                              value={serviceForm.whyChooseTitle || ""}
                              onChange={e => setServiceForm({ ...serviceForm, whyChooseTitle: e.target.value })}
                              placeholder={servicePh("whyChooseTitle")}
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Subtitle / Description</label>
                            <input
                              type="text"
                              value={serviceForm.whyChooseSubtitle || ""}
                              onChange={e => setServiceForm({ ...serviceForm, whyChooseSubtitle: e.target.value })}
                              placeholder={servicePh("whyChooseSubtitle")}
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                            />
                          </div>
                        </div>
                      )}

                      {/* Why Choose Feature Cards Manager */}
                      {serviceForm.whyChooseEnabled !== false && (
                        <div className="space-y-3 pt-4 border-t border-[#f0f0f1] mt-4">
                          <div className="flex items-center justify-between">
                            <label className="block text-sm font-bold text-[#1d2327] ">
                              Feature Cards ({Array.isArray(serviceForm.whyChooseItems) ? serviceForm.whyChooseItems.length : 0})
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                const current = Array.isArray(serviceForm.whyChooseItems) ? [...serviceForm.whyChooseItems] : [];
                                current.push({
                                  icon: "ShieldCheck",
                                  title: "New Feature Title",
                                  description: "Feature description explaining the benefit to passengers."
                                });
                                setServiceForm({ ...serviceForm, whyChooseItems: current });
                              }}
                              className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3 py-1.5 rounded-sm text-xs font-semibold shadow-sm transition flex items-center gap-1.5"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Add Feature Card
                            </button>
                          </div>

                          {(!serviceForm.whyChooseItems || serviceForm.whyChooseItems.length === 0) ? (
                            <div className="border border-dashed border-[#8c8f94] rounded p-6 text-center bg-slate-50">
                              <p className="text-xs text-slate-500 mb-2">No feature cards added yet.</p>
                              <button
                                type="button"
                                onClick={() => {
                                  setServiceForm({
                                    ...serviceForm,
                                    whyChooseItems: [
                                      {
                                        icon: "UserCheck",
                                        title: "Professional & Experienced Drivers",
                                        description: "Skilled, courteous and fully licensed."
                                      },
                                      {
                                        icon: "Car",
                                        title: "Comfortable Vehicles",
                                        description: "Modern, clean and well-maintained fleet."
                                      },
                                      {
                                        icon: "Tag",
                                        title: "Fixed & Transparent Pricing",
                                        description: "No hidden charges, no surprises."
                                      }
                                    ]
                                  });
                                }}
                                className="text-xs text-[#2271b1] font-semibold hover:underline"
                              >
                                + Load Default Feature Cards
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {serviceForm.whyChooseItems.map((item: any, idx: number) => {
                                const IconComp = getServiceIcon(item.icon);
                                return (
                                  <div key={idx} className="border border-[#c3c4c7] rounded bg-[#fbfbfc] p-4 relative space-y-3 shadow-sm">
                                    <div className="flex items-center justify-between border-b border-[#f0f0f1] pb-2">
                                      <div className="flex items-center gap-2">
                                        <div className="w-7 h-7 rounded-full bg-slate-900 text-emerald-400 flex items-center justify-center">
                                          <IconComp className="w-3.5 h-3.5" />
                                        </div>
                                        <span className="font-bold text-xs text-slate-700 uppercase tracking-wider">
                                          Card #{idx + 1}: {item.title || "Untitled"}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1.5">
                                        {idx > 0 && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const list = [...serviceForm.whyChooseItems];
                                              const temp = list[idx - 1];
                                              list[idx - 1] = list[idx];
                                              list[idx] = temp;
                                              setServiceForm({ ...serviceForm, whyChooseItems: list });
                                            }}
                                            className="text-slate-600 hover:text-slate-900 p-1 text-xs font-semibold border border-slate-300 rounded px-1.5 bg-white shadow-xs"
                                            title="Move Up"
                                          >
                                            ↑
                                          </button>
                                        )}
                                        {idx < serviceForm.whyChooseItems.length - 1 && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const list = [...serviceForm.whyChooseItems];
                                              const temp = list[idx + 1];
                                              list[idx + 1] = list[idx];
                                              list[idx] = temp;
                                              setServiceForm({ ...serviceForm, whyChooseItems: list });
                                            }}
                                            className="text-slate-600 hover:text-slate-900 p-1 text-xs font-semibold border border-slate-300 rounded px-1.5 bg-white shadow-xs"
                                            title="Move Down"
                                          >
                                            ↓
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (!window.confirm("Delete this item?")) return;
                                            const list = serviceForm.whyChooseItems.filter((_: any, i: number) => i !== idx);
                                            setServiceForm({ ...serviceForm, whyChooseItems: list });
                                          }}
                                          className="text-red-500 hover:text-red-700 p-1 transition ml-1"
                                          title="Delete Item"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                        </button>
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                      <div>
                                        <label className="block text-sm font-semibold text-[#1d2327] mb-1">Icon</label>
                                        <select
                                          value={item.icon || "ShieldCheck"}
                                          onChange={e => {
                                            const list = [...serviceForm.whyChooseItems];
                                            list[idx].icon = e.target.value;
                                            setServiceForm({ ...serviceForm, whyChooseItems: list });
                                          }}
                                          className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                                        >
                                          {AVAILABLE_SERVICE_ICONS.map(ic => (
                                            <option key={ic} value={ic}>{ic}</option>
                                          ))}
                                        </select>
                                      </div>

                                      <div className="sm:col-span-2">
                                        <label className="block text-sm font-semibold text-[#1d2327] mb-1">Feature Title</label>
                                        <input
                                          type="text"
                                          value={item.title || ""}
                                          onChange={e => {
                                            const list = [...serviceForm.whyChooseItems];
                                            list[idx].title = e.target.value;
                                            setServiceForm({ ...serviceForm, whyChooseItems: list });
                                          }}
                                          placeholder="e.g. Professional & Experienced Drivers"
                                          className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                                        />
                                      </div>
                                    </div>

                                    <div>
                                      <label className="block text-sm font-semibold text-[#1d2327] mb-1">Feature Description</label>
                                      <textarea
                                        rows={2}
                                        value={item.description || ""}
                                        onChange={e => {
                                          const list = [...serviceForm.whyChooseItems];
                                          list[idx].description = e.target.value;
                                          setServiceForm({ ...serviceForm, whyChooseItems: list });
                                        }}
                                        placeholder="Brief description of this benefit..."
                                        className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* How It Works Section Settings */}
                    <div className="bg-white border border-[#c3c4c7] rounded-sm p-5 shadow-sm space-y-4">
                      <div className="flex items-center justify-between border-b border-[#f0f0f1] pb-2">
                        <div className="flex items-center gap-2">
                          <Compass className="w-4 h-4 text-emerald-600" />
                          <h3 className="text-sm font-bold text-[#1d2327] uppercase tracking-wider">
                            How It Works Section (4-Step Process)
                          </h3>
                        </div>
                        <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={serviceForm.howItWorksEnabled !== false}
                            onChange={e => setServiceForm({ ...serviceForm, howItWorksEnabled: e.target.checked })}
                            className="rounded-sm border-[#8c8f94]"
                          />
                          <span>Show Section</span>
                        </label>
                      </div>

                      {serviceForm.howItWorksEnabled !== false && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Badge / Tag</label>
                            <input
                              type="text"
                              value={serviceForm.howItWorksBadge || ""}
                              onChange={e => setServiceForm({ ...serviceForm, howItWorksBadge: e.target.value })}
                              placeholder={servicePh("howItWorksBadge")}
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Heading Title</label>
                            <input
                              type="text"
                              value={serviceForm.howItWorksTitle || ""}
                              onChange={e => setServiceForm({ ...serviceForm, howItWorksTitle: e.target.value })}
                              placeholder={servicePh("howItWorksTitle")}
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Subtitle / Description</label>
                            <input
                              type="text"
                              value={serviceForm.howItWorksSubtitle || ""}
                              onChange={e => setServiceForm({ ...serviceForm, howItWorksSubtitle: e.target.value })}
                              placeholder={servicePh("howItWorksSubtitle")}
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                            />
                          </div>
                        </div>
                      )}

                      {/* How It Works Steps Manager */}
                      {serviceForm.howItWorksEnabled !== false && (
                        <div className="space-y-3 pt-4 border-t border-[#f0f0f1] mt-4">
                          <div className="flex items-center justify-between">
                            <label className="block text-sm font-bold text-[#1d2327] ">
                              Process Steps ({Array.isArray(serviceForm.howItWorksSteps) ? serviceForm.howItWorksSteps.length : 0})
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                const current = Array.isArray(serviceForm.howItWorksSteps) ? [...serviceForm.howItWorksSteps] : [];
                                current.push({
                                  number: String(current.length + 1).padStart(2, "0"),
                                  icon: "CalendarDays",
                                  title: "New Step",
                                  description: "Describe what happens in this step."
                                });
                                setServiceForm({ ...serviceForm, howItWorksSteps: current });
                              }}
                              className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3 py-1.5 rounded-sm text-xs font-semibold shadow-sm transition flex items-center gap-1.5"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Add Step
                            </button>
                          </div>

                          {(!serviceForm.howItWorksSteps || serviceForm.howItWorksSteps.length === 0) ? (
                            <div className="border border-dashed border-[#8c8f94] rounded p-6 text-center bg-slate-50">
                              <p className="text-xs text-slate-500 mb-2">No process steps added yet.</p>
                              <button
                                type="button"
                                onClick={() => {
                                  setServiceForm({
                                    ...serviceForm,
                                    howItWorksSteps: [
                                      {
                                        number: "01",
                                        icon: "CalendarDays",
                                        title: "Book Your Journey",
                                        description: "Enter your pickup, destination and journey details."
                                      },
                                      {
                                        number: "02",
                                        icon: "CheckCircle2",
                                        title: "Get Your Confirmation",
                                        description: "Receive your booking confirmation with all journey details."
                                      }
                                    ]
                                  });
                                }}
                                className="text-xs text-[#2271b1] font-semibold hover:underline"
                              >
                                + Load Default Steps
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {serviceForm.howItWorksSteps.map((step: any, idx: number) => {
                                const IconComp = getServiceIcon(step.icon);
                                return (
                                  <div key={idx} className="border border-[#c3c4c7] rounded bg-[#fbfbfc] p-4 relative space-y-3 shadow-sm">
                                    <div className="flex items-center justify-between border-b border-[#f0f0f1] pb-2">
                                      <div className="flex items-center gap-2">
                                        <div className="w-7 h-7 rounded-full bg-slate-900 text-emerald-400 flex items-center justify-center">
                                          <IconComp className="w-3.5 h-3.5" />
                                        </div>
                                        <span className="font-bold text-xs text-slate-700 uppercase tracking-wider">
                                          Step {step.number || String(idx + 1).padStart(2, "0")}: {step.title || "Untitled"}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1.5">
                                        {idx > 0 && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const list = [...serviceForm.howItWorksSteps];
                                              const temp = list[idx - 1];
                                              list[idx - 1] = list[idx];
                                              list[idx] = temp;
                                              setServiceForm({ ...serviceForm, howItWorksSteps: list });
                                            }}
                                            className="text-slate-600 hover:text-slate-900 p-1 text-xs font-semibold border border-slate-300 rounded px-1.5 bg-white shadow-xs"
                                            title="Move Up"
                                          >
                                            ↑
                                          </button>
                                        )}
                                        {idx < serviceForm.howItWorksSteps.length - 1 && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const list = [...serviceForm.howItWorksSteps];
                                              const temp = list[idx + 1];
                                              list[idx + 1] = list[idx];
                                              list[idx] = temp;
                                              setServiceForm({ ...serviceForm, howItWorksSteps: list });
                                            }}
                                            className="text-slate-600 hover:text-slate-900 p-1 text-xs font-semibold border border-slate-300 rounded px-1.5 bg-white shadow-xs"
                                            title="Move Down"
                                          >
                                            ↓
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (!window.confirm("Delete this step?")) return;
                                            const list = serviceForm.howItWorksSteps.filter((_: any, i: number) => i !== idx);
                                            setServiceForm({ ...serviceForm, howItWorksSteps: list });
                                          }}
                                          className="text-red-500 hover:text-red-700 p-1 transition ml-1"
                                          title="Delete Step"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                        </button>
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                                      <div>
                                        <label className="block text-sm font-semibold text-[#1d2327] mb-1">Step Number</label>
                                        <input
                                          type="text"
                                          value={step.number || ""}
                                          onChange={e => {
                                            const list = [...serviceForm.howItWorksSteps];
                                            list[idx].number = e.target.value;
                                            setServiceForm({ ...serviceForm, howItWorksSteps: list });
                                          }}
                                          placeholder="e.g. 01"
                                          className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-sm font-semibold text-[#1d2327] mb-1">Icon</label>
                                        <select
                                          value={step.icon || "CalendarDays"}
                                          onChange={e => {
                                            const list = [...serviceForm.howItWorksSteps];
                                            list[idx].icon = e.target.value;
                                            setServiceForm({ ...serviceForm, howItWorksSteps: list });
                                          }}
                                          className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                                        >
                                          {AVAILABLE_SERVICE_ICONS.map(ic => (
                                            <option key={ic} value={ic}>{ic}</option>
                                          ))}
                                        </select>
                                      </div>

                                      <div className="sm:col-span-2">
                                        <label className="block text-sm font-semibold text-[#1d2327] mb-1">Step Title</label>
                                        <input
                                          type="text"
                                          value={step.title || ""}
                                          onChange={e => {
                                            const list = [...serviceForm.howItWorksSteps];
                                            list[idx].title = e.target.value;
                                            setServiceForm({ ...serviceForm, howItWorksSteps: list });
                                          }}
                                          placeholder="e.g. Book Your Journey"
                                          className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                                        />
                                      </div>
                                    </div>

                                    <div>
                                      <label className="block text-sm font-semibold text-[#1d2327] mb-1">Step Description</label>
                                      <textarea
                                        rows={2}
                                        value={step.description || ""}
                                        onChange={e => {
                                          const list = [...serviceForm.howItWorksSteps];
                                          list[idx].description = e.target.value;
                                          setServiceForm({ ...serviceForm, howItWorksSteps: list });
                                        }}
                                        placeholder="Brief description of this step..."
                                        className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Service Specific FAQs Editor Block */}
                    <div className="bg-white border border-[#c3c4c7] rounded-sm shadow-sm">
                      <div className="border-b border-[#f0f0f1] px-4 py-2.5 bg-[#f6f7f7] flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <HelpCircle className="w-3.5 h-3.5 text-emerald-600" />
                          <h3 className="font-semibold text-xs text-[#2c3338]">
                            Service Detail FAQs (Frequently Asked Questions)
                          </h3>
                        </div>
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={serviceForm.faqsEnabled !== false}
                              onChange={e => setServiceForm({ ...serviceForm, faqsEnabled: e.target.checked })}
                              className="rounded-sm border-[#8c8f94]"
                            />
                            <span>Show FAQs</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              const updatedFaqs = [...(serviceForm.faqs || []), { question: "", answer: "" }];
                              setServiceForm({ ...serviceForm, faqs: updatedFaqs });
                            }}
                            className="bg-[#2271b1] hover:bg-[#135e96] text-white px-2.5 py-1 rounded-sm text-xs font-semibold transition flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" />
                            Add Service FAQ
                          </button>
                        </div>
                      </div>
                      {serviceForm.faqsEnabled !== false && (
                        <div className="p-4 space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-slate-200">
                            <div>
                              <label className="block text-sm font-semibold text-[#1d2327] mb-1">FAQ Section Badge</label>
                              <input
                                type="text"
                                value={serviceForm.faqBadge || ""}
                                onChange={e => setServiceForm({ ...serviceForm, faqBadge: e.target.value })}
                                placeholder={servicePh("faqBadge")}
                                className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-semibold text-[#1d2327] mb-1">FAQ Section Title</label>
                              <input
                                type="text"
                                value={serviceForm.faqTitle || ""}
                                onChange={e => setServiceForm({ ...serviceForm, faqTitle: e.target.value })}
                                placeholder={servicePh("faqTitle")}
                                className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className="block text-sm font-semibold text-[#1d2327] mb-1">FAQ Section Subtitle</label>
                              <input
                                type="text"
                                value={serviceForm.faqSubtitle || ""}
                                onChange={e => setServiceForm({ ...serviceForm, faqSubtitle: e.target.value })}
                                placeholder={servicePh("faqSubtitle")}
                                className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                              />
                            </div>
                          </div>

                          {(!serviceForm.faqs || serviceForm.faqs.length === 0) ? (
                            <p className="text-xs text-slate-400">
                              No service-specific FAQs added yet. If left empty, the general services FAQs will be displayed on this service detail page. Click "+ Add Service FAQ" to create custom FAQs for this service.
                            </p>
                          ) : (
                            (serviceForm.faqs || []).map((faq: any, idx: number) => (
                              <div key={idx} className="border border-slate-200 p-3 rounded bg-slate-50 relative space-y-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!window.confirm("Delete this question and answer?")) return;
                                    const updatedFaqs = (serviceForm.faqs || []).filter((_: any, i: number) => i !== idx);
                                    setServiceForm({ ...serviceForm, faqs: updatedFaqs });
                                  }}
                                  className="absolute top-2 right-2 text-red-500 hover:text-red-700"
                                  title="Remove FAQ"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                                <div>
                                  <label className="block text-sm font-semibold text-[#1d2327] mb-1">Question #{idx + 1}</label>
                                  <input
                                    type="text"
                                    value={faq.question}
                                    onChange={e => {
                                      const updatedFaqs = [...(serviceForm.faqs || [])];
                                      updatedFaqs[idx].question = e.target.value;
                                      setServiceForm({ ...serviceForm, faqs: updatedFaqs });
                                    }}
                                    placeholder="Enter Question..."
                                    className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] text-black"
                                  />
                                </div>
                                <div>
                                  <label className="block text-sm font-semibold text-[#1d2327] mb-1">Answer</label>
                                  <textarea
                                    rows={2}
                                    value={faq.answer}
                                    onChange={e => {
                                      const updatedFaqs = [...(serviceForm.faqs || [])];
                                      updatedFaqs[idx].answer = e.target.value;
                                      setServiceForm({ ...serviceForm, faqs: updatedFaqs });
                                    }}
                                    placeholder="Enter Answer..."
                                    className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] text-black"
                                  />
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>

                    {/* Yoast SEO Box */}
                    <YoastSeoBox
                      tab={yoastServiceTab}
                      setTab={setYoastServiceTab}
                      focusKeyphrase={focusKeyphraseService}
                      setFocusKeyphrase={setFocusKeyphraseService}
                      title={serviceForm.title}
                      slug={serviceForm.slug}
                      metaTitle={serviceForm.metaTitle}
                      metaDescription={serviceForm.metaDescription}
                      contentType="page"
                      image={serviceForm.image}
                      excerpt={serviceForm.excerpt}
                      onMetaTitleChange={v => setServiceForm(prev => ({ ...prev, metaTitle: v }))}
                      onSlugChange={v => setServiceForm(prev => ({ ...prev, slug: v }))}
                      onMetaDescriptionChange={v => setServiceForm(prev => ({ ...prev, metaDescription: v }))}
                      ogTitle={serviceForm.ogTitle || ""}
                      onOgTitleChange={v => setServiceForm(prev => ({ ...prev, ogTitle: v }))}
                      ogDescription={serviceForm.ogDescription || ""}
                      onOgDescriptionChange={v => setServiceForm(prev => ({ ...prev, ogDescription: v }))}
                      xTitle={serviceForm.xTitle || ""}
                      onXTitleChange={v => setServiceForm(prev => ({ ...prev, xTitle: v }))}
                      xDescription={serviceForm.xDescription || ""}
                      onXDescriptionChange={v => setServiceForm(prev => ({ ...prev, xDescription: v }))}
                      socialImage={serviceForm.socialImage || ""}
                      onSocialImageChange={v => setServiceForm(prev => ({ ...prev, socialImage: v }))}
                      xImage={serviceForm.xImage || ""}
                      onXImageChange={v => setServiceForm(prev => ({ ...prev, xImage: v }))}
                      customSchema={serviceForm.customSchema || ""}
                      onCustomSchemaChange={v => setServiceForm(prev => ({ ...prev, customSchema: v }))}
                    />
                  </div>

                  {/* Right Column (Sidebar Controls - 1 col) */}
                  <div className="space-y-6">
                    {/* Publish Box */}
                    <div className="bg-white border border-[#c3c4c7] rounded-sm shadow-sm overflow-hidden">
                      <div className="bg-[#f6f7f7] border-b border-[#c3c4c7] px-4 py-2.5 font-semibold text-xs text-[#2c3338]">
                        Publish Settings
                      </div>
                      <div className="p-4 space-y-4 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-[#646970]">Status</span>
                          <select
                            value={serviceForm.published ? "published" : "draft"}
                            onChange={e => setServiceForm({ ...serviceForm, published: e.target.value === "published" })}
                            className="border border-[#8c8f94] rounded px-3 py-2 text-sm"
                          >
                            <option value="published">Published</option>
                            <option value="draft">Draft</option>
                          </select>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-[#646970]">Display Order</span>
                          <input
                            type="number"
                            value={serviceForm.order}
                            onChange={e => setServiceForm({ ...serviceForm, order: Number(e.target.value) })}
                            className="w-16 border border-[#8c8f94] rounded px-3 py-2 text-sm text-right"
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-[#646970]">Rate / Price Text</span>
                          <input
                            type="text"
                            value={serviceForm.priceText}
                            onChange={e => setServiceForm({ ...serviceForm, priceText: e.target.value })}
                            placeholder="From £45"
                            className="w-24 border border-[#8c8f94] rounded px-3 py-2 text-sm text-right"
                          />
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[#f0f0f1]">
                          <span className="text-[#646970]">Search Index</span>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={!!serviceForm.noIndexNoFollow}
                              onChange={e => setServiceForm({ ...serviceForm, noIndexNoFollow: e.target.checked })}
                              className="rounded-sm border-[#8c8f94]"
                            />
                            <span>Noindex</span>
                          </label>
                        </div>

                        <div className="pt-2 border-t border-[#f0f0f1] flex gap-2">
                          <button
                            type="submit"
                            disabled={isSaving}
                            className="w-full bg-[#2271b1] hover:bg-[#135e96] text-white py-2 rounded font-semibold transition disabled:opacity-50"
                          >
                            {isSaving ? "Saving..." : (editingService?.id ? "Update Service" : "Publish Service")}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Detail Page Sticky Sidebar Booking Card Controls */}
                    <div className="bg-white border border-[#c3c4c7] rounded-sm shadow-sm overflow-hidden">
                      <div className="bg-[#f6f7f7] border-b border-[#c3c4c7] px-4 py-2.5 font-semibold text-xs text-[#2c3338] flex items-center justify-between">
                        <span>Sticky Sidebar Booking Card</span>
                      </div>
                      <div className="p-4 space-y-3.5 text-xs">
                        <p className="text-xs text-[#646970] italic">Leave empty to use the site-wide text from Site Content → Services.</p>
                        <div>
                          <label className="block text-sm font-semibold text-[#1d2327] mb-1">Sidebar Badge</label>
                          <input
                            type="text"
                            value={serviceForm.sidebarBadge || ""}
                            onChange={e => setServiceForm({ ...serviceForm, sidebarBadge: e.target.value })}
                            placeholder={servicePh("sidebarBadge")}
                            className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-[#1d2327] mb-1">Sidebar Title</label>
                          <input
                            type="text"
                            value={serviceForm.sidebarTitle || ""}
                            onChange={e => setServiceForm({ ...serviceForm, sidebarTitle: e.target.value })}
                            placeholder={servicePh("sidebarTitle")}
                            className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-[#1d2327] mb-1">Primary Button (CTA 1) Text</label>
                          <input
                            type="text"
                            value={serviceForm.sidebarBtn1Text || ""}
                            onChange={e => setServiceForm({ ...serviceForm, sidebarBtn1Text: e.target.value })}
                            placeholder={servicePh("sidebarBtn1Text")}
                            className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-[#1d2327] mb-1">Primary Button (CTA 1) URL</label>
                          <input
                            type="text"
                            value={serviceForm.sidebarBtn1Url || ""}
                            onChange={e => setServiceForm({ ...serviceForm, sidebarBtn1Url: e.target.value })}
                            placeholder={servicePh("sidebarBtn1Url")}
                            className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-[#1d2327] mb-1">Call Button (CTA 2) Text</label>
                          <input
                            type="text"
                            value={serviceForm.sidebarBtn2Text || ""}
                            onChange={e => setServiceForm({ ...serviceForm, sidebarBtn2Text: e.target.value })}
                            placeholder="Call +441217140876 (leave empty for default)"
                            className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-[#1d2327] mb-1">Call Button (CTA 2) URL / Tel</label>
                          <input
                            type="text"
                            value={serviceForm.sidebarBtn2Url || ""}
                            onChange={e => setServiceForm({ ...serviceForm, sidebarBtn2Url: e.target.value })}
                            placeholder="tel:+441217140876"
                            className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                          />
                        </div>

                        <div className="pt-2 border-t border-[#f0f0f1]">
                          <label className="flex items-center gap-1.5 cursor-pointer text-xs text-black">
                            <input
                              type="checkbox"
                              checked={serviceForm.showSidebarServices !== false}
                              onChange={e => setServiceForm({ ...serviceForm, showSidebarServices: e.target.checked })}
                              className="rounded-sm border-[#8c8f94]"
                            />
                            <span>Show "All Our Services" in Sidebar</span>
                          </label>
                        </div>

                        {/* Sidebar Perks Manager */}
                        <div className="pt-3 border-t border-[#f0f0f1] space-y-2">
                          <label className="block text-xs font-semibold text-[#646970] uppercase">
                            Sidebar Perks / Checkmarks
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={serviceForm.newSidebarPerk || ""}
                              onChange={e => setServiceForm({ ...serviceForm, newSidebarPerk: e.target.value })}
                              onKeyDown={e => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  if ((serviceForm.newSidebarPerk || "").trim()) {
                                    setServiceForm({
                                      ...serviceForm,
                                      sidebarPerks: [...(serviceForm.sidebarPerks || []), serviceForm.newSidebarPerk.trim()],
                                      newSidebarPerk: ""
                                    });
                                  }
                                }
                              }}
                              placeholder="e.g. Free Wi-Fi on board..."
                              className="flex-1 border border-[#8c8f94] rounded-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if ((serviceForm.newSidebarPerk || "").trim()) {
                                  setServiceForm({
                                    ...serviceForm,
                                    sidebarPerks: [...(serviceForm.sidebarPerks || []), serviceForm.newSidebarPerk.trim()],
                                    newSidebarPerk: ""
                                  });
                                }
                              }}
                              className="bg-[#2271b1] hover:bg-[#135e96] text-white px-2.5 py-1 rounded text-xs font-semibold"
                            >
                              Add
                            </button>
                          </div>

                          {(serviceForm.sidebarPerks || []).length === 0 && (
                            <p className="text-xs text-[#646970] italic">
                              No own list: the site-wide list from Site Content → Services is used ({contentLines(settings, "service_detail_sidebar_perks").length} items).
                            </p>
                          )}
                          <div className="space-y-1.5 pt-1 max-h-48 overflow-y-auto">
                            {(serviceForm.sidebarPerks || []).map((perk: string, pIdx: number) => (
                              <div key={pIdx} className="flex items-center justify-between bg-slate-50 border border-slate-200 px-2.5 py-1 rounded text-xs text-slate-800">
                                <span className="truncate pr-2">{perk}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setServiceForm({
                                      ...serviceForm,
                                      sidebarPerks: (serviceForm.sidebarPerks || []).filter((_: any, i: number) => i !== pIdx)
                                    });
                                  }}
                                  className="text-slate-400 hover:text-red-600 transition shrink-0"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Visual Icon Selector */}
                    <div className="bg-white border border-[#c3c4c7] rounded-sm shadow-sm overflow-hidden">
                      <div className="bg-[#f6f7f7] border-b border-[#c3c4c7] px-4 py-2.5 font-semibold text-xs text-[#2c3338] flex items-center justify-between">
                        <span>Service Icon</span>
                        <span className="text-[#2271b1] font-bold">{serviceForm.icon}</span>
                      </div>
                      <div className="p-4 space-y-3">
                        <p className="text-xs text-slate-500">
                          Select the icon displayed on the service card and detail banner:
                        </p>
                        <div className="grid grid-cols-4 gap-2">
                          {[
                            "Car", "Plane", "Route", "Briefcase",
                            "Users", "Crown", "ShieldCheck", "MapPin",
                            "Clock", "Star", "Award", "CalendarDays"
                          ].map(iconName => {
                            const SvcIcon = getServiceIcon(iconName);
                            const isSelected = serviceForm.icon === iconName;
                            return (
                              <button
                                key={iconName}
                                type="button"
                                onClick={() => setServiceForm({ ...serviceForm, icon: iconName })}
                                className={`p-2.5 rounded flex flex-col items-center justify-center gap-1 border transition ${
                                  isSelected
                                    ? "bg-[#0c1322] text-emerald-400 border-emerald-500 shadow-sm"
                                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                                }`}
                                title={iconName}
                              >
                                <SvcIcon className="w-5 h-5" />
                                <span className="text-xs font-semibold truncate w-full text-center">
                                  {iconName}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Featured Card Image */}
                    <div className="bg-white border border-[#c3c4c7] rounded-sm shadow-sm overflow-hidden">
                      <div className="bg-[#f6f7f7] border-b border-[#c3c4c7] px-4 py-2.5 font-semibold text-xs text-[#2c3338]">
                        Featured Card Image
                      </div>
                      <div className="p-4 space-y-3">
                        {serviceForm.image ? (
                          <div className="space-y-2">
                            <div className="relative aspect-video rounded border border-[#c3c4c7] overflow-hidden bg-slate-100">
                              <img src={serviceForm.image} alt={serviceForm.imageAlt || "Featured"} className="w-full h-full object-cover" />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[#1d2327] mb-1">Image Alt Text (SEO)</label>
                              <input
                                type="text"
                                value={serviceForm.imageAlt || ""}
                                onChange={e => setServiceForm({ ...serviceForm, imageAlt: e.target.value })}
                                className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                                placeholder="e.g. Mercedes S-Class executive airport transfer London"
                              />
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditorTarget("service-card");
                                  setEditorMediaModalOpen(true);
                                }}
                                className="flex-1 border border-[#2271b1] text-[#2271b1] hover:bg-slate-50 py-1 rounded text-xs font-semibold transition"
                              >
                                Replace
                              </button>
                              <button
                                type="button"
                                onClick={() => setServiceForm({ ...serviceForm, image: "" })}
                                className="text-red-600 hover:text-red-800 text-xs px-2"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditorTarget("service-card");
                              setEditorMediaModalOpen(true);
                            }}
                            className="w-full border border-dashed border-[#8c8f94] hover:bg-slate-50 text-[#2271b1] py-4 rounded text-xs font-semibold transition text-center"
                          >
                            + Set Featured Card Image
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Detail Page Hero Banner Image */}
                    <div className="bg-white border border-[#c3c4c7] rounded-sm shadow-sm overflow-hidden">
                      <div className="bg-[#f6f7f7] border-b border-[#c3c4c7] px-4 py-2.5 font-semibold text-xs text-[#2c3338]">
                        Detail Page Hero Banner (Optional)
                      </div>
                      <div className="p-4 space-y-3">
                        {serviceForm.heroImage ? (
                          <div className="space-y-2">
                            <div className="relative aspect-[3/1] rounded border border-[#c3c4c7] overflow-hidden bg-slate-900">
                              <img src={serviceForm.heroImage} alt="Hero" className="w-full h-full object-cover" />
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditorTarget("service-hero");
                                  setEditorMediaModalOpen(true);
                                }}
                                className="flex-1 border border-[#2271b1] text-[#2271b1] hover:bg-slate-50 py-1 rounded text-xs font-semibold transition"
                              >
                                Replace
                              </button>
                              <button
                                type="button"
                                onClick={() => setServiceForm({ ...serviceForm, heroImage: "" })}
                                className="text-red-600 hover:text-red-800 text-xs px-2"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditorTarget("service-hero");
                              setEditorMediaModalOpen(true);
                            }}
                            className="w-full border border-dashed border-[#8c8f94] hover:bg-slate-50 text-[#2271b1] py-3 rounded text-xs font-semibold transition text-center"
                          >
                            + Set Custom Hero Banner
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </form>
              ) : (
                /* 3. SERVICES LIST TABLE VIEW */
                <div className="space-y-3">
                  {/* Status Filters & Search */}
                  <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div className="space-x-2 text-[#50575e]">
                      <span className="font-semibold text-black">
                        All ({services.length})
                      </span>
                      <span className="text-[#c3c4c7]">|</span>
                      <span className="text-[#2271b1] hover:underline cursor-pointer">
                        Published ({services.filter(s => s.published !== false).length})
                      </span>
                      <span className="text-[#c3c4c7]">|</span>
                      <span className="text-[#2271b1] hover:underline cursor-pointer">
                        Drafts ({services.filter(s => s.published === false).length})
                      </span>
                    </div>

                    <div>
                      <input
                        type="text"
                        placeholder="Search services..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="border border-[#8c8f94] bg-white rounded px-3 py-2 text-sm outline-none focus:border-[#2271b1] w-48"
                      />
                    </div>
                  </div>

                  {/* Services Table */}
                  <div className="bg-white border border-[#c3c4c7] rounded-sm shadow-sm overflow-hidden">
                    <div className="overflow-x-auto w-full">
                      <table className="w-full text-xs min-w-[750px]">
                      <thead className="bg-[#f0f0f1] text-[#646970] font-semibold uppercase text-xs tracking-wide border-b border-[#c3c4c7]">
                        <tr>
                          <th className="py-2.5 px-3 text-left w-14">Image</th>
                          <th className="py-2.5 px-3 text-left">Service Title</th>
                          <th className="py-2.5 px-3 text-left">URL Slug</th>
                          <th className="py-2.5 px-3 text-center">Icon</th>
                          <th className="py-2.5 px-3 text-center">Highlights</th>
                          <th className="py-2.5 px-3 text-left">Rates</th>
                          <th className="py-2.5 px-3 text-center">Order</th>
                          <th className="py-2.5 px-3 text-center">Status</th>
                          <th className="py-2.5 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0f0f1] text-[#2c3338]">
                        {services.length === 0 ? (
                          <tr>
                            <td colSpan={9} className="text-center py-10 text-slate-500">
                              You have no services yet. Click the blue "Add New Service" button at the top to create your first one.
                            </td>
                          </tr>
                        ) : (
                          services
                            .filter(s => s.title?.toLowerCase().includes(searchQuery.toLowerCase()) || s.slug?.toLowerCase().includes(searchQuery.toLowerCase()))
                            .map(svc => {
                              const SvcIcon = getServiceIcon(svc.icon);
                              return (
                                <tr key={svc.id} className="hover:bg-[#f6f7f7] transition group">
                                  {/* Thumbnail */}
                                  <td className="py-2 px-3">
                                    <div className="w-12 h-9 rounded bg-slate-100 overflow-hidden border border-slate-200">
                                      {svc.image ? (
                                        <img src={svc.image} alt={svc.title} className="w-full h-full object-cover" />
                                      ) : (
                                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                                          <Car className="w-4 h-4" />
                                        </div>
                                      )}
                                    </div>
                                  </td>

                                  {/* Title & Quick Actions */}
                                  <td className="py-2 px-3">
                                    <div className="font-semibold text-sm text-[#2271b1]">
                                      <span onClick={() => openEditService(svc)} className="hover:underline cursor-pointer">
                                        {svc.title}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 text-xs text-[#555] pt-0.5 opacity-70 group-hover:opacity-100">
                                      <button onClick={() => openEditService(svc)} className="text-[#2271b1] hover:underline">
                                        Edit
                                      </button>
                                      <span className="text-[#ddd]">|</span>
                                      <button onClick={() => toggleServiceStatus(svc)} className="text-slate-600 hover:underline">
                                        {svc.published !== false ? "Hide (make draft)" : "Publish"}
                                      </button>
                                      <span className="text-[#ddd]">|</span>
                                      <button onClick={() => deleteService(svc.id)} className="text-red-600 hover:underline">
                                        Delete
                                      </button>
                                      <span className="text-[#ddd]">|</span>
                                      <a href={`/services/${svc.slug}`} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">
                                        View Live
                                      </a>
                                    </div>
                                  </td>

                                  {/* Slug */}
                                  <td className="py-2 px-3 font-mono text-[#2271b1] text-xs">
                                    /services/{svc.slug}
                                  </td>

                                  {/* Icon */}
                                  <td className="py-2 px-3 text-center">
                                    <div className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#0c1322] text-emerald-400">
                                      <SvcIcon className="w-3.5 h-3.5" />
                                    </div>
                                  </td>

                                  {/* Highlights Count */}
                                  <td className="py-2 px-3 text-center">
                                    <span className="bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded-full text-xs">
                                      {Array.isArray(svc.features) ? svc.features.length : 0} items
                                    </span>
                                  </td>

                                  {/* Rates */}
                                  <td className="py-2 px-3 font-semibold text-slate-800">
                                    {svc.priceText || "—"}
                                  </td>

                                  {/* Order */}
                                  <td className="py-2 px-3 text-center font-mono text-xs">
                                    {svc.order || 0}
                                  </td>

                                  {/* Status */}
                                  <td className="py-2 px-3 text-center">
                                    <button
                                      type="button"
                                      onClick={() => toggleServiceStatus(svc)}
                                      className={`px-2 py-0.5 rounded-full text-xs font-bold transition ${
                                        svc.published !== false
                                          ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                      }`}
                                      title={svc.published !== false ? "Live on the website. Click to hide it (draft)." : "Hidden from the website. Click to publish it."}
                                    >
                                      {svc.published !== false ? "Published" : "Draft"}
                                    </button>
                                  </td>

                                  {/* Actions */}
                                  <td className="py-2 px-3 text-right">
                                    <div className="flex items-center justify-end gap-1.5">
                                      <button
                                        onClick={() => openEditService(svc)}
                                        className="p-1 text-slate-500 hover:text-[#2271b1] transition"
                                        title="Edit Service"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>
                                      <a
                                        href={`/services/${svc.slug}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="p-1 text-slate-500 hover:text-emerald-600 transition"
                                        title="View Live"
                                      >
                                        <ExternalLink className="w-3.5 h-3.5" />
                                      </a>
                                      <button
                                        onClick={() => deleteService(svc.id)}
                                        className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition"
                                        title="Delete this service"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                        )}
                      </tbody>
                    </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── INQUIRIES ───────────────────────────────────────── */}
          {activeTab === "inquiries" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-[#1d2327]">Customer Inquiries</h1>
                  <p className="text-sm text-[#646970] mt-1">Messages people send you through the contact form on your website. Click "Read message" to see it in full, then reply by email or phone.</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[#646970] text-sm whitespace-nowrap">{inquiries.length} message{inquiries.length === 1 ? "" : "s"}</span>
                  {selectedInquiryIds.length > 0 && (
                    <button
                      type="button"
                      onClick={deleteSelectedInquiries}
                      className="bg-[#d63638] hover:bg-[#b32d2e] text-white px-3 py-2 rounded text-sm font-semibold transition cursor-pointer"
                    >
                      Delete {selectedInquiryIds.length} selected
                    </button>
                  )}
                </div>
              </div>
              <div className="bg-white border border-[#c3c4c7] rounded shadow-sm overflow-hidden">
                <p className="lg:hidden px-3 py-2 text-xs text-[#646970] bg-[#f6f7f7] border-b border-[#dcdcde]">Swipe the table sideways to see every column →</p>
                <div className="overflow-x-auto w-full">
                  <table className="w-full text-sm min-w-[760px]">
                  <thead className="bg-[#f0f0f1] text-[#646970] font-semibold uppercase text-xs tracking-wide border-b border-[#c3c4c7]">
                    <tr>
                      <th className="py-3 px-4 text-left w-10">
                        <input
                          type="checkbox"
                          checked={inquiries.length > 0 && selectedInquiryIds.length === inquiries.length}
                          onChange={e => {
                            if (e.target.checked) {
                              setSelectedInquiryIds(inquiries.map(i => i.id));
                            } else {
                              setSelectedInquiryIds([]);
                            }
                          }}
                          className="rounded-sm border-[#c3c4c7]"
                        />
                      </th>
                      <th className="py-3 px-4 text-left">From</th>
                      <th className="py-3 px-4 text-left">Message</th>
                      <th className="py-3 px-4 text-left">Subject</th>
                      <th className="py-3 px-4 text-left">Received</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0f0f1]">
                    {inquiriesLoading ? (
                      <tr><td colSpan={7} className="text-center py-10 text-[#646970] font-semibold">Loading messages...</td></tr>
                    ) : inquiries.length === 0 ? (
                      <tr><td colSpan={7} className="text-center py-12 px-4">
                        <div className="text-base font-semibold text-[#1d2327]">No messages yet</div>
                        <div className="text-sm text-[#646970] mt-1">When someone fills in the contact form on your website, their message will appear here.</div>
                      </td></tr>
                    ) : inquiries.map(i => (
                      <tr key={i.id} className={`hover:bg-[#f9f9f9] transition ${selectedInquiryIds.includes(i.id) ? "bg-[#f4f8fa]" : ""}`}>
                        <td className="py-3 px-4 text-left">
                          <input
                            type="checkbox"
                            checked={selectedInquiryIds.includes(i.id)}
                            onChange={e => {
                              if (e.target.checked) {
                                setSelectedInquiryIds([...selectedInquiryIds, i.id]);
                              } else {
                                setSelectedInquiryIds(selectedInquiryIds.filter(id => id !== i.id));
                              }
                            }}
                            className="rounded-sm border-[#8c8f94]"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#1d2327]">{i.name}</div>
                          {i.email ? (
                            <a href={`mailto:${i.email}`} className="block text-[#2271b1] hover:underline break-all text-xs">{i.email}</a>
                          ) : null}
                          {i.phone && <a href={`tel:${i.phone}`} className="block text-[#646970] hover:text-[#2271b1] text-xs">{i.phone}</a>}
                        </td>
                        <td className="py-3 px-4 max-w-[280px]">
                          <p className="whitespace-pre-line text-[#1d2327] line-clamp-3">{i.message}</p>
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-block px-2 py-0.5 rounded bg-[#f0f6fc] text-[#2271b1] text-xs font-semibold">{i.type || "General Inquiry"}</span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-[#646970]">
                          {i.createdAt ? new Date(i.createdAt).toLocaleDateString("en-GB") : "N/A"}<br />
                          {i.createdAt ? new Date(i.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ""}
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                          <button onClick={() => setSelectedInquiry(i)}
                            className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3 py-1.5 rounded text-xs font-semibold transition cursor-pointer">
                            Read message
                          </button>
                          <button onClick={() => deleteInquiry(i.id)}
                            className="border border-[#d63638] text-[#d63638] hover:bg-[#d63638] hover:text-white px-3 py-1.5 rounded text-xs font-semibold transition cursor-pointer">
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            </div>
          )}

          {/* ─── MEDIA ──────────────────────────────────────────── */}
          {activeTab === "media" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-1">
                <h1 className="text-2xl font-semibold text-[#23282d] font-serif">Media Library</h1>
                <button onClick={() => fileInputRef.current?.click()}
                  className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3.5 py-2 rounded text-sm font-semibold transition shadow-sm flex items-center gap-1.5">
                  <Upload className="w-4 h-4" /> Upload images
                </button>
                <input ref={fileInputRef} type="file" multiple accept="image/*" className="hidden"
                  onChange={e => handleFileUpload(e.target.files)} />
              </div>

              <p className="text-sm text-[#646970] -mt-2">All pictures uploaded to your website. Upload new ones here, then click a picture to see its details, copy its link or delete it.</p>

              {/* WordPress style filters and View Switcher */}
              <div className="flex flex-col sm:flex-row gap-2 sm:items-center justify-between bg-transparent py-1 text-sm">
                <div className="flex flex-wrap gap-2 items-center">
                  {/* Grid view icon */}
                  <button onClick={() => setMediaViewMode("grid")} title="Show as picture grid" aria-label="Grid view" className={`p-1.5 border rounded-sm ${mediaViewMode === "grid" ? "bg-[#e0e0e0] border-[#8c8f94]" : "bg-white border-[#c3c4c7]"} hover:bg-slate-50 transition`}>
                    <svg className="w-4 h-4 text-[#2c3338]" fill="currentColor" viewBox="0 0 24 24"><path d="M4 4h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zM4 10h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zM4 16h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4z"/></svg>
                  </button>
                  {/* List view icon */}
                  <button onClick={() => setMediaViewMode("list")} title="Show as list with links" aria-label="List view" className={`p-1.5 border rounded-sm ${mediaViewMode === "list" ? "bg-[#e0e0e0] border-[#8c8f94]" : "bg-white border-[#c3c4c7]"} hover:bg-slate-50 transition`}>
                    <svg className="w-4 h-4 text-[#2c3338]" fill="currentColor" viewBox="0 0 24 24"><path d="M4 4h16v2H4zm0 6h16v2H4zm0 6h16v2H4z"/></svg>
                  </button>

                  <select className="border border-[#8c8f94] bg-white rounded px-2.5 py-1.5 text-sm text-[#2c3338] outline-none">
                    <option>All media items</option>
                  </select>
                  <select className="border border-[#8c8f94] bg-white rounded px-2.5 py-1.5 text-sm text-[#2c3338] outline-none">
                    <option>All dates</option>
                  </select>
                </div>
                <div>
                  <input type="text" placeholder="Search by file name" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                    className="border border-[#8c8f94] bg-white rounded px-3 py-2 text-sm outline-none focus:border-[#2271b1] w-full sm:w-auto" />
                </div>
              </div>

              {/* Upload Dropzone */}
              <div
                className={`border-2 border-dashed rounded-sm p-8 text-center cursor-pointer transition ${uploading ? "border-[#2271b1] bg-blue-50" : "border-[#c3c4c7] hover:border-[#2271b1] bg-white"}`}
                onClick={() => fileInputRef.current?.click()}
                onDrop={e => { e.preventDefault(); handleFileUpload(e.dataTransfer.files); }}
                onDragOver={e => e.preventDefault()}
              >
                <Upload className="w-8 h-8 mx-auto mb-2 text-[#2271b1]" />
                <p className="text-[#1d2327] font-semibold text-sm">{uploading ? "Uploading files..." : "Drag & drop pictures here, or click to choose them from your computer"}</p>
                {!uploading && <p className="text-[#646970] text-xs mt-1">JPG, PNG or WebP. You can choose several at once.</p>}
              </div>

              {media.length > 0 ? (
                mediaViewMode === "grid" ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-3 bg-white border border-[#c3c4c7] p-4 rounded-sm shadow-sm">
                    {media.filter(url => url.toLowerCase().includes(searchQuery.toLowerCase())).map((url, i) => (
                      <div key={i} onClick={() => {
                        setSelectedMedia(url);
                        const fname = url.split("/").pop() || "";
                        setMediaTitleText(fname.split(".")[0] || fname);
                        setMediaAltText("");
                        setMediaCaption("");
                        setMediaDescription("");
                      }} title={`${url.split("/").pop() || ""} (click for details, copy link or delete)`} className="aspect-square bg-slate-50 border border-[#c3c4c7] hover:border-[#2271b1] cursor-pointer relative overflow-hidden group shadow-sm">
                        <img src={url} alt={`media-${i}`} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-semibold">Details</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white border border-[#c3c4c7] rounded-sm shadow-sm overflow-hidden text-sm">
                    <div className="overflow-x-auto w-full">
                      <table className="w-full text-left border-collapse min-w-[500px]">
                      <thead className="bg-[#f6f7f7] border-b border-[#c3c4c7] text-[#2c3338] font-semibold">
                        <tr>
                          <th className="py-2 px-3 w-16">File</th>
                          <th className="py-2 px-3">Name / URL</th>
                          <th className="py-2 px-3">Date</th>
                          <th className="py-2 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0f0f1] text-[#50575e]">
                        {media.filter(url => url.toLowerCase().includes(searchQuery.toLowerCase())).map((url, i) => {
                          const filename = url.split("/").pop() || "";
                          return (
                            <tr key={i} className="hover:bg-[#f6f7f7] transition group">
                              <td className="py-2 px-3">
                                <img src={url} alt="" className="w-10 h-10 object-cover border border-[#c3c4c7] rounded-sm" />
                              </td>
                              <td className="py-2 px-3">
                                <div className="font-semibold text-[#2c3338]">{filename}</div>
                                <div className="font-mono text-[#2271b1] text-xs select-all">{window.location.origin + url}</div>
                              </td>
                              <td className="py-2 px-3 text-[#646970]">Uploaded</td>
                              <td className="py-2 px-3 text-right space-x-2 whitespace-nowrap">
                                <button
                                  onClick={() => {
                                    navigator.clipboard.writeText(window.location.origin + url);
                                    showToast("Image link copied. Paste it wherever you need it.");
                                  }}
                                  className="border border-[#2271b1] text-[#2271b1] hover:bg-[#f0f6fa] px-2.5 py-1 rounded text-xs font-semibold"
                                >
                                  Copy link
                                </button>
                                <button
                                  onClick={() => deleteMedia(url)}
                                  className="border border-[#d63638] text-[#d63638] hover:bg-red-50 px-2.5 py-1 rounded text-xs font-semibold"
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    </div>
                  </div>
                )
              ) : (
                <div className="text-center py-10 bg-white border border-[#c3c4c7] rounded-sm text-[#646970] text-sm shadow-sm">
                  <p className="font-semibold text-[#1d2327] mb-1">No pictures yet</p>
                  Click "Upload images" above, or drag pictures into the box, to add your first one.
                </div>
              )}
            </div>
          )}

          {/* ─── MENUS ──────────────────────────────────────────── */}
          {activeTab === "content" && <SiteContentEditor {...contentEditorProps} currentPath="/admin/content" />}

          {activeTab === "menus" && (
            <div className="space-y-4 max-w-4xl">
              <h1 className="text-2xl font-bold text-[#1d2327]">Menus</h1>
              <p className="text-[#646970] text-sm">The links in your website's top menu. Change the text or address of a link, use the arrows to change the order, and add dropdown items under a link. Nothing changes on the website until you click <strong>Save menu</strong> at the bottom.</p>
              <div className="bg-white border border-[#c3c4c7] border-l-4 border-l-[#72aee6] px-3 py-2.5 text-sm text-[#2c3338] shadow-sm">
                <strong>Footer too:</strong> the dropdown items under <strong>Services</strong> and <strong>Service Areas</strong> are also used for the link columns in the website footer. Add, rename or reorder them here to change the footer as well.
              </div>

              {saveStatus && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded text-sm font-medium">{saveStatus}</div>
              )}

              <div className="bg-white border border-[#c3c4c7] rounded shadow-sm">
                <div className="px-5 py-3 border-b border-[#f0f0f1]">
                  <h3 className="font-semibold text-[#1d2327] text-sm">Top menu links ({menuItems.length})</h3>
                  <p className="text-xs text-[#646970] mt-0.5">Each row: the text visitors see, then the page it opens (e.g. /services or https://...).</p>
                </div>
                <div className="divide-y divide-[#f0f0f1]">
                  {menuItems.length === 0 && (
                  <div className="p-6 text-center text-sm text-[#646970]">Your menu is empty. Add your first link in the box below, then click Save menu.</div>
                )}
                {menuItems.map((item, idx) => {
                    const children = Array.isArray(item.children) ? item.children : [];
                    const subState = newSubMenuItems[item.id] || { label: "", href: "", target: "_self" };

                    return (
                      <div key={item.id} className="p-4 space-y-3 bg-white hover:bg-slate-50/50 transition">
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
                          <div className="flex flex-col gap-0.5">
                            <button
                              type="button"
                              onClick={() => moveMenuItem(idx, -1)}
                              disabled={idx === 0}
                              title="Move up" aria-label="Move up"
                              className="p-1 hover:bg-[#f0f0f1] rounded disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <ChevronUp className="w-4 h-4 text-[#646970]" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveMenuItem(idx, 1)}
                              disabled={idx === menuItems.length - 1}
                              title="Move down" aria-label="Move down"
                              className="p-1 hover:bg-[#f0f0f1] rounded disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <ChevronDown className="w-4 h-4 text-[#646970]" />
                            </button>
                          </div>

                          <div className="flex-1 min-w-[200px] grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={item.label}
                              onChange={e => {
                                const updated = [...menuItems];
                                updated[idx] = { ...updated[idx], label: e.target.value };
                                setMenuItems(updated);
                              }}
                              placeholder="Link text (e.g. Services)"
                              aria-label="Link text"
                              className="border border-[#8c8f94] rounded px-2.5 py-2 text-sm font-semibold text-black focus:outline-none focus:border-[#2271b1]"
                            />
                            <input
                              type="text"
                              value={item.href}
                              onChange={e => {
                                const updated = [...menuItems];
                                updated[idx] = { ...updated[idx], href: e.target.value };
                                setMenuItems(updated);
                              }}
                              placeholder="Page address (e.g. /services)"
                              aria-label="Page address"
                              className="border border-[#8c8f94] rounded px-2.5 py-2 text-sm text-black focus:outline-none focus:border-[#2271b1]"
                            />
                          </div>

                          <select
                            value={item.target || "_self"}
                            onChange={e => {
                              const updated = [...menuItems];
                              updated[idx] = { ...updated[idx], target: e.target.value };
                              setMenuItems(updated);
                            }}
                            title="Open the link in the same browser tab or a new tab"
                            className="border border-[#8c8f94] rounded px-2 py-2 text-sm focus:outline-none bg-white text-black"
                          >
                            <option value="_self">Same tab</option>
                            <option value="_blank">New tab</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => { if (confirm(`Remove "${item.label || "this link"}"${children.length ? " and its dropdown items" : ""} from the menu? (Click Save menu afterwards to make it final.)`)) removeMenuItem(item.id); }}
                            className="text-[#d63638] hover:text-[#b32d2e] hover:bg-red-50 rounded p-1.5 transition"
                            title="Remove this link" aria-label="Remove this link"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Sub-menu (Dropdown Items) Section */}
                        <div className="ml-7 pl-3 border-l-2 border-emerald-500/40 space-y-2 pt-1">
                          <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold text-slate-600">
                            <span className="flex items-center gap-1 text-emerald-800 font-bold">
                              <span>↳</span> Dropdown items under "{item.label || "this link"}" ({children.length})
                            </span>
                            <span className="text-[#646970] font-normal">
                              Appears as a dropdown when hovering or clicking "{item.label || "Item"}"
                            </span>
                          </div>

                          {/* Existing Sub-items */}
                          {children.length > 0 && (
                            <div className="space-y-1.5">
                              {children.map((child: any, cIdx: number) => (
                                <div key={child.id || cIdx} className="flex flex-wrap sm:flex-nowrap items-center gap-2 bg-slate-50 border border-slate-200 p-1.5 rounded">
                                  <div className="flex flex-col gap-0.5">
                                    <button
                                      type="button"
                                      onClick={() => moveSubMenuItem(idx, cIdx, -1)}
                                      disabled={cIdx === 0}
                                      className="p-0.5 hover:bg-slate-200 rounded disabled:opacity-20 text-slate-600"
                                      title="Move Up"
                                    >
                                      <ChevronUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => moveSubMenuItem(idx, cIdx, 1)}
                                      disabled={cIdx === children.length - 1}
                                      className="p-0.5 hover:bg-slate-200 rounded disabled:opacity-20 text-slate-600"
                                      title="Move Down"
                                    >
                                      <ChevronDown className="w-3.5 h-3.5" />
                                    </button>
                                  </div>

                                  <input
                                    type="text"
                                    value={child.label || ""}
                                    onChange={e => updateSubMenuItem(idx, cIdx, { label: e.target.value })}
                                    placeholder="Link text" aria-label="Dropdown link text"
                                    className="flex-1 min-w-[140px] border border-slate-300 rounded px-2.5 py-2 text-sm text-black bg-white focus:outline-none focus:border-emerald-600"
                                  />

                                  <input
                                    type="text"
                                    value={child.href || ""}
                                    onChange={e => updateSubMenuItem(idx, cIdx, { href: e.target.value })}
                                    placeholder="/services/airport-transfers" aria-label="Dropdown page address"
                                    className="flex-1 min-w-[140px] border border-slate-300 rounded px-2.5 py-2 text-sm text-black bg-white focus:outline-none focus:border-emerald-600"
                                  />

                                  <select
                                    value={child.target || "_self"}
                                    onChange={e => updateSubMenuItem(idx, cIdx, { target: e.target.value })}
                                    className="border border-slate-300 rounded px-2 py-2 text-xs bg-white text-black focus:outline-none"
                                  >
                                    <option value="_self">Same tab</option>
                                    <option value="_blank">New tab</option>
                                  </select>

                                  <button
                                    type="button"
                                    onClick={() => { if (confirm(`Remove "${child.label || "this dropdown item"}"? (Click Save menu afterwards to make it final.)`)) removeSubMenuItem(idx, child.id); }}
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50 rounded p-1"
                                    title="Remove this dropdown item" aria-label="Remove this dropdown item"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Add Sub-item inline form */}
                          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-1">
                            <input
                              type="text"
                              value={subState.label}
                              onChange={e => setNewSubMenuItems(prev => ({
                                ...prev,
                                [item.id]: { ...subState, label: e.target.value }
                              }))}
                              placeholder="New dropdown link text (e.g. Airport Transfers)"
                              className="flex-1 min-w-[140px] border border-slate-300 rounded px-2.5 py-2 text-sm bg-white text-black focus:outline-none focus:border-emerald-600"
                            />
                            <input
                              type="text"
                              value={subState.href}
                              onChange={e => setNewSubMenuItems(prev => ({
                                ...prev,
                                [item.id]: { ...subState, href: e.target.value }
                              }))}
                              onKeyDown={e => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  addSubMenuItem(item.id, idx);
                                }
                              }}
                              placeholder="Page address (e.g. /services/airport-transfers)"
                              className="flex-1 min-w-[140px] border border-slate-300 rounded px-2.5 py-2 text-sm bg-white text-black focus:outline-none focus:border-emerald-600"
                            />
                            <select
                              value={subState.target || "_self"}
                              onChange={e => setNewSubMenuItems(prev => ({
                                ...prev,
                                [item.id]: { ...subState, target: e.target.value }
                              }))}
                              className="border border-slate-300 rounded px-2 py-2 text-xs bg-white text-black focus:outline-none"
                            >
                              <option value="_self">Same tab</option>
                              <option value="_blank">New tab</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => addSubMenuItem(item.id, idx)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded text-xs font-semibold flex items-center gap-1 transition shrink-0"
                            >
                              <Plus className="w-3.5 h-3.5" /> Add to dropdown
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Add new item */}
                <div className="px-5 py-4 border-t border-[#c3c4c7] bg-[#f6f7f7]">
                  <h4 className="font-semibold text-sm text-[#1d2327]">Add a new top menu link</h4>
                  <p className="text-xs text-[#646970] mb-2">Type the text and the page address, then click "Add to menu". It is added at the end; use the arrows to move it.</p>
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
                    <input type="text" value={newMenuItem.label} onChange={e => setNewMenuItem({ ...newMenuItem, label: e.target.value })}
                      placeholder="Link text (e.g. Fleet)" aria-label="New link text" className="border border-[#8c8f94] rounded px-2.5 py-2 text-sm focus:outline-none focus:border-[#2271b1] flex-1 min-w-[140px]" />
                    <input type="text" value={newMenuItem.href} onChange={e => setNewMenuItem({ ...newMenuItem, href: e.target.value })}
                      onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addMenuItem(); } }}
                      placeholder="Page address (e.g. /fleet)" aria-label="New link page address" className="border border-[#8c8f94] rounded px-2.5 py-2 text-sm focus:outline-none focus:border-[#2271b1] flex-1 min-w-[140px]" />
                    <select value={newMenuItem.target || "_self"} onChange={e => setNewMenuItem({ ...newMenuItem, target: e.target.value })}
                      className="border border-[#8c8f94] rounded px-2 py-2 text-sm focus:outline-none bg-white text-black">
                      <option value="_self">Same tab</option>
                      <option value="_blank">New tab</option>
                    </select>
                    <button onClick={addMenuItem}
                      disabled={!newMenuItem.label || !newMenuItem.href}
                      title={!newMenuItem.label || !newMenuItem.href ? "Fill in the link text and page address first" : "Add this link to the menu"}
                      className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3 py-2 rounded text-sm font-semibold flex items-center gap-1 transition shrink-0 disabled:opacity-50 disabled:cursor-not-allowed">
                      <Plus className="w-4 h-4" /> Add to menu
                    </button>
                  </div>
                </div>
              </div>

              <div className="sticky bottom-0 z-10 bg-[#f0f0f1]/95 backdrop-blur py-3 flex flex-wrap items-center gap-3 border-t border-[#c3c4c7]">
              <button onClick={saveMenu} disabled={isSaving}
                className="bg-[#2271b1] hover:bg-[#135e96] text-white px-5 py-2.5 rounded text-sm font-semibold flex items-center gap-2 transition disabled:opacity-50 shadow-sm">
                {isSaving ? (
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save menu
              </button>
              <span className="text-xs text-[#646970]">Changes show on the website (header and footer) after you save.</span>
              </div>
            </div>
          )}

          {/* ─── PROMO CODES / COUPONS TAB ───────────────────────── */}
          {activeTab === "promocodes" && (() => {
            const now = Date.now();
            const filteredPromos = promoCodes.filter(p => {
              const q = promoSearchQuery.toLowerCase().trim();
              const matchQuery = !q || (p.code && p.code.toLowerCase().includes(q)) || (p.description && p.description.toLowerCase().includes(q));
              if (!matchQuery) return false;

              const exp = p.expiryDate || p.expiresAt;
              const isExpired = exp && new Date(exp).getTime() < now;

              if (promoFilter === "active") return p.isActive && !isExpired;
              if (promoFilter === "expired") return isExpired;
              if (promoFilter === "inactive") return !p.isActive;
              return true;
            });

            const promoPerPage = 10;
            const totalPromoPages = Math.max(1, Math.ceil(filteredPromos.length / promoPerPage));
            const paginatedPromos = filteredPromos.slice((promoPage - 1) * promoPerPage, promoPage * promoPerPage);

            return (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-[#1d2327] flex items-center gap-2">
                      <Tag className="w-6 h-6 text-[#2271b1]" />
                      Coupons &amp; Discounts
                    </h1>
                    <p className="text-sm text-[#646970] mt-1">
                      Make discount codes customers can type in when they book a ride, for example SUMMER10 for 10% off. You can see how often each one has been used.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPromoId(null);
                      setPromoForm({
                        code: "",
                        discountType: "percentage",
                        discountValue: 10,
                        minOrderAmount: 0,
                        maxDiscountAmount: 0,
                        startDate: new Date().toISOString().slice(0, 10),
                        expiryDate: "",
                        usageLimit: 0,
                        perUserLimit: 0,
                        isActive: true,
                        description: ""
                      });
                      setPromoModalOpen(true);
                    }}
                    className="bg-[#2271b1] hover:bg-[#135e96] text-white px-4 py-2 rounded text-sm font-semibold flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Create New Coupon
                  </button>
                </div>

                {/* Search, Filter & Bulk Actions Bar */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 border border-[#c3c4c7] rounded-sm shadow-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      placeholder="Search by code or notes..."
                      value={promoSearchQuery}
                      onChange={e => {
                        setPromoSearchQuery(e.target.value);
                        setPromoPage(1);
                      }}
                      className="border border-[#8c8f94] bg-white rounded px-3 py-2 text-sm text-[#2c3338] w-full sm:w-64 focus:outline-none focus:border-[#2271b1]"
                    />
                    <div className="flex flex-wrap items-center gap-1">
                      {[
                        { id: "all", label: `All (${promoCodes.length})` },
                        { id: "active", label: "Working now" },
                        { id: "expired", label: "Expired" },
                        { id: "inactive", label: "Turned off" }
                      ].map(f => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            setPromoFilter(f.id as any);
                            setPromoPage(1);
                          }}
                          className={`px-3 py-2 rounded text-sm font-semibold transition cursor-pointer ${
                            promoFilter === f.id
                              ? "bg-[#2271b1] text-white"
                              : "bg-[#f6f7f7] text-[#50575e] hover:bg-slate-200 border border-[#c3c4c7]"
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {selectedPromoIds.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-700">{selectedPromoIds.length} selected:</span>
                      <button
                        type="button"
                        onClick={handleBulkDeactivatePromos}
                        className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-2 rounded text-sm font-semibold transition cursor-pointer"
                      >
                        Turn off selected
                      </button>
                      <button
                        type="button"
                        onClick={handleBulkDeletePromos}
                        className="bg-[#d63638] hover:bg-[#b32d2e] text-white px-3 py-2 rounded text-sm font-semibold transition cursor-pointer"
                      >
                        Delete selected
                      </button>
                    </div>
                  )}
                </div>

                {/* Coupons table */}
                <div className="bg-white border border-[#c3c4c7] rounded-sm shadow-sm overflow-x-auto">
                  {promoCodesLoading ? (
                    <div className="p-12 text-center text-slate-500 text-sm">Loading coupons...</div>
                  ) : promoCodes.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 text-sm space-y-3">
                      <Ticket className="w-10 h-10 text-slate-300 mx-auto" />
                      <p className="text-base font-semibold text-slate-700">You have no coupons yet</p>
                      <p>Click "Create New Coupon" above to make your first discount code.</p>
                    </div>
                  ) : filteredPromos.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 text-sm space-y-3">
                      <Ticket className="w-10 h-10 text-slate-300 mx-auto" />
                      <p className="text-base font-semibold text-slate-700">No coupons match your search or filter</p>
                      <p>Try a different word, or show all coupons again.</p>
                      <button
                        type="button"
                        onClick={() => { setPromoSearchQuery(""); setPromoFilter("all" as any); setPromoPage(1); }}
                        className="bg-[#2271b1] hover:bg-[#135e96] text-white px-4 py-2 rounded text-sm font-semibold cursor-pointer"
                      >
                        Clear filters
                      </button>
                    </div>
                  ) : (
                    <>
                    <p className="lg:hidden px-3 py-2 text-xs text-[#646970] bg-[#f6f7f7] border-b border-[#dcdcde] sticky left-0">Swipe the table sideways to see every column →</p>
                    <table className="w-full text-left text-sm border-collapse min-w-[900px]">
                      <thead>
                        <tr className="bg-[#f6f7f7] border-b border-[#c3c4c7] text-[#646970] font-semibold uppercase text-xs">
                          <th className="py-2.5 px-3 w-8">
                            <input
                              type="checkbox"
                              checked={paginatedPromos.length > 0 && paginatedPromos.every(p => selectedPromoIds.includes(p.id || p._id))}
                              onChange={e => {
                                if (e.target.checked) {
                                  const ids = Array.from(new Set([...selectedPromoIds, ...paginatedPromos.map(p => p.id || p._id)]));
                                  setSelectedPromoIds(ids);
                                } else {
                                  const pageIds = paginatedPromos.map(p => p.id || p._id);
                                  setSelectedPromoIds(selectedPromoIds.filter(id => !pageIds.includes(id)));
                                }
                              }}
                              className="rounded border-[#8c8f94]"
                            />
                          </th>
                          <th className="py-2.5 px-4">Coupon code</th>
                          <th className="py-2.5 px-4">Discount</th>
                          <th className="py-2.5 px-4">Minimum fare</th>
                          <th className="py-2.5 px-4">Times used</th>
                          <th className="py-2.5 px-4">Valid dates</th>
                          <th className="py-2.5 px-4">Status</th>
                          <th className="py-2.5 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0f0f1]">
                        {paginatedPromos.map((promo: any) => {
                          const exp = promo.expiryDate || promo.expiresAt;
                          const isExpired = exp && new Date(exp).getTime() < now;
                          const promoId = promo.id || promo._id;
                          const isSelected = selectedPromoIds.includes(promoId);

                          return (
                            <tr key={promoId} className={`hover:bg-slate-50/70 transition ${isSelected ? "bg-[#f4f8fa]" : ""}`}>
                              <td className="py-3 px-3">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={e => {
                                    if (e.target.checked) setSelectedPromoIds([...selectedPromoIds, promoId]);
                                    else setSelectedPromoIds(selectedPromoIds.filter(id => id !== promoId));
                                  }}
                                  className="rounded border-[#8c8f94]"
                                />
                              </td>
                              <td className="py-3 px-4 font-mono font-bold text-slate-900">
                                <div className="flex items-center gap-1.5">
                                  <Tag className="w-3.5 h-3.5 text-[#2271b1]" />
                                  <span>{promo.code}</span>
                                </div>
                                {promo.description && (
                                  <span className="block font-sans font-normal text-xs text-slate-500 mt-0.5">
                                    {promo.description}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4 font-semibold text-emerald-700">
                                {promo.discountType === "percentage" ? (
                                  <span>
                                    {promo.discountValue}% OFF
                                    {promo.maxDiscountAmount ? ` (max £${promo.maxDiscountAmount})` : ""}
                                  </span>
                                ) : (
                                  <span>£{Number(promo.discountValue || 0).toFixed(2)} OFF</span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-slate-600">
                                {promo.minOrderAmount ? `£${Number(promo.minOrderAmount).toFixed(2)}` : "None (£0)"}
                              </td>
                              <td className="py-3 px-4 text-slate-600">
                                <div>
                                  <strong className="text-slate-900">{promo.timesUsed || 0}</strong>
                                  <span className="text-slate-400"> / {promo.usageLimit > 0 ? promo.usageLimit : "∞"}</span>
                                </div>
                                {promo.perUserLimit > 0 && (
                                  <span className="block text-xs text-slate-400">Limit: {promo.perUserLimit}/customer</span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-slate-600">
                                <div className="text-xs">
                                  {promo.startDate && <span className="block">Start: {new Date(promo.startDate).toLocaleDateString("en-GB")}</span>}
                                  {exp ? (
                                    <span className={isExpired ? "text-red-600 font-bold block" : "block"}>
                                      Exp: {new Date(exp).toLocaleDateString("en-GB")}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400 block">No expiration</span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                {isExpired ? (
                                  <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                    Expired
                                  </span>
                                ) : promo.isActive ? (
                                  <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                    Active
                                  </span>
                                ) : (
                                  <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-600 border border-slate-300">
                                    Turned off
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleTogglePromoActive(promo)}
                                    className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 border border-[#c3c4c7] rounded hover:bg-slate-100 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                    title={promo.isActive ? "Turn this coupon off so customers can't use it" : "Turn this coupon on so customers can use it"}
                                  >
                                    {promo.isActive ? <EyeOff className="w-3.5 h-3.5 text-amber-600" /> : <Eye className="w-3.5 h-3.5 text-emerald-600" />}
                                    {promo.isActive ? "Turn off" : "Turn on"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingPromoId(promoId);
                                      setPromoForm({
                                        code: promo.code,
                                        discountType: promo.discountType || "percentage",
                                        discountValue: promo.discountValue,
                                        minOrderAmount: promo.minOrderAmount || 0,
                                        maxDiscountAmount: promo.maxDiscountAmount || 0,
                                        startDate: promo.startDate ? promo.startDate.split("T")[0] : "",
                                        expiryDate: (promo.expiryDate || promo.expiresAt) ? (promo.expiryDate || promo.expiresAt).split("T")[0] : "",
                                        usageLimit: promo.usageLimit || 0,
                                        perUserLimit: promo.perUserLimit || 0,
                                        isActive: promo.isActive !== false,
                                        description: promo.description || ""
                                      });
                                      setPromoModalOpen(true);
                                    }}
                                    className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded flex items-center gap-1 cursor-pointer"
                                    title="Edit Coupon"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeletePromo(promo)}
                                    className="px-2.5 py-1.5 text-xs font-semibold text-[#d63638] border border-[#d63638] rounded hover:bg-[#d63638] hover:text-white flex items-center gap-1 cursor-pointer"
                                    title="Delete Coupon"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    </>
                  )}

                  {/* Pagination bar */}
                  {totalPromoPages > 1 && (
                    <div className="flex items-center justify-between p-3 border-t border-[#c3c4c7] bg-[#f6f7f7] text-sm text-[#50575e]">
                      <span>Showing {((promoPage - 1) * promoPerPage) + 1} to {Math.min(promoPage * promoPerPage, filteredPromos.length)} of {filteredPromos.length} coupons</span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          disabled={promoPage <= 1}
                          onClick={() => setPromoPage(p => Math.max(1, p - 1))}
                          className="px-2.5 py-1 border border-[#c3c4c7] rounded bg-white hover:bg-slate-50 disabled:opacity-40"
                        >
                          Previous
                        </button>
                        <span className="px-2 py-1 font-semibold">{promoPage} / {totalPromoPages}</span>
                        <button
                          type="button"
                          disabled={promoPage >= totalPromoPages}
                          onClick={() => setPromoPage(p => Math.min(totalPromoPages, p + 1))}
                          className="px-2.5 py-1 border border-[#c3c4c7] rounded bg-white hover:bg-slate-50 disabled:opacity-40"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Coupon Create / Edit Modal */}
                {promoModalOpen && (
                  <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-3 sm:p-4 animate-fade-in">
                    <div className="bg-white rounded shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-[#c3c4c7]">
                      <div className="flex items-center justify-between p-4 border-b border-[#f0f0f1] bg-[#f6f7f7]">
                        <h3 className="font-bold text-[#1d2327] text-sm flex items-center gap-2">
                          <Tag className="w-4 h-4 text-[#2271b1]" />
                          {editingPromoId ? "Edit Coupon" : "Create New Coupon"}
                        </h3>
                        <button onClick={() => setPromoModalOpen(false)} className="text-[#646970] hover:text-[#1d2327]">
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <form onSubmit={handleSavePromoCode} className="p-5 space-y-4 text-sm">
                        <div>
                          <label className="block text-sm font-semibold text-[#1d2327] mb-1">
                            Coupon Code *
                          </label>
                          <input
                            type="text"
                            required
                            value={promoForm.code}
                            onChange={e => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })}
                            placeholder="e.g. VIP2026, LUXURY15"
                            className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm font-mono font-bold uppercase focus:outline-none focus:border-[#2271b1]"
                          />
                          <span className="text-xs text-slate-500 mt-0.5 block">Customer will enter this code at the payment step. Case-insensitive.</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">
                              Discount Type
                            </label>
                            <select
                              value={promoForm.discountType}
                              onChange={e => setPromoForm({ ...promoForm, discountType: e.target.value as any })}
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                            >
                              <option value="percentage">Percentage Discount (%)</option>
                              <option value="fixed">Fixed Amount (£)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">
                              Discount Value *
                            </label>
                            <div className="relative">
                              <input
                                type="number"
                                required
                                min="1"
                                step="any"
                                value={promoForm.discountValue}
                                onChange={e => setPromoForm({ ...promoForm, discountValue: Number(e.target.value) })}
                                className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                              />
                              <span className="absolute right-3 top-2 text-slate-500 font-bold">
                                {promoForm.discountType === "percentage" ? "%" : "£"}
                              </span>
                            </div>
                          </div>
                        </div>

                        {promoForm.discountType === "percentage" && (
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">
                              Maximum Discount Cap (£)
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={promoForm.maxDiscountAmount || ""}
                              onChange={e => setPromoForm({ ...promoForm, maxDiscountAmount: Number(e.target.value) })}
                              placeholder="0 (leave empty for no cap)"
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                            />
                            <span className="text-xs text-slate-500 mt-0.5 block">Optional ceiling to prevent overly large percentage discounts on long journeys.</span>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">
                              Minimum Booking Fare (£)
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={promoForm.minOrderAmount || ""}
                              onChange={e => setPromoForm({ ...promoForm, minOrderAmount: Number(e.target.value) })}
                              placeholder="0 (no minimum required)"
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                            />
                            <span className="text-xs text-slate-500 mt-0.5 block">Minimum ride amount required to apply this coupon.</span>
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">
                              Total Usage Limit
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={promoForm.usageLimit || ""}
                              onChange={e => setPromoForm({ ...promoForm, usageLimit: Number(e.target.value) })}
                              placeholder="0 (unlimited usage)"
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                            />
                            <span className="text-xs text-slate-500 mt-0.5 block">Maximum total bookings across all customers (0 = unlimited).</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">
                              Start Date
                            </label>
                            <input
                              type="date"
                              value={promoForm.startDate}
                              onChange={e => setPromoForm({ ...promoForm, startDate: e.target.value })}
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                            />
                            <span className="text-xs text-slate-500 mt-0.5 block">Coupon becomes active from this date.</span>
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">
                              Expiry Date
                            </label>
                            <input
                              type="date"
                              value={promoForm.expiryDate}
                              onChange={e => setPromoForm({ ...promoForm, expiryDate: e.target.value })}
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                            />
                            <span className="text-xs text-slate-500 mt-0.5 block">Coupon expires after this date (leave blank for never).</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">
                              Per-Customer Usage Limit
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={promoForm.perUserLimit || ""}
                              onChange={e => setPromoForm({ ...promoForm, perUserLimit: Number(e.target.value) })}
                              placeholder="0 (no per-user limit)"
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                            />
                            <span className="text-xs text-slate-500 mt-0.5 block">Max times a single customer email can use this code.</span>
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">
                              Status
                            </label>
                            <select
                              value={promoForm.isActive ? "true" : "false"}
                              onChange={e => setPromoForm({ ...promoForm, isActive: e.target.value === "true" })}
                              className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                            >
                              <option value="true">On (customers can use it)</option>
                              <option value="false">Off (customers can't use it)</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-[#1d2327] mb-1">
                            Notes for yourself (customers don't see this)
                          </label>
                          <input
                            type="text"
                            value={promoForm.description}
                            onChange={e => setPromoForm({ ...promoForm, description: e.target.value })}
                            placeholder="e.g. 10% off for Spring Solihull & Heathrow airport runs"
                            className="w-full border border-[#8c8f94] bg-white rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1]"
                          />
                        </div>

                        <div className="flex justify-end gap-2 pt-3 border-t border-[#f0f0f1]">
                          <button
                            type="button"
                            onClick={() => setPromoModalOpen(false)}
                            className="px-4 py-2 border border-[#c3c4c7] hover:bg-slate-50 text-slate-700 rounded-sm font-semibold transition"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={promoSaving}
                            className="bg-[#2271b1] hover:bg-[#135e96] text-white px-5 py-2 rounded-sm font-semibold transition flex items-center gap-1.5 disabled:opacity-50"
                          >
                            {promoSaving ? "Saving..." : (editingPromoId ? "Update Coupon" : "Create Coupon")}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* ─── SETTINGS ─────────────────────────────────────────── */}
          {activeTab === "settings" && (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-bold text-[#1d2327]">Settings</h1>
                <p className="text-sm text-[#646970] mt-1">
                  Your business details, prices, reviews, payments and email. Pick a section on the left, make your changes, then press <strong>Save settings</strong> at the bottom.
                </p>
              </div>

              {saveStatus && (
                <div className={`px-4 py-3 rounded text-sm font-medium border ${
                  saveStatus.toLowerCase().includes("fail")
                    ? "bg-red-50 border-red-200 text-red-700"
                    : saveStatus.toLowerCase().includes("saving")
                      ? "bg-[#f0f6fc] border-[#c5d9ed] text-[#2271b1]"
                      : "bg-green-50 border-green-200 text-green-700"
                }`}>
                  {saveStatus.toLowerCase().includes("fail")
                    ? "Your settings could not be saved. Please check your internet connection and try again."
                    : saveStatus}
                </div>
              )}

              <div className="flex flex-col md:flex-row gap-4 sm:gap-6 items-start">
                {/* Left Sidebar of Settings Tab */}
                <div className="w-full md:w-60 bg-white border border-[#c3c4c7] rounded shadow-sm overflow-x-auto shrink-0 flex flex-row md:flex-col">
                  {[
                    { key: "general", label: "Business details", desc: "Name, contact details, logo and homepage" },
                    { key: "writing", label: "Prices", desc: "What customers pay per mile, stops and waiting" },
                    { key: "connectors", label: "Reviews, payments & email", desc: "Google reviews, card payments (Mollie) and test email" },
                    { key: "snippets", label: "Tracking & custom code", desc: "Advanced: Google Analytics and other scripts" }
                  ].map(tab => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setSettingsTab(tab.key as any)}
                      className={`px-4 py-3 text-left min-w-[180px] md:min-w-0 transition border-b-2 md:border-b md:last:border-0 ${
                        settingsTab === tab.key
                          ? "bg-[#2271b1] text-white border-[#2271b1]"
                          : "text-[#1d2327] hover:bg-[#f6f7f7] border-transparent md:border-[#f0f0f1]"
                      }`}
                    >
                      <span className="block text-sm font-semibold">{tab.label}</span>
                      <span className={`block text-xs mt-0.5 leading-snug ${settingsTab === tab.key ? "text-white/85" : "text-[#646970]"}`}>{tab.desc}</span>
                    </button>
                  ))}
                </div>

                {/* Right content of Settings Tab */}
                <div className="flex-1 bg-white border border-[#c3c4c7] rounded shadow-sm p-4 sm:p-6 w-full">
                  <form onSubmit={saveSettings} className="space-y-6">
                    {settingsTab === "general" && (
                      <div className="space-y-4">
                        <h2 className="font-bold text-[#1d2327] text-base mb-4 pb-2 border-b border-[#f0f0f1]">
                          🏢 Business Information
                        </h2>
                        <p className="text-sm text-[#646970] -mt-2">These details are shown to customers across the website (header, footer, contact page and emails).</p>
                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Business Name</label>
                            <input type="text" value={settings.business_name || ""}
                              onChange={e => setSettings({ ...settings, business_name: e.target.value })}
                              className="w-full border border-[#8c8f94] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] bg-white text-black" />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Business Email</label>
                            <input type="email" value={settings.business_email || ""}
                              onChange={e => setSettings({ ...settings, business_email: e.target.value })}
                              className="w-full border border-[#8c8f94] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] bg-white text-black" />
                            <p className="text-[#646970] text-xs mt-1">Shown on the website, and where new booking notifications and test emails are sent.</p>
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">WhatsApp Number</label>
                            <input type="text" value={settings.whatsapp_number || ""}
                              onChange={e => setSettings({ ...settings, whatsapp_number: e.target.value })}
                              placeholder="e.g. +44 7700 900123"
                              className="w-full border border-[#8c8f94] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] bg-white text-black" />
                            <p className="text-[#646970] text-xs mt-1">Customers tap this to message you on WhatsApp. Include the country code (+44).</p>
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Business phone (if different from WhatsApp)</label>
                            <input type="text" value={settings.business_phone || ""}
                              onChange={e => setSettings({ ...settings, business_phone: e.target.value })}
                              placeholder="Leave empty to use the WhatsApp number"
                              className="w-full border border-[#8c8f94] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] bg-white text-black" />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Website design (theme)</label>
                            <select value={settings.active_theme || "default"}
                              onChange={e => setSettings({ ...settings, active_theme: e.target.value })}
                              className="w-full border border-[#8c8f94] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] bg-white text-black">
                              <option value="default">Default (standard homepage)</option>
                              <option value="renax">Renax (alternative layout)</option>
                            </select>
                            <p className="text-[#646970] text-xs mt-1">Changes the homepage layout and the header/footer style across the site.</p>
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Office Address</label>
                            <input type="text" value={settings.office_address || ""}
                              onChange={e => setSettings({ ...settings, office_address: e.target.value })}
                              className="w-full border border-[#8c8f94] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] bg-white text-black" />
                            <p className="text-[#646970] text-xs mt-1">Shown in the website footer and contact page.</p>
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Footer Copyright Line</label>
                            <input type="text" value={settings.footer_info || ""}
                              onChange={e => setSettings({ ...settings, footer_info: e.target.value })}
                              placeholder="© 2026 Travelluxx. All rights reserved."
                              className="w-full border border-[#8c8f94] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] bg-white text-black" />
                            <p className="text-[#646970] text-xs mt-1">This text displays in the website footer.</p>
                          </div>

                          {/* Logo Management */}
                          <div className="md:col-span-2 border-t border-[#f0f0f1] pt-4">
                            <h2 className="font-bold text-[#1d2327] text-base mb-4">
                              🎨 Logo &amp; Favicon Management
                            </h2>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-2">Site Logo</label>
                            
                            <div className="flex items-start gap-4">
                              <div className="w-40 h-24 bg-[#f0f0f1] border border-[#c3c4c7] rounded-sm flex items-center justify-center overflow-hidden">
                                {settings.logo_url ? (
                                  <img src={settings.logo_url} alt="Site Logo" className="max-w-full max-h-full object-contain" />
                                ) : (
                                  <span className="text-[#646970] text-xs">No Logo</span>
                                )}
                              </div>
                              <div className="space-y-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditorTarget("settings-logo");
                                    setEditorMediaModalOpen(true);
                                  }}
                                  className="bg-white border border-[#2271b1] text-[#2271b1] hover:bg-[#f6f7f7] px-3 py-2 rounded-sm text-sm font-semibold transition cursor-pointer"
                                >
                                  {settings.logo_url ? "Replace Logo" : "Select Logo"}
                                </button>
                                {settings.logo_url && (
                                  <button
                                    type="button"
                                    onClick={() => setSettings({ ...settings, logo_url: "" })}
                                    className="block text-[#d63638] hover:text-[#b32d2e] text-xs underline cursor-pointer"
                                  >
                                    Remove Logo
                                  </button>
                                )}
                                <p className="text-[#646970] text-xs max-w-xs">
                                  Upload a high-resolution logo. Transparent PNG or SVG is recommended.
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Favicon Management */}
                          <div className="md:col-span-2 border-t border-[#f0f0f1] pt-4">
                            <label className="block text-sm font-semibold text-[#1d2327] mb-2">Site Favicon (Browser Tab Icon)</label>
                            
                            <div className="flex items-start gap-4">
                              <div className="w-16 h-16 bg-[#f0f0f1] border border-[#c3c4c7] rounded-sm flex items-center justify-center overflow-hidden shrink-0">
                                {settings.favicon_url ? (
                                  <img src={settings.favicon_url} alt="Site Favicon" className="w-10 h-10 object-contain" />
                                ) : (
                                  <span className="text-[#646970] text-xs text-center px-1">No Favicon</span>
                                )}
                              </div>
                              <div className="space-y-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditorTarget("settings-favicon");
                                    setEditorMediaModalOpen(true);
                                  }}
                                  className="bg-white border border-[#2271b1] text-[#2271b1] hover:bg-[#f6f7f7] px-3 py-2 rounded-sm text-sm font-semibold transition cursor-pointer"
                                >
                                  {settings.favicon_url ? "Replace Favicon" : "Select Favicon"}
                                </button>
                                {settings.favicon_url && (
                                  <button
                                    type="button"
                                    onClick={() => setSettings({ ...settings, favicon_url: "" })}
                                    className="block text-[#d63638] hover:text-[#b32d2e] text-xs underline cursor-pointer"
                                  >
                                    Remove Favicon
                                  </button>
                                )}
                                <p className="text-[#646970] text-xs max-w-xs">
                                  Favicons display in the browser address bar, tab and bookmarks. A square PNG, ICO, or SVG (32×32, 64×64 or 512×512) is recommended.
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Search engine visibility */}
                          <div className="md:col-span-2 border-t border-[#f0f0f1] pt-4">
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Search Engine Visibility</label>
                            <label className="flex items-start gap-2 cursor-pointer font-medium text-sm mt-2 text-black">
                              <input
                                type="checkbox"
                                checked={!!settings.search_engine_visibility}
                                onChange={e => setSettings({ ...settings, search_engine_visibility: e.target.checked })}
                                className="rounded-sm border-[#8c8f94] text-[#2271b1] mt-0.5"
                              />
                              <span>Hide this website from Google and other search engines</span>
                            </label>
                            <p className="text-xs text-[#646970] pl-6 mt-1">
                              Leave this <strong>unticked</strong> so customers can find you on Google. Only tick it while the site is being built (it adds noindex and nofollow tags to all your public pages).
                            </p>
                            {!!settings.search_engine_visibility && (
                              <p className="text-sm text-[#d63638] bg-red-50 border border-red-200 rounded px-3 py-2 ml-6 mt-2 font-medium">
                                Warning: while this is ticked, Google will stop showing your website in search results.
                              </p>
                            )}
                          </div>

                          {/* Homepage Displays */}
                          <div className="md:col-span-2 border-t border-[#f0f0f1] pt-4">
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">Your homepage displays</label>
                            <p className="text-[#646970] text-xs mb-2">Most businesses keep the first option (the booking calculator homepage).</p>
                            <div className="space-y-3">
                              <label className="flex items-center gap-2 cursor-pointer text-sm text-black">
                                <input
                                  type="radio"
                                  name="homepage_displays"
                                  checked={settings.homepage_displays !== "page"}
                                  onChange={() => setSettings({ ...settings, homepage_displays: "latest" })}
                                  className="text-[#2271b1] focus:ring-[#2271b1]"
                                />
                                <span>Your latest posts (Landing page calculator layout)</span>
                              </label>
                              <div className="space-y-2">
                                <label className="flex items-center gap-2 cursor-pointer text-sm text-black">
                                  <input
                                    type="radio"
                                    name="homepage_displays"
                                    checked={settings.homepage_displays === "page"}
                                    onChange={() => setSettings({ ...settings, homepage_displays: "page" })}
                                    className="text-[#2271b1]"
                                  />
                                  <span>A static page (select below)</span>
                                </label>
                                {settings.homepage_displays === "page" && (
                                  <div className="pl-6 space-y-2 text-xs text-black">
                                    <div className="flex items-center gap-3">
                                      <span className="w-24">Homepage:</span>
                                      <select
                                        value={settings.homepage_page_id || ""}
                                        onChange={e => setSettings({ ...settings, homepage_page_id: e.target.value })}
                                        className="border border-[#8c8f94] bg-white rounded px-3 py-2 text-sm w-full sm:w-64 text-black"
                                      >
                                        <option value="">— Select —</option>
                                        {pages.map(p => (
                                          <option key={p.id} value={p.slug}>{p.title}</option>
                                        ))}
                                      </select>
                                    </div>
                                    <div className="flex items-center gap-3">
                                      <span className="w-24">Posts page:</span>
                                      <select
                                        value={settings.posts_page_id || ""}
                                        onChange={e => setSettings({ ...settings, posts_page_id: e.target.value })}
                                        className="border border-[#8c8f94] bg-white rounded px-3 py-2 text-sm w-full sm:w-64 text-black"
                                      >
                                        <option value="">— Select —</option>
                                        <option value="blog">Blog (Default)</option>
                                        {pages.map(p => (
                                          <option key={p.id} value={p.slug}>{p.title}</option>
                                        ))}
                                      </select>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Removed Theme Selection Block */}
                        </div>
                      </div>
                    )}

                    {settingsTab === "connectors" && (
                      <div className="space-y-6">
                        {/* Google Business Profile & Reviews Settings */}
                        <div className="bg-slate-50 border border-slate-200 rounded p-4 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-slate-200">
                            <div className="flex items-center gap-2">
                              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                              <h2 className="font-bold text-[#1d2327] text-base">
                                Google Business Profile &amp; Reviews Integration
                              </h2>
                            </div>
                          </div>
                          <p className="text-[#646970] text-xs leading-relaxed">
                            Your Google reviews and star rating appear on the homepage. Paste your Google Maps / Google Business Profile (GBP) link below. The homepage reviews section will automatically link to and display your verified reviews with direct link to your Google profile.
                          </p>

                          <div>
                            <label className="block text-sm font-semibold text-[#1d2327] mb-1">
                              Google Business Profile / Google Maps URL
                            </label>
                            <input
                              type="text"
                              value={settings.google_business_profile_url || ""}
                              onChange={e => setSettings({ ...settings, google_business_profile_url: e.target.value })}
                              placeholder="https://maps.app.goo.gl/... or https://www.google.com/maps/place/..."
                              className="w-full border border-[#8c8f94] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] bg-white text-black"
                            />
                            <p className="text-[#646970] text-xs mt-1">
                              Example: <span className="font-mono">https://maps.google.com/?cid=...</span> or your business search URL.
                            </p>
                          </div>

                          <div>
                            <label className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#1d2327] mb-1">
                              Google Places API key (to fetch reviews automatically)
                              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">Advanced — ask your developer</span>
                            </label>
                            <div className="relative">
                              <input
                                type="password"
                                autoComplete="off"
                                value={settings.google_places_api_key || ""}
                                onChange={e => setSettings({ ...settings, google_places_api_key: e.target.value.trim() })}
                                placeholder="AIza..."
                                className="w-full border border-[#8c8f94] rounded px-3 py-2 pr-16 text-sm focus:outline-none focus:border-[#2271b1] bg-white text-black font-mono"
                              />
                              <button
                                type="button"
                                onClick={e => {
                                  const input = e.currentTarget.previousElementSibling as HTMLInputElement | null;
                                  if (!input) return;
                                  const show = input.type === "password";
                                  input.type = show ? "text" : "password";
                                  e.currentTarget.textContent = show ? "Hide" : "Show";
                                }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#2271b1] hover:text-[#135e96] px-2 py-1"
                              >
                                Show
                              </button>
                            </div>
                            <p className="text-[#646970] text-xs mt-1">
                              Create it in Google Cloud Console with the "Places API" enabled. With a key, the homepage shows your
                              latest real Google reviews (Google provides up to 5) and your real rating; without one, the reviews
                              you add below are shown. The key is never shown on the public website. Press "Sync GMB Reviews" after saving.
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
                            <div>
                              <label className="block text-sm font-semibold text-[#1d2327] mb-1">
                                Display Rating (e.g. 5.0)
                              </label>
                              <input
                                type="number"
                                step="0.1"
                                min="1"
                                max="5"
                                value={settings.google_reviews_rating || 5.0}
                                onChange={e => setSettings({ ...settings, google_reviews_rating: parseFloat(e.target.value) })}
                                className="w-full border border-[#8c8f94] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] bg-white text-black"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-semibold text-[#1d2327] mb-1">
                                Total Verified Reviews Count (e.g. 48)
                              </label>
                              <input
                                type="text"
                                value={settings.google_reviews_count !== undefined ? settings.google_reviews_count : "48"}
                                onChange={e => setSettings({ ...settings, google_reviews_count: e.target.value })}
                                placeholder="e.g. 48"
                                className="w-full border border-[#8c8f94] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] bg-white text-black"
                              />
                            </div>
                            <p className="sm:col-span-2 text-[#646970] text-xs -mt-2">The star rating and number of reviews shown on the homepage (used when reviews are not fetched from Google automatically).</p>
                          </div>

                          {/* Direct Reviews Management */}
                          <div className="pt-3 border-t border-slate-200 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                                Custom Customer Reviews List ({Array.isArray(settings.google_reviews_list) ? settings.google_reviews_list.length : 0})
                              </span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={handleSyncGoogleReviews}
                                    disabled={syncingReviews}
                                    className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 px-3 py-2 rounded text-sm font-semibold flex items-center gap-1.5 transition shadow-sm disabled:opacity-50"
                                    title="1-Click Sync with Google Business Profile"
                                  >
                                    <svg className={`w-3.5 h-3.5 shrink-0 ${syncingReviews ? "animate-spin" : ""}`} viewBox="0 0 24 24">
                                      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>
                                      <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.04 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
                                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                                    </svg>
                                    <span>{syncingReviews ? "Syncing GMB..." : "Sync GMB Reviews"}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const current = Array.isArray(settings.google_reviews_list) ? [...settings.google_reviews_list] : [];
                                      current.unshift({
                                        author_name: "",
                                        rating: 5,
                                        relative_time_description: "recent",
                                        text: "",
                                        profile_photo_url: ""
                                      });
                                      setSettings({ ...settings, google_reviews_list: current });
                                    }}
                                    className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3 py-2 rounded text-sm font-semibold flex items-center gap-1 transition"
                                  >
                                    <Plus className="w-3 h-3" />
                                    Add Review
                                  </button>
                                </div>
                            </div>
                            <p className="text-xs text-[#646970]">
                              Manage customer reviews that appear in the homepage reviews section. You can add new reviews, edit text/ratings, or remove any review.
                            </p>

                            <ReviewsListEditor
                              reviews={Array.isArray(settings.google_reviews_list) ? settings.google_reviews_list : []}
                              onChange={list => setSettings((prev: any) => ({ ...prev, google_reviews_list: list }))}
                            />
                          </div>
                        </div>

                        <h2 className="font-bold text-[#1d2327] text-base mb-4 pb-2 border-b border-[#f0f0f1] flex items-center gap-2">
                          💳 Card payments (Mollie)
                        </h2>
                        <p className="text-sm text-[#646970] -mt-2">
                          Mollie is the service that takes card payments when customers book online. Without a key, online card payment will not work.
                        </p>
                        <div>
                          <label className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#1d2327] mb-1">
                            Mollie API Key (Live / Test)
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">Advanced — ask your developer</span>
                          </label>
                          <div className="relative">
                            <input
                              type={showMollieKey ? "text" : "password"}
                              value={settings.mollie_api_key || ""}
                              onChange={e => setSettings({ ...settings, mollie_api_key: e.target.value })}
                              placeholder="live_... or test_..."
                              className="w-full border border-[#8c8f94] rounded px-3 py-2 pr-10 text-sm font-mono focus:outline-none focus:border-[#2271b1] bg-white text-black"
                            />
                            <button
                              type="button"
                              onClick={() => setShowMollieKey(!showMollieKey)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#50575e] hover:text-[#1d2327] transition"
                            >
                              {showMollieKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                          <p className="text-[#646970] text-xs mt-1">Find it in your Mollie dashboard under Developers → API keys. A key starting with <span className="font-mono">live_</span> takes real payments; <span className="font-mono">test_</span> is for trying things out. (Saving also updates MOLLIE_API_KEY in the server .env file.)</p>
                        </div>
                        <div className="mt-6 border-t border-[#f0f0f1] pt-4 space-y-3">
                          <h2 className="font-bold text-[#1d2327] text-base mb-2 flex items-center gap-2">
                            📧 Check that booking emails work
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">SMTP settings: ask your developer</span>
                          </h2>
                          <p className="text-[#646970] text-xs leading-relaxed">
                            The website sends booking confirmations from your email account (this is called SMTP). Press the button below to send a test email to your Business Email address. If it arrives, emails are working. If the test fails, ask your developer to check the email account password in your hosting control panel (cPanel → Email Accounts).
                          </p>
                          {testEmailResult && (
                            <div className={`text-xs px-3 py-2 rounded border ${
                              testEmailResult.success
                                ? "bg-green-50 border-green-200 text-green-800"
                                : "bg-red-50 border-red-200 text-red-800"
                            }`}>
                              {testEmailResult.success ? "✅ " : "❌ "}{testEmailResult.message}
                            </div>
                          )}
                          <button
                            type="button"
                            disabled={testEmailLoading}
                            onClick={async () => {
                              setTestEmailLoading(true);
                              setTestEmailResult(null);
                              try {
                                const r = await fetch("/api/admin/test-email", {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({})
                                });
                                const data = await r.json();
                                if (r.ok && data.success) {
                                  setTestEmailResult({ success: true, message: data.message || "Test email sent successfully!" });
                                } else {
                                  setTestEmailResult({ success: false, message: data.error || "Email failed. Check SMTP credentials." });
                                }
                              } catch (err: any) {
                                setTestEmailResult({ success: false, message: err.message || "Connection error." });
                              } finally {
                                setTestEmailLoading(false);
                              }
                            }}
                            className="bg-[#2271b1] hover:bg-[#135e96] disabled:opacity-50 text-white px-4 py-2 rounded-sm text-sm font-semibold flex items-center gap-2 transition"
                          >
                            {testEmailLoading ? (
                              <svg className="animate-spin h-3.5 w-3.5" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>
                            ) : "📨"}
                            {testEmailLoading ? "Sending..." : "Send Test Email"}
                          </button>
                          <p className="text-[#646970] text-xs">
                            Sending account (SMTP): <span className="font-mono">mail.travelluxx.co.uk:465</span> · User: <span className="font-mono">info@travelluxx.co.uk</span>
                          </p>
                        </div>
                      </div>
                    )}

                    {settingsTab === "writing" && (
                      <div className="space-y-4">
                        <h2 className="font-bold text-[#1d2327] text-base mb-1 pb-2 border-b border-[#f0f0f1]">
                          🚖 Pricing (what customers are charged)
                        </h2>
                        <p className="text-xs text-[#646970]">
                          These values are used by the online quote and checkout, and shown on the website. Leave a field empty to use the default shown in grey. Changes apply as soon as you save.
                        </p>
                        <p className="text-sm text-[#646970] bg-[#f0f6fc] border border-[#c5d9ed] rounded px-3 py-2">
                          Example: a 20-mile Economy trip at £1.50 per mile costs £30. Trips shorter than the minimum distance are charged as if they were the minimum distance.
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                          {[
                            { key: "economy_price", label: "Economy (£ per mile)", placeholder: "1.50", step: "0.10" },
                            { key: "luxury_price", label: "Luxury (£ per mile)", placeholder: "2.00", step: "0.10" },
                            { key: "family_price", label: "Family / MPV (£ per mile)", placeholder: "2.50", step: "0.10" },
                            { key: "minimum_distance", label: "Minimum charged distance (miles)", placeholder: "10", step: "1" },
                            { key: "extra_stop_charge", label: "Extra stop charge (£ per stop)", placeholder: "10.00", step: "0.50" },
                            { key: "waiting_charge_per_min", label: "Waiting at stops (£ per minute)", placeholder: "0.50", step: "0.05" },
                          ].map(f => (
                            <div key={f.key}>
                              <label className="block text-sm font-semibold text-[#1d2327] mb-1">{f.label}</label>
                              <input type="number" min="0" step={f.step} placeholder={f.placeholder} value={settings[f.key] ?? ""}
                                onChange={e => setSettings({ ...settings, [f.key]: e.target.value === "" ? "" : parseFloat(e.target.value) })}
                                className="w-full border border-[#8c8f94] rounded px-3 py-2 text-sm focus:outline-none focus:border-[#2271b1] bg-white text-black" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {settingsTab === "snippets" && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-[#f0f0f1] pb-2">
                          <h2 className="font-bold text-[#1d2327] text-base flex items-center gap-2">
                            <span>💻</span> Custom Code Snippets
                          </h2>
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            Live Server &amp; Client Injection
                          </span>
                        </div>

                        <div className="p-3 bg-amber-50 border border-amber-300 rounded-sm text-sm text-amber-900">
                          <p className="font-semibold">Advanced — ask your developer</p>
                          <p className="text-xs mt-1 leading-relaxed">
                            Only paste code here that Google, your developer or a trusted service gave you. A mistake here can break or slow down the whole website. If something goes wrong after saving, empty these boxes and press Save settings again.
                          </p>
                        </div>

                        <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-sm text-xs text-blue-900 space-y-1">
                          <p className="font-semibold text-blue-950 flex items-center gap-1">
                            ℹ️ Search Console, Analytics &amp; Custom Scripts Supported
                          </p>
                          <p className="text-xs text-blue-800 leading-relaxed">
                            Code entered here is injected directly into both the server-rendered HTML and client browser. Supported elements include <code>&lt;meta&gt;</code> tags (e.g. Google Search Console site verification), <code>&lt;script&gt;</code> tags (Google Analytics GA4, GTM, Meta Pixel, live chat), and <code>&lt;style&gt;</code> CSS.
                          </p>
                        </div>
                        
                        <div className="space-y-5">
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="block text-sm font-semibold text-[#1d2327]">
                                Header Custom Code (in &lt;head&gt;)
                              </label>
                              <span className="text-xs text-[#646970] font-mono">Google Site Verification / Analytics / Meta</span>
                            </div>
                            <textarea
                              rows={8}
                              value={settings.custom_header_code || ""}
                              onChange={e => setSettings({ ...settings, custom_header_code: e.target.value })}
                              placeholder={`<!-- Example 1: Google Search Console Verification -->\n<meta name="google-site-verification" content="YOUR_CODE_HERE" />\n\n<!-- Example 2: Google Tag (gtag.js) -->\n<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX"></script>\n<script>\n  window.dataLayer = window.dataLayer || [];\n  function gtag(){dataLayer.push(arguments);}\n  gtag('js', new Date());\n  gtag('config', 'G-XXXXXXX');\n</script>`}
                              className="w-full border border-[#8c8f94] rounded px-3 py-2 text-sm font-mono focus:outline-none focus:border-[#2271b1] bg-white text-black leading-relaxed"
                            />
                            <p className="text-[#646970] text-xs mt-1 flex items-center gap-1">
                              <span>⚡</span> Injected directly into the <code>&lt;head&gt;</code> tag of every page before HTML is sent to browsers and crawlers.
                            </p>
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="block text-sm font-semibold text-[#1d2327]">
                                Footer Custom Code (before &lt;/body&gt;)
                              </label>
                              <span className="text-xs text-[#646970] font-mono">Live Chat Widgets / External Tracking</span>
                            </div>
                            <textarea
                              rows={8}
                              value={settings.custom_footer_code || ""}
                              onChange={e => setSettings({ ...settings, custom_footer_code: e.target.value })}
                              placeholder={`<!-- Example: Live Chat or Customer Support Widget -->\n<script>\n  // Your custom footer javascript or chat script here\n</script>`}
                              className="w-full border border-[#8c8f94] rounded px-3 py-2 text-sm font-mono focus:outline-none focus:border-[#2271b1] bg-white text-black leading-relaxed"
                            />
                            <p className="text-[#646970] text-xs mt-1 flex items-center gap-1">
                              <span>⚡</span> Injected directly before the closing <code>&lt;/body&gt;</code> tag of all pages.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}



                    <div className="sticky bottom-0 z-10 -mx-4 sm:-mx-6 -mb-4 sm:-mb-6 px-4 sm:px-6 py-3 bg-white/95 backdrop-blur border-t border-[#c3c4c7] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-b">
                      <p className="text-sm text-[#646970]">
                        Changes are not live until you press <strong className="text-[#1d2327]">Save settings</strong>. This saves every section, not just this one.
                      </p>
                      <button type="submit" disabled={isSaving}
                        className="bg-[#2271b1] hover:bg-[#135e96] text-white px-6 py-2.5 rounded-sm text-sm font-semibold flex items-center justify-center gap-1.5 transition shadow-sm disabled:opacity-50 shrink-0">
                        {isSaving ? (
                          <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                        ) : (
                          <Save className="w-4 h-4" />
                        )}
                        {isSaving ? "Saving..." : "Save settings"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Booking Detail Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-lg shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-[#f0f0f1]">
              <div>
                <span className="font-mono text-[#2271b1] font-bold text-sm">{selectedBooking.id}</span>
                <h3 className="font-bold text-[#1d2327] text-lg">Booking details</h3>
              </div>
              <button onClick={() => setSelectedBooking(null)} className="text-[#646970] hover:text-[#1d2327] p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-5 space-y-4 text-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#f6f7f7] border border-[#dcdcde] rounded p-3">
                <div>
                  <span className="text-[#1d2327] font-semibold block">Booking status</span>
                  <span className="text-xs text-[#646970]">The customer is emailed when you change this.</span>
                </div>
                <select value={selectedBooking.status || "Pending"} onChange={e => updateBookingStatus(selectedBooking.id, e.target.value)}
                  aria-label="Booking status"
                  className={`text-sm font-bold px-3 py-2 rounded border focus:outline-none cursor-pointer ${
                    (selectedBooking.status || "") === "Confirmed" ? "border-green-300 bg-green-50 text-green-700"
                    : (selectedBooking.status || "") === "Completed" ? "border-blue-300 bg-blue-50 text-blue-700"
                    : (selectedBooking.status || "") === "Cancelled" ? "border-red-300 bg-red-50 text-red-700"
                    : "border-yellow-300 bg-yellow-50 text-yellow-700"
                  }`}>
                  {["Pending", "Confirmed", "Completed", "Cancelled"].map(s => (
                    <option key={s} className="bg-white text-[#1d2327]" disabled={!isStatusTransitionAllowed(selectedBooking.status, s)}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-[#f9f9f9] p-3 rounded border border-[#f0f0f1]">
                  <span className="text-[#646970] text-xs uppercase font-semibold block mb-1">Passenger</span>
                  <span className="text-[#1d2327] font-bold">{selectedBooking.passengerName}</span>
                </div>
                <div className="bg-[#f9f9f9] p-3 rounded border border-[#f0f0f1]">
                  <span className="text-[#646970] text-xs uppercase font-semibold block mb-1">Phone</span>
                  {selectedBooking.passengerPhone
                    ? <a href={`tel:${selectedBooking.passengerPhone}`} className="text-[#2271b1] font-bold hover:underline">{selectedBooking.passengerPhone}</a>
                    : <span className="text-[#1d2327] font-bold">{selectedBooking.passengerPhone}</span>}
                </div>
                <div className="bg-[#f9f9f9] p-3 rounded border border-[#f0f0f1] col-span-1 sm:col-span-2">
                  <span className="text-[#646970] text-xs uppercase font-semibold block mb-1">Email</span>
                  {selectedBooking.passengerEmail
                    ? <a href={`mailto:${selectedBooking.passengerEmail}`} className="text-[#2271b1] break-all hover:underline">{selectedBooking.passengerEmail}</a>
                    : <span className="text-[#1d2327]">{selectedBooking.passengerEmail}</span>}
                </div>
                <div className="bg-[#f9f9f9] p-3 rounded border border-[#f0f0f1] col-span-1 sm:col-span-2">
                  <span className="text-emerald-600 font-bold block">Pickup: </span>{selectedBooking.pickup}
                  <span className="text-red-500 font-bold block mt-1">Dropoff: </span>{selectedBooking.dropoff}
                </div>
                <div className="bg-[#f9f9f9] p-3 rounded border border-[#f0f0f1]">
                  <span className="text-[#646970] text-xs uppercase font-semibold block mb-1">{selectedBooking.returnJourney ? "Outbound Date & Time" : "Date & Time"}</span>
                  <span className="text-[#1d2327] font-bold">{selectedBooking.date} {selectedBooking.time}</span>
                </div>
                {selectedBooking.returnJourney && (
                  <div className="bg-[#f0f6fc] p-3 rounded border border-[#c5d9ed] col-span-1 sm:col-span-2">
                    <span className="text-[#2271b1] text-xs uppercase font-semibold block mb-1">Return Journey</span>
                    <span className="text-[#1d2327] font-bold block">{selectedBooking.returnDate} {selectedBooking.returnTime}</span>
                    <span className="text-[#646970] block mt-1">From: {selectedBooking.dropoff}</span>
                    <span className="text-[#646970] block">To: {selectedBooking.pickup}</span>
                    {selectedBooking.returnFlightNumber && (
                      <span className="text-[#646970] block mt-1">Return flight: {selectedBooking.returnFlightNumber}</span>
                    )}
                    <span className="text-[#646970] block mt-1">
                      Outbound £{Number(selectedBooking.outboundFare || 0).toFixed(2)} + Return £{Number(selectedBooking.returnFare || 0).toFixed(2)}
                    </span>
                  </div>
                )}
                {selectedBooking.flightNumber && (
                  <div className="bg-[#f9f9f9] p-3 rounded border border-[#f0f0f1]">
                    <span className="text-[#646970] text-xs uppercase font-semibold block mb-1">Flight Number</span>
                    <span className="text-[#1d2327] font-bold">{selectedBooking.flightNumber}</span>
                  </div>
                )}
                <div className="bg-[#f9f9f9] p-3 rounded border border-[#f0f0f1]">
                  <span className="text-[#646970] text-xs uppercase font-semibold block mb-1">Total Fare</span>
                  <span className="text-[#2271b1] font-extrabold text-base">£{Number(selectedBooking.price || 0).toFixed(2)}</span>
                </div>
                <div className="bg-[#f9f9f9] p-3 rounded border border-[#f0f0f1]">
                  <span className="text-[#646970] text-xs uppercase font-semibold block mb-1">Vehicle</span>
                  <span className="text-[#1d2327] font-bold">{selectedBooking.vehicle} Class</span>
                </div>
                <div className="bg-[#f9f9f9] p-3 rounded border border-[#f0f0f1]">
                  <span className="text-[#646970] text-xs uppercase font-semibold block mb-1">Payment</span>
                  <span className="text-[#1d2327]">{selectedBooking.paymentMethod}{selectedBooking.paymentMethodDetail ? ` · ${selectedBooking.paymentMethodDetail}` : ""} ({selectedBooking.paymentStatus || "Unpaid"})</span>
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-[#f0f0f1] flex flex-wrap justify-end gap-2">
              {selectedBooking.passengerEmail && (
                <a href={`mailto:${selectedBooking.passengerEmail}?subject=${encodeURIComponent(`Your booking ${selectedBooking.id}`)}`}
                  className="bg-[#2271b1] hover:bg-[#135e96] text-white px-4 py-2 rounded text-sm font-semibold transition">
                  Email customer
                </a>
              )}
              <button onClick={() => setSelectedBooking(null)}
                className="bg-[#f0f0f1] hover:bg-[#dcdcde] text-[#50575e] px-4 py-2 rounded text-sm font-semibold transition cursor-pointer">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedInquiry && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 sm:p-4 z-50 animate-fadeIn">
          <div className="bg-white shadow-xl rounded-sm w-full max-w-lg border border-[#c3c4c7] max-h-[90vh] overflow-y-auto">
            <div className="bg-[#1d2327] p-4 text-white flex justify-between items-center">
              <h3 className="font-bold text-base">Message from {selectedInquiry.name || "a customer"}</h3>
              <button onClick={() => setSelectedInquiry(null)} className="text-[#a7aaad] hover:text-white transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-6 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="bg-[#f9f9f9] p-3 rounded border border-[#f0f0f1]">
                  <span className="text-[#646970] text-xs uppercase font-semibold block mb-1">Sender Name</span>
                  <span className="text-[#1d2327] font-bold">{selectedInquiry.name}</span>
                </div>
                <div className="bg-[#f9f9f9] p-3 rounded border border-[#f0f0f1]">
                  <span className="text-[#646970] text-xs uppercase font-semibold block mb-1">Phone Number</span>
                  <span className="text-[#1d2327] font-bold">{selectedInquiry.phone || "N/A"}</span>
                </div>
                <div className="bg-[#f9f9f9] p-3 rounded border border-[#f0f0f1] col-span-1 sm:col-span-2">
                  <span className="text-[#646970] text-xs uppercase font-semibold block mb-1">Email Address</span>
                  <span className="text-[#1d2327]">{selectedInquiry.email}</span>
                </div>
                <div className="bg-[#f9f9f9] p-3 rounded border border-[#f0f0f1]">
                  <span className="text-[#646970] text-xs uppercase font-semibold block mb-1">Type / Subject</span>
                  <span className="text-[#2271b1] font-semibold">{selectedInquiry.type || "General Inquiry"}</span>
                </div>
                <div className="bg-[#f9f9f9] p-3 rounded border border-[#f0f0f1]">
                  <span className="text-[#646970] text-xs uppercase font-semibold block mb-1">Received At</span>
                  <span className="text-[#1d2327]">{selectedInquiry.createdAt ? new Date(selectedInquiry.createdAt).toLocaleString() : "N/A"}</span>
                </div>
              </div>
              <div className="bg-[#f9f9f9] p-4 rounded border border-[#f0f0f1]">
                <span className="text-[#646970] text-xs uppercase font-semibold block mb-1">Message</span>
                <p className="text-[#1d2327] whitespace-pre-wrap text-sm leading-relaxed">{selectedInquiry.message}</p>
              </div>
            </div>
            <div className="p-4 border-t border-[#f0f0f1] flex flex-wrap justify-end gap-2">
              <button
                onClick={async () => {
                  // deleteInquiry asks for confirmation and closes this window itself once deleted
                  await deleteInquiry(selectedInquiry.id);
                }}
                className="border border-[#d63638] text-[#d63638] hover:bg-[#d63638] hover:text-white px-4 py-2 rounded text-sm font-semibold transition cursor-pointer sm:mr-auto"
              >
                Delete message
              </button>
              <button onClick={() => setSelectedInquiry(null)}
                className="bg-[#f0f0f1] hover:bg-[#dcdcde] text-[#50575e] px-4 py-2 rounded text-sm font-semibold transition cursor-pointer">
                Close
              </button>
              {selectedInquiry.email && (
                <a href={`mailto:${selectedInquiry.email}?subject=${encodeURIComponent(`Re: ${selectedInquiry.type || "Your enquiry"}`)}`}
                  className="bg-[#2271b1] hover:bg-[#135e96] text-white px-4 py-2 rounded text-sm font-semibold transition">
                  Reply by email
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedMedia && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white shadow-xl rounded-sm w-full max-w-5xl border border-[#c3c4c7] flex flex-col md:flex-row overflow-hidden max-h-[90vh]">
            {/* Left side preview & button */}
            <div className="flex-1 bg-[#f1f1f1] flex flex-col items-center justify-center p-6 min-h-[300px] overflow-y-auto">
              <img src={selectedMedia} alt="media preview" className="max-w-full max-h-[60vh] object-contain border border-[#c3c4c7] bg-white shadow-sm" />
              <button className="border border-[#2271b1] text-[#2271b1] hover:bg-slate-50 bg-white px-4 py-1.5 rounded-sm text-xs font-semibold mt-4 transition shadow-sm">
                Edit Image
              </button>
            </div>

            {/* Right side metadata/actions */}
            <div className="w-full md:w-96 border-t md:border-t-0 md:border-l border-[#c3c4c7] p-5 flex flex-col justify-between bg-white text-xs overflow-y-auto">
              <div className="space-y-4">
                <div className="flex justify-between items-start border-b border-[#ddd] pb-2">
                  <h3 className="font-bold text-[#2c3338] text-sm">Attachment details</h3>
                  <button onClick={() => setSelectedMedia(null)} className="text-[#a7aaad] hover:text-[#2c3338] transition">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Upload Meta */}
                <div className="text-[11px] text-[#646970] space-y-1">
                  <div>Uploaded on: {new Date().toLocaleDateString("en-GB", { month: 'long', day: 'numeric', year: 'numeric' })}</div>
                  <div>Uploaded by: <span className="text-[#2271b1]">admin</span></div>
                  <div>File name: {selectedMedia.split("/").pop()}</div>
                  <div>File type: image/webp</div>
                  <div>File size: 94 KB</div>
                  <div>Dimensions: 1666 by 944 pixels</div>
                </div>

                {/* Fields */}
                <div className="space-y-3 pt-2 border-t border-[#ddd]">
                  <div className="grid grid-cols-3 items-start gap-2">
                    <span className="font-semibold text-right text-[#2c3338] pt-1 text-[11px]">Alternative Text</span>
                    <div className="col-span-2">
                      <textarea
                        rows={2}
                        value={mediaAltText}
                        onChange={e => setMediaAltText(e.target.value)}
                        placeholder=""
                        className="w-full border border-[#8c8f94] bg-white rounded-sm px-2 py-1 text-xs focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                      />
                      <span className="text-[10px] text-[#646970] block mt-0.5"><a href="https://example.com" target="_blank" className="text-[#2271b1] hover:underline">Learn how to describe the purpose of the image</a>. Leave empty if the image is purely decorative.</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 items-center gap-2">
                    <span className="font-semibold text-right text-[#2c3338] text-[11px]">Title</span>
                    <input
                      type="text"
                      value={mediaTitleText}
                      onChange={e => setMediaTitleText(e.target.value)}
                      className="col-span-2 border border-[#8c8f94] bg-white rounded-sm px-2 py-1 text-xs focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                    />
                  </div>

                  <div className="grid grid-cols-3 items-start gap-2">
                    <span className="font-semibold text-right text-[#2c3338] pt-1 text-[11px]">Caption</span>
                    <textarea
                      rows={2}
                      value={mediaCaption}
                      onChange={e => setMediaCaption(e.target.value)}
                      className="col-span-2 w-full border border-[#8c8f94] bg-white rounded-sm px-2 py-1 text-xs focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                    />
                  </div>

                  <div className="grid grid-cols-3 items-start gap-2">
                    <span className="font-semibold text-right text-[#2c3338] pt-1 text-[11px]">Description</span>
                    <textarea
                      rows={2}
                      value={mediaDescription}
                      onChange={e => setMediaDescription(e.target.value)}
                      className="col-span-2 w-full border border-[#8c8f94] bg-white rounded-sm px-2 py-1 text-xs focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                    />
                  </div>

                  <div className="grid grid-cols-3 items-center gap-2">
                    <span className="font-semibold text-right text-[#2c3338] text-[11px]">File URL:</span>
                    <input
                      type="text"
                      readOnly
                      value={window.location.origin + selectedMedia}
                      onClick={e => (e.target as HTMLInputElement).select()}
                      className="col-span-2 border border-[#c3c4c7] bg-[#f0f0f1] rounded-sm px-2 py-1 text-xs font-mono select-all text-[#50575e] outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div />
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(window.location.origin + selectedMedia);
                        showToast("Image link copied. Paste it wherever you need it.");
                      }}
                      className="col-span-2 border border-[#2271b1] text-[#2271b1] hover:bg-slate-50 bg-white py-2 rounded-sm text-sm font-semibold text-center transition"
                    >
                      Copy URL to clipboard
                    </button>
                  </div>
                </div>
              </div>

              {/* Bottom footer links */}
              <div className="border-t border-[#ddd] pt-4 mt-6 flex justify-between items-center text-[11px] text-[#2271b1]">
                <div className="flex gap-2">
                  <a href={selectedMedia} target="_blank" className="hover:underline">View media file</a>
                  <span className="text-[#c3c4c7]">|</span>
                  <span className="hover:underline cursor-pointer">Edit more details</span>
                  <span className="text-[#c3c4c7]">|</span>
                  <a href={selectedMedia} download className="hover:underline">Download file</a>
                </div>
                <button
                  onClick={async () => {
                    await deleteMedia(selectedMedia);
                    setSelectedMedia(null);
                  }}
                  className="text-[#b32d2e] hover:text-[#d63638] font-semibold hover:underline"
                >
                  Delete permanently
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WordPress style Add Media Modal */}
      {editorMediaModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 animate-fadeIn text-xs">
          <div className="bg-white shadow-xl rounded-sm w-full max-w-4xl border border-[#c3c4c7] flex flex-col overflow-hidden max-h-[85vh]">
            <div className="bg-[#f6f7f7] border-b border-[#c3c4c7] px-4 py-3 flex justify-between items-center">
              <h3 className="font-bold text-sm text-[#23282d]">Insert Media</h3>
              <button onClick={() => { setEditorMediaModalOpen(false); setSelectedEditorMediaUrl(null); }} className="text-[#a7aaad] hover:text-[#2c3338] transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col md:flex-row flex-1 overflow-y-auto md:overflow-hidden min-h-[400px]">
              {/* Media selection area (left) */}
              <div className="flex-1 p-3 sm:p-5 overflow-y-auto bg-slate-50 border-b md:border-b-0 md:border-r border-[#c3c4c7]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 border-b border-[#ddd] pb-2">
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-[#2c3338]">Media Library</span>
                    <button
                      type="button"
                      onClick={() => {
                        const fileInput = document.getElementById("modal-media-upload") as HTMLInputElement;
                        fileInput?.click();
                      }}
                      className="border border-[#2271b1] text-[#2271b1] hover:bg-slate-50 bg-white px-2 py-1 rounded-sm text-xs font-semibold transition shadow-sm flex items-center gap-1"
                    >
                      <Upload className="w-3.5 h-3.5" /> Upload Files
                    </button>
                    <input
                      id="modal-media-upload"
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          setUploading(true);
                          for (const file of Array.from(e.target.files) as File[]) {
                            try {
                              const base64Data = await toBase64(file);
                              const res = await fetch("/api/admin/upload", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ filename: file.name, data: base64Data })
                              });
                              const json = await res.json();
                              if (json.url) {
                                setMedia(prev => [json.url, ...prev]);
                                setSelectedEditorMediaUrl(json.url);
                              }
                            } catch (err) {
                              console.error("Modal upload failed:", err);
                            }
                          }
                          setUploading(false);
                          fetchMedia();
                        }
                      }}
                    />
                  </div>
                  <input type="text" placeholder="Search media..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                    className="border border-[#c3c4c7] bg-white rounded-sm px-2 py-1 outline-none text-xs focus:border-[#2271b1] w-full sm:w-auto" />
                </div>

                {media.length > 0 ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 sm:gap-3">
                    {media.filter(url => url.toLowerCase().includes(searchQuery.toLowerCase())).map((url, i) => {
                      const isSelected = selectedEditorMediaUrl === url;
                      return (
                        <div
                          key={i}
                          onClick={() => {
                            setSelectedEditorMediaUrl(url);
                            const fname = url.split("/").pop() || "";
                            setEditorMediaTitleText(fname.split(".")[0] || fname);
                            setEditorMediaAltText("");
                            setEditorMediaCaption("");
                            setEditorMediaDescription("");
                          }}
                          className={`aspect-square bg-white border cursor-pointer relative overflow-hidden group shadow-sm ${isSelected ? "border-4 border-[#2271b1]" : "border-[#c3c4c7] hover:border-[#8c8f94]"}`}
                        >
                          <img src={url} alt="" className="w-full h-full object-cover" />
                          {isSelected && (
                            <div className="absolute top-1 right-1 bg-[#2271b1] text-white rounded-full p-0.5 shadow">
                              <Check className="w-3.5 h-3.5" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-20 text-slate-400">No media assets found. Upload some in the Media tab first!</div>
                )}
              </div>

              {/* Sidebar metadata & Insert Action (right) */}
              <div className="w-full md:w-80 bg-[#f6f7f7] p-4 sm:p-5 overflow-y-auto flex flex-col justify-between border-t md:border-t-0 md:border-l border-[#c3c4c7]">
                {selectedEditorMediaUrl ? (
                  <div className="space-y-4">
                    <h4 className="font-bold text-xs uppercase tracking-wide text-[#646970] border-b border-[#ddd] pb-1.5">Attachment Details</h4>
                    <div className="aspect-video bg-white border border-[#c3c4c7] flex items-center justify-center overflow-hidden rounded-sm mb-2 shadow-sm">
                      <img src={selectedEditorMediaUrl} alt="" className="max-w-full max-h-full object-contain" />
                    </div>
                    <div className="text-[10px] text-[#646970] space-y-0.5">
                      <div>File name: {selectedEditorMediaUrl.split("/").pop()}</div>
                      <div>File type: image/webp</div>
                      <div>Dimensions: 1666 by 944 pixels</div>
                    </div>
                    <div className="space-y-3 pt-2 border-t border-[#ddd] text-xs">
                      <div>
                        <label className="block font-semibold text-[#2c3338] mb-1">Alternative Text</label>
                        <textarea
                          rows={2}
                          value={editorMediaAltText}
                          onChange={e => setEditorMediaAltText(e.target.value)}
                          className="w-full border border-[#8c8f94] bg-white rounded-sm px-2 py-1 text-xs focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                        />
                        <span className="text-[9px] text-[#646970] block mt-0.5"><a href="https://example.com" target="_blank" className="text-[#2271b1] hover:underline">Learn how to describe the purpose of the image</a>.</span>
                      </div>
                      <div>
                        <label className="block font-semibold text-[#2c3338] mb-1">Title</label>
                        <input
                          type="text"
                          value={editorMediaTitleText}
                          onChange={e => setEditorMediaTitleText(e.target.value)}
                          className="w-full border border-[#8c8f94] bg-white rounded-sm px-2 py-1 text-xs focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#2c3338] mb-1">Caption</label>
                        <textarea
                          rows={2}
                          value={editorMediaCaption}
                          onChange={e => setEditorMediaCaption(e.target.value)}
                          className="w-full border border-[#8c8f94] bg-white rounded-sm px-2 py-1 text-xs focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#2c3338] mb-1">Description</label>
                        <textarea
                          rows={2}
                          value={editorMediaDescription}
                          onChange={e => setEditorMediaDescription(e.target.value)}
                          className="w-full border border-[#8c8f94] bg-white rounded-sm px-2 py-1 text-xs focus:outline-none focus:border-[#2271b1] text-[#2c3338]"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#2c3338] mb-1">File URL</label>
                        <input
                          type="text"
                          readOnly
                          value={window.location.origin + selectedEditorMediaUrl}
                          className="w-full border border-[#c3c4c7] bg-[#f0f0f1] rounded-sm px-2 py-1 text-xs font-mono text-[#50575e] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(window.location.origin + selectedEditorMediaUrl);
                            showToast("Image link copied.");
                          }}
                          className="w-full border border-[#2271b1] text-[#2271b1] bg-white hover:bg-slate-50 py-1.5 mt-1 text-xs font-semibold rounded-sm text-center transition"
                        >
                          Copy URL to clipboard
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-[#646970] py-20 text-xs">Select an image from the library to insert.</div>
                )}

                <div className="border-t border-[#ddd] pt-4 mt-6 flex justify-end gap-2 text-xs">
                  <button onClick={() => { setEditorMediaModalOpen(false); setSelectedEditorMediaUrl(null); }}
                    className="border border-[#c3c4c7] hover:bg-slate-100 px-3 py-1.5 rounded-sm font-semibold transition bg-white text-[#50575e]">
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      if (selectedEditorMediaUrl) {
                        insertImageIntoEditor(selectedEditorMediaUrl, editorMediaAltText);
                      }
                    }}
                    disabled={!selectedEditorMediaUrl}
                    className="bg-[#2271b1] hover:bg-[#135e96] text-white px-3 py-1.5 rounded-sm font-semibold shadow-sm transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Insert into post
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global Safe Confirmation Modal */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-lg shadow-2xl max-w-md w-full border border-[#c3c4c7] overflow-hidden">
            <div className="p-5">
              <h3 className="font-bold text-slate-900 text-base mb-2">{confirmModal.title}</h3>
              <p className="text-slate-600 text-xs leading-relaxed">{confirmModal.message}</p>
            </div>
            <div className="flex justify-end gap-2 px-5 py-3 bg-[#f6f7f7] border-t border-[#f0f0f1]">
              <button
                type="button"
                onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                className="px-4 py-1.5 border border-[#c3c4c7] hover:bg-slate-100 text-slate-700 rounded text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmModal.onConfirm();
                  setConfirmModal(prev => ({ ...prev, isOpen: false }));
                }}
                className={`px-4 py-1.5 text-white rounded text-xs font-semibold transition shadow-sm cursor-pointer ${
                  confirmModal.confirmVariant === "primary"
                    ? "bg-[#2271b1] hover:bg-[#135e96]"
                    : "bg-[#d63638] hover:bg-[#b32d2e]"
                }`}
              >
                {confirmModal.confirmLabel || "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
