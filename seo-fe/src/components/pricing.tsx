"use client";

import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CircleCheck } from "lucide-react";
import { useState } from "react";
import Link from "next/link";

const plans = [
  {
    name: "Free",
    tagline: "For early birds",
    price: 0,
    features: [
      "Basic SEO analysis",
      "Limited keyword research",
      "Content optimization tips",
    ],
    buttonText: "Get Started",
    buttonVariant: "outline" as const,
  },
  {
    name: "Pro",
    tagline: "Most Popular",
    price: 39,
    features: [
      "Unlimited SEO analysis",
      "Advanced keyword research",
      "AI-powered content generation",
      "Real-time performance tracking",
      "Priority support",
    ],
    buttonText: "Get Started",
    buttonVariant: "gradient" as const,
  },
];

const Pricing = () => {
  const [selectedBillingPeriod, setSelectedBillingPeriod] = useState("monthly");

  return (
    <div
      id="pricing"
      className="w-full py-20 px-6 bg-dark-section text-white"
    >
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
            Simple pricing that scales with you
          </h2>
        </div>

        <div className="flex justify-center mb-10">
          <Tabs
            value={selectedBillingPeriod}
            onValueChange={setSelectedBillingPeriod}
          >
            <TabsList className="bg-white/10 border border-white/20 rounded-full p-1">
              <TabsTrigger
                value="monthly"
                className={`rounded-full ${
                  selectedBillingPeriod === "monthly"
                    ? "bg-white text-[#1A1A2E]"
                    : "text-white"
                }`}
              >
                Monthly
              </TabsTrigger>
              <TabsTrigger
                value="yearly"
                className={`rounded-full ${
                  selectedBillingPeriod === "yearly"
                    ? "bg-white text-[#1A1A2E]"
                    : "text-white"
                }`}
              >
                Yearly
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className="bg-white/5 rounded-xl p-8 border border-white/10"
            >
              <p className="text-sm text-gray-300 mb-2">{plan.tagline}</p>
              <h3 className="text-2xl font-bold mb-4">{plan.name}</h3>
              <div className="mb-6">
                <span className="text-4xl font-bold">
                  {plan.price === 0
                    ? "Free"
                    : `$${plan.price.toFixed(2)}`}
                </span>
                {plan.price > 0 && (
                  <span className="text-gray-300 ml-2">/ month</span>
                )}
              </div>
              <ul className="space-y-3 mb-8">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <CircleCheck className="h-5 w-5 text-green-400 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-300">{feature}</span>
                  </li>
                ))}
              </ul>
              <Button
                variant={plan.buttonVariant}
                size="lg"
                className={`w-full rounded-full ${
                  plan.buttonVariant === "outline"
                    ? "border-white text-white hover:bg-white hover:text-[#1A1A2E]"
                    : ""
                }`}
                asChild
              >
                <Link href="/sign-up">{plan.buttonText}</Link>
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Pricing;
