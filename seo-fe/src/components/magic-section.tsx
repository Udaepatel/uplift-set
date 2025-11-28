import { Button } from "@/components/ui/button";
import { Star, Zap, Target, TrendingUp } from "lucide-react";
import Link from "next/link";

const magicFeatures = [
  {
    icon: Zap,
    title: "Automate Link building",
    description:
      "Build high-quality backlinks automatically with our AI-powered link building system.",
  },
  {
    icon: Target,
    title: "Smart Content Strategy",
    description:
      "Create content that ranks with data-driven insights and AI-powered recommendations.",
  },
  {
    icon: TrendingUp,
    title: "Real-time Analytics",
    description:
      "Track your SEO performance with comprehensive analytics and actionable insights.",
  },
];

const MagicSection = () => {
  return (
    <div className="w-full py-20 px-6 bg-white bg-light-purple-tint">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#1A1A2E]">
            How we make{" "}
            <span className="gradient-text">magic happen</span>
          </h2>
          <p className="mt-4 text-lg text-[#6B7280] max-w-2xl mx-auto">
            Uplift helps you rank on Google, ChatGPT, and other search engines
            by automating your content creation and SEO.
          </p>
        </div>

        <div className="flex items-center justify-center gap-4 mb-10">
          <div className="flex -space-x-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 border-2 border-white"
              />
            ))}
          </div>
          <div className="flex items-center gap-1">
            <div className="flex">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star
                  key={i}
                  className="w-5 h-5 fill-yellow-400 text-yellow-400"
                />
              ))}
            </div>
            <span className="ml-2 font-semibold text-[#1A1A2E]">5.0</span>
          </div>
        </div>

        <div className="flex justify-center mb-10">
          <Button
            variant="gradient"
            size="lg"
            className="rounded-full text-base"
            asChild
          >
            <Link href="/sign-up">Get Started Now</Link>
          </Button>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {magicFeatures.map((feature, index) => (
            <div
              key={index}
              className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm"
            >
              <div className="h-48 bg-gray-100 rounded-lg mb-4 flex items-center justify-center">
                <feature.icon className="w-12 h-12 text-gray-400" />
              </div>
              <h3 className="text-lg font-bold text-[#1A1A2E] mb-2">
                {feature.title}
              </h3>
              <p className="text-[#6B7280] text-sm">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MagicSection;

