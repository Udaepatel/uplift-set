import { Button } from "@/components/ui/button";
import { currentUser } from "@clerk/nextjs/server";
import { Star } from "lucide-react";
import Link from "next/link";

const Hero = async () => {
  const user = await currentUser();
  return (
    <div className="min-h-[80dvh] flex flex-col items-center justify-center py-20 px-6 bg-white bg-light-purple-tint relative overflow-hidden">
      <div className="max-w-5xl mx-auto text-center">
        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold !leading-[1.1] tracking-tight text-[#1A1A2E] max-w-4xl mx-auto">
          Rank on Google and ChatGPT on{" "}
          <span className="gradient-text">Auto-Pilot</span>
        </h1>
        <p className="mt-6 max-w-2xl mx-auto text-lg text-[#6B7280]">
          Uplift helps you rank on Google, ChatGPT, and other search engines by
          automating your content creation and SEO.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button
            variant="outline"
            size="lg"
            className="w-full sm:w-auto bg-white border border-gray-300 text-[#1A1A2E] hover:bg-gray-50 hover:border-gray-400 font-medium"
            asChild
          >
            <Link href="#demo">Book a Demo</Link>
          </Button>
          <Button
            variant="gradient"
            size="lg"
            className="w-full sm:w-auto font-medium"
            asChild
          >
            <Link href={user ? "/dashboard/home" : "/sign-up"}>
              Get Started for Free
            </Link>
          </Button>
        </div>
        <div className="mt-8 flex items-center justify-center gap-4">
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
          <span className="text-[#6B7280]">200+ Happy Customers</span>
        </div>
        <div className="mt-16 relative">
          <div className="bg-white rounded-lg shadow-2xl border border-gray-200 p-4 max-w-4xl mx-auto">
            <div className="aspect-video bg-gradient-to-br from-gray-100 to-gray-200 rounded flex items-center justify-center">
              <p className="text-gray-400">Dashboard Preview</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hero;
