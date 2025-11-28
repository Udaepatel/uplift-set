"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faq = [
  {
    question: "How does the SEO tool improve my rankings?",
    answer:
      "Our platform analyzes your content, keywords, and backlinks to provide optimization suggestions that align with search engine ranking factors. We use AI-powered algorithms to identify opportunities and automate the optimization process.",
  },
  {
    question: "Can it generate internal backlinks automatically?",
    answer:
      "Yes, the system uses AI and vector embeddings to recommend or insert relevant internal links across your blog posts for better SEO authority. This helps improve your site's internal linking structure and boosts rankings.",
  },
  {
    question: "Is AI-generated content SEO-friendly?",
    answer:
      "We focus on creating human-readable, search-optimized drafts with proper keyword usage, headings, and meta descriptions. You can always edit and refine before publishing to ensure it meets your standards.",
  },
  {
    question: "Do you provide keyword research and analytics?",
    answer:
      "Yes, you'll get keyword insights, competitor data, and performance tracking to understand how your content is ranking over time. Our analytics dashboard provides comprehensive SEO metrics.",
  },
  {
    question: "Can I customize the SEO recommendations?",
    answer:
      "Absolutely. You can adjust settings to match your content strategy, focus keywords, and industry-specific needs. Our platform is highly customizable to fit your unique requirements.",
  },
  {
    question: "Is my data secure?",
    answer:
      "Yes, we use encrypted storage and follow industry-standard security practices to ensure your content and analytics data remain private. Your data is protected with enterprise-grade security measures.",
  },
];

const FAQ = () => {
  return (
    <div id="faq" className="w-full py-20 px-6 bg-white bg-light-purple-tint">
      <div className="max-w-3xl mx-auto">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-center text-[#1A1A2E] mb-4">
          Frequently Asked{" "}
          <span className="gradient-text">Questions</span>
        </h2>
        <p className="text-center text-[#6B7280] mb-12">
          Get answers to common questions about using our SEO toolkit.
        </p>

        <Accordion type="single" collapsible className="w-full">
          {faq.map((item, index) => (
            <AccordionItem
              key={index}
              value={`item-${index}`}
              className="border-b border-gray-200 py-4"
            >
              <AccordionTrigger className="text-left text-lg font-semibold text-[#1A1A2E] hover:no-underline">
                {item.question}
              </AccordionTrigger>
              <AccordionContent className="text-[#6B7280] pt-2">
                {item.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </div>
  );
};

export default FAQ;
