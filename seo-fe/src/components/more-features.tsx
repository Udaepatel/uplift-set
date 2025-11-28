import { Button } from "@/components/ui/button";
import {
  Globe,
  MessageSquare,
  FileText,
  BarChart,
  Settings,
  Zap,
} from "lucide-react";
import Link from "next/link";

const moreFeatures = [
  {
    icon: Globe,
    title: "Write in your language",
    description:
      "Create content in multiple languages with AI-powered translation and localization.",
  },
  {
    icon: MessageSquare,
    title: "Talk or Chat with AI",
    description:
      "Interact with our AI assistant through voice or text to get instant SEO insights.",
  },
  {
    icon: FileText,
    title: "Content Templates",
    description:
      "Use pre-built templates for blogs, landing pages, and product descriptions.",
  },
  {
    icon: BarChart,
    title: "Advanced Analytics",
    description:
      "Get detailed insights into your SEO performance with comprehensive reporting.",
  },
  {
    icon: Settings,
    title: "Custom Workflows",
    description:
      "Automate your SEO processes with customizable workflows and integrations.",
  },
  {
    icon: Zap,
    title: "Real-time Updates",
    description:
      "Stay updated with real-time notifications about your rankings and performance.",
  },
];

const MoreFeatures = () => {
  return (
    <div className="w-full py-20 px-6 bg-dark-section text-white">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
            And so much more you need to do your best work
          </h2>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
          {moreFeatures.map((feature, index) => (
            <div
              key={index}
              className="bg-white/5 rounded-xl p-6 border border-white/10"
            >
              <div className="w-12 h-12 rounded-full bg-[#8B5CF6] flex items-center justify-center mb-4">
                <feature.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-bold mb-2">{feature.title}</h3>
              <p className="text-gray-300 text-sm">{feature.description}</p>
            </div>
          ))}
        </div>

        <div className="flex justify-center">
          <Button
            variant="gradient"
            size="lg"
            className="rounded-full text-base"
            asChild
          >
            <Link href="/sign-up">All Features</Link>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default MoreFeatures;

