import { CheckCircle2 } from "lucide-react";

const solutions = [
  {
    title: "Automated Content Creation",
    description:
      "Generate SEO-optimized content automatically with AI-powered tools that understand your niche and target audience.",
  },
  {
    title: "Keyword Research & Analysis",
    description:
      "Discover high-value keywords and track your rankings across Google, ChatGPT, and other search engines.",
  },
  {
    title: "Performance Tracking",
    description:
      "Monitor your SEO performance with real-time analytics and insights to optimize your strategy continuously.",
  },
];

const ProblemSolution = () => {
  return (
    <div className="w-full py-20 px-6 bg-dark-section text-white relative overflow-hidden">
      <div className="max-w-6xl mx-auto">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
              Your Problem{" "}
              <span className="gradient-text">Our Solution</span>
            </h2>
            <p className="text-lg text-gray-300 mb-8">
              Uplift helps you rank on Google, ChatGPT, and other search engines
              by automating your content creation and SEO.
            </p>
            <div className="space-y-6">
              {solutions.map((solution, index) => (
                <div key={index} className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 rounded-full bg-[#8B5CF6] flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold mb-2">
                      {solution.title}
                    </h3>
                    <p className="text-gray-300">{solution.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-4">
                <div className="h-32 bg-gradient-to-br from-[#FF6B9D] to-[#FF8C42] rounded-lg opacity-80"></div>
                <div className="h-24 bg-white/10 rounded-lg"></div>
              </div>
              <div className="space-y-4 pt-8">
                <div className="h-24 bg-white/10 rounded-lg"></div>
                <div className="h-32 bg-gradient-to-br from-[#FF6B9D] to-[#FF8C42] rounded-lg opacity-80"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProblemSolution;

