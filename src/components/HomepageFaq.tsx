import React, { useState } from "react";
import { Plus, Minus } from "lucide-react";
import { useContent } from "../content/useContent";
import { DEFAULT_HOMEPAGE_FAQS } from "../lib/seoSchemas";

export interface FaqItem {
  question: string;
  answer: string;
}

interface HomepageFaqProps {
  faqs?: FaqItem[];
  title?: string;
  subtitle?: string;
  badge?: string;
  isRenax?: boolean;
}


export default function HomepageFaq({
  faqs,
  title,
  subtitle,
  badge,
  isRenax = false
}: HomepageFaqProps) {
  const c = useContent();
  const displayFaqs = (Array.isArray(faqs) && faqs.length > 0) ? faqs.filter(f => f.question && f.answer) : DEFAULT_HOMEPAGE_FAQS;
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  // "Section Visible" switch in the dashboard (Homepage tab > Homepage FAQ Section, and Site Content)
  if (!c.on("homepage_faqs_enabled")) return null;
  if (!displayFaqs || displayFaqs.length === 0) return null;

  // Props come from the page's settings; fall back to the Site Content values/defaults.
  const badgeText = badge || c.t("homepage_faq_badge");
  const titleText = title || c.t("homepage_faq_title");
  const subtitleText = subtitle || c.t("homepage_faq_subtitle");

  return (
    <section
      className={`tl-section ${
        isRenax
          ? "bg-brand-950 border-t border-white/10 text-stone-300"
          : "bg-white text-stone-700"
      }`}
    >
      <div className="tl-container">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Section header: left column, stays in view while the list scrolls on desktop */}
          <div className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
            {/* Reveal attributes sit on the elements inside the sticky column, never on the sticky wrapper */}
            <span data-reveal className={`tl-eyebrow empty:hidden ${isRenax ? "tl-eyebrow-light" : ""}`}>{badgeText}</span>
            <h2 data-reveal="lines" className={`tl-h2 mt-4 ${isRenax ? "text-white" : ""}`}>
              {titleText}
            </h2>
            <p data-reveal data-reveal-delay="0.1" className={`tl-lead mt-5 max-w-md ${isRenax ? "text-stone-300" : ""}`}>
              {subtitleText}
            </p>
          </div>

          {/* Accordion: right column. Whole items stagger in; nothing inside an item is revealed on its own. */}
          <div data-reveal-group className={`divide-y border-y lg:col-span-7 ${isRenax ? "divide-white/10 border-white/10" : "divide-stone-200 border-stone-200"}`}>
            {displayFaqs.map((faq, index) => {
              const isOpen = openIndex === index;
              const questionId = `homepage-faq-q-${index}`;
              const answerId = `homepage-faq-a-${index}`;
              return (
                <div key={faq.question || index}>
                  {/* The question is a plain <h3> (text only). The toggle lives on the row + sibling button. */}
                  <div
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="group flex items-start justify-between gap-6 py-6 cursor-pointer"
                  >
                    <h3
                      id={questionId}
                      className={`text-base leading-snug font-medium transition-colors duration-200 sm:text-lg ${
                        isRenax
                          ? "text-white group-hover:text-brand-300"
                          : "text-stone-900 group-hover:text-brand-800"
                      }`}
                    >
                      {faq.question}
                    </h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={answerId}
                      aria-labelledby={questionId}
                      className={`-my-2.5 -mr-3 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center transition-colors duration-200 ${
                        isRenax
                          ? "text-stone-400 group-hover:text-white"
                          : "text-stone-500 group-hover:text-stone-900"
                      }`}
                    >
                      {isOpen ? (
                        <Minus className="h-5 w-5" strokeWidth={1.5} />
                      ) : (
                        <Plus className="h-5 w-5" strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                  <div
                    id={answerId}
                    role="region"
                    aria-labelledby={questionId}
                    className={`pb-6 pr-10 text-base leading-relaxed ${
                      isRenax ? "text-stone-300" : "text-stone-600"
                    } ${isOpen ? "block" : "hidden"}`}
                  >
                    <p className="whitespace-pre-line">{faq.answer}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

