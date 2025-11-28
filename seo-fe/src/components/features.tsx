import { Button } from "@/components/ui/button";
import { Search, Link2, BarChart3 } from "lucide-react";
import Link from "next/link";

const features = [
  {
    icon: Search,
    title: "Automate SEO analysis and keyword research",
    description:
      "Discover high-ranking keywords with AI-powered suggestions tailored to your niche and automate your SEO analysis.",
  },
  {
    icon: Link2,
    title: "Automate internal backlinking",
    description:
      "Automatically generate smart internal links to boost authority and keep readers engaged across your content.",
  },
  {
    icon: BarChart3,
    title: "Track performance and rankings",
    description:
      "Monitor your SEO performance with real-time analytics and track rankings across Google, ChatGPT, and more.",
  },
];

const Features = () => {
  return (
    <div id="features" className="w-full py-20 px-6 bg-white bg-light-purple-tint">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#1A1A2E]">
            Unlock your{" "}
            <span className="gradient-text">SEO growth</span>
          </h2>
          <p className="mt-4 text-lg text-[#6B7280] max-w-2xl mx-auto">
            Uplift helps you rank on Google, ChatGPT, and other search engines
            by automating your content creation and SEO.
          </p>
        </div>
        <div className="grid md:grid-cols-2 gap-6 mb-6">
          {features.slice(0, 2).map((feature, index) => (
            <div
              key={index}
              className="bg-white rounded-xl p-8 border border-gray-200 shadow-sm"
            >
              <div className="w-14 h-14 rounded-full bg-[#8B5CF6] flex items-center justify-center mb-4">
                <feature.icon className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-[#1A1A2E] mb-3">
                {feature.title}
              </h3>
              <p className="text-[#6B7280] mb-6">{feature.description}</p>
              <Button
                variant="gradient"
                className="rounded-full"
                asChild
              >
                <Link href="/sign-up">Get Started</Link>
              </Button>
            </div>
          ))}
        </div>
        <div className="max-w-md mx-auto">
          <div className="bg-white rounded-xl p-8 border border-gray-200 shadow-sm">
            <div className="w-14 h-14 rounded-full bg-[#8B5CF6] flex items-center justify-center mb-4">
              <BarChart3 className="w-7 h-7 text-white" />
            </div>
            <h3 className="text-xl font-bold text-[#1A1A2E] mb-3">
              {features[2].title}
            </h3>
            <p className="text-[#6B7280] mb-6">{features[2].description}</p>
            <Button variant="gradient" className="rounded-full w-full" asChild>
              <Link href="/sign-up">Get Started</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Features;
