import AgenciesSection from "@/components/agencies-section";
import ClientLogos from "@/components/client-logos";
import ContentPreview from "@/components/content-preview";
import FAQ from "@/components/faq";
import Features from "@/components/features";
import Footer from "@/components/footer";
import Hero from "@/components/hero";
import MagicSection from "@/components/magic-section";
import MoreFeatures from "@/components/more-features";
import { Navbar } from "@/components/navbar";
import ProblemSolution from "@/components/problem-solution";
import Pricing from "@/components/pricing";
import SimpleSteps from "@/components/simple-steps";

export default function Home() {
  return (
    <div>
      <Navbar />
      <Hero />
      <ClientLogos />
      <AgenciesSection />
      <ProblemSolution />
      <Features />
      <MagicSection />
      <MoreFeatures />
      <ContentPreview />
      <SimpleSteps variant="light" />
      <Pricing />
      <FAQ />
      <SimpleSteps variant="dark" showSocialProof={false} />
      <Footer />
    </div>
  );
}
