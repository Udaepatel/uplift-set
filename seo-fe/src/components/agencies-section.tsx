import { Button } from "@/components/ui/button";
import { Star } from "lucide-react";
import Link from "next/link";

const testimonials = [
  {
    name: "John Doe",
    title: "CEO, Company Name",
    quote:
      "Uplift has transformed our SEO strategy. We've seen a 300% increase in organic traffic.",
    avatar: "JD",
  },
  {
    name: "Jane Smith",
    title: "Marketing Director",
    quote:
      "The automation features save us hours every week. Highly recommend!",
    avatar: "JS",
  },
  {
    name: "Mike Johnson",
    title: "Founder, Startup Inc",
    quote:
      "Best SEO tool we've used. The AI-powered content suggestions are incredible.",
    avatar: "MJ",
  },
];

const AgenciesSection = () => {
  return (
    <div className="w-full py-20 px-6 bg-white bg-light-purple-tint">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#1A1A2E]">
            Join{" "}
            <span className="gradient-text">20,000+ Agencies and Marketers</span>
          </h2>
          <p className="mt-4 text-lg text-[#6B7280] max-w-2xl mx-auto">
            Uplift helps you rank on Google, ChatGPT, and other search engines
            by automating your content creation and SEO.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-10">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-white font-semibold">
                  {testimonial.avatar}
                </div>
                <div>
                  <p className="font-semibold text-[#1A1A2E]">
                    {testimonial.name}
                  </p>
                  <p className="text-sm text-[#6B7280]">{testimonial.title}</p>
                </div>
              </div>
              <p className="text-[#6B7280] mb-4">{testimonial.quote}</p>
              <div className="flex">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star
                    key={i}
                    className="w-4 h-4 fill-yellow-400 text-yellow-400"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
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
            <Link href="/sign-up">Get Started for Free</Link>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AgenciesSection;

