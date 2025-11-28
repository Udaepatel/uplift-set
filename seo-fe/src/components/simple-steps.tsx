import { Button } from "@/components/ui/button";
import { Star, UserPlus, Upload, Settings, Rocket } from "lucide-react";
import Link from "next/link";

const steps = [
  {
    icon: UserPlus,
    title: "Sign Up",
    description:
      "Create your account in seconds and get started with a free trial.",
  },
  {
    icon: Upload,
    title: "Upload Data",
    description:
      "Connect your website and upload your existing content for analysis.",
  },
  {
    icon: Settings,
    title: "Configure Settings",
    description:
      "Set up your SEO preferences and customize your content strategy.",
  },
  {
    icon: Rocket,
    title: "Start Growing",
    description:
      "Watch your rankings improve as our AI optimizes your content automatically.",
  },
];

interface SimpleStepsProps {
  variant?: "light" | "dark";
  showSocialProof?: boolean;
}

const SimpleSteps = ({ variant = "light", showSocialProof = true }: SimpleStepsProps) => {
  const isDark = variant === "dark";

  return (
    <div
      className={`w-full py-20 px-6 ${
        isDark ? "bg-dark-section text-white" : "bg-white bg-light-purple-tint"
      }`}
    >
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2
            className={`text-3xl sm:text-4xl md:text-5xl font-bold ${
              isDark ? "text-white" : "text-[#1A1A2E]"
            }`}
          >
            Simple Steps to Get Started
          </h2>
          <p
            className={`mt-4 text-lg max-w-2xl mx-auto ${
              isDark ? "text-gray-300" : "text-[#6B7280]"
            }`}
          >
            Uplift helps you rank on Google, ChatGPT, and other search engines
            by automating your content creation and SEO.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {steps.map((step, index) => (
            <div
              key={index}
              className={`rounded-xl p-6 ${
                isDark
                  ? "bg-white/5 border border-white/10"
                  : "bg-white border border-gray-200 shadow-sm"
              }`}
            >
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 ${
                  isDark ? "bg-[#8B5CF6]" : "bg-[#8B5CF6]"
                }`}
              >
                <step.icon className="w-6 h-6 text-white" />
              </div>
              <h3
                className={`text-lg font-bold mb-2 ${
                  isDark ? "text-white" : "text-[#1A1A2E]"
                }`}
              >
                {step.title}
              </h3>
              <p
                className={`text-sm ${
                  isDark ? "text-gray-300" : "text-[#6B7280]"
                }`}
              >
                {step.description}
              </p>
            </div>
          ))}
        </div>

        {showSocialProof && (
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
              <span
                className={`ml-2 font-semibold ${
                  isDark ? "text-white" : "text-[#1A1A2E]"
                }`}
              >
                5.0
              </span>
            </div>
          </div>
        )}

        <div className="flex justify-center">
          <Button
            variant="gradient"
            size="lg"
            className="rounded-full text-base"
            asChild
          >
            <Link href="/sign-up">Get Started Now</Link>
          </Button>
        </div>

        {isDark && (
          <div className="mt-16 flex justify-center">
            <div className="w-full max-w-2xl h-64 bg-white/10 rounded-lg border border-white/20 flex items-center justify-center">
              <p className="text-gray-400">Screen Preview</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SimpleSteps;

