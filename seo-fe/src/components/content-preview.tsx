"use client";

import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState } from "react";
import Link from "next/link";

const ContentPreview = () => {
  const [activeTab, setActiveTab] = useState("all");

  const tabs = [
    { value: "all", label: "All Content" },
    { value: "blog", label: "Blog Post" },
    { value: "seo", label: "SEO" },
    { value: "page", label: "Page" },
    { value: "other", label: "Other" },
  ];

  return (
    <div className="w-full py-20 px-6 bg-white bg-light-purple-tint">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#1A1A2E]">
            See What Your Content Could Look Like
          </h2>
          <p className="mt-4 text-lg text-[#6B7280] max-w-2xl mx-auto">
            Uplift helps you rank on Google, ChatGPT, and other search engines
            by automating your content creation and SEO.
          </p>
        </div>

        <div className="flex justify-center mb-8">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="bg-white border border-gray-200 rounded-full p-1">
              {tabs.map((tab) => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className={`rounded-full ${
                    activeTab === tab.value
                      ? "bg-gradient-to-r from-[#FF6B9D] to-[#FF8C42] text-white"
                      : "text-[#6B7280]"
                  }`}
                >
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-lg p-8 mb-8">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div className="aspect-video bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center">
              <p className="text-gray-400">Content Preview Image</p>
            </div>
            <div>
              <h3 className="text-2xl font-bold text-[#1A1A2E] mb-4">
                Lorem ipsum dolor sit amet consectetur.
              </h3>
              <p className="text-[#6B7280] mb-6">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do
                eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut
                enim ad minim veniam, quis nostrud exercitation ullamco laboris.
              </p>
            </div>
          </div>
        </div>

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
      </div>
    </div>
  );
};

export default ContentPreview;

