"use client";

import { PricingTable } from "@clerk/nextjs";
import SidebarLayout from "../page";

export default function AccountPage() {
  return (
    <SidebarLayout breadcrumbPage="Pricing">
      <div className="max-w-4xl mx-auto py-10 px-6">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-900">
            Upgrade Your Plan
          </h1>
          <p className="text-gray-500 mt-2 max-w-lg mx-auto">
            Choose the plan that fits your needs. Upgrade anytime to unlock
            premium SEO automation, integrations, and publishing features.
          </p>
        </div>

        <div className="relative rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>

          <div className="p-8">
            <PricingTable newSubscriptionRedirectUrl="/dashboard/home" />
          </div>
        </div>

        <div className="text-center mt-12">
          <p className="text-sm text-gray-500">
            Have questions about billing or plans?{" "}
            <a
              href="/dashboard/home"
              className="text-blue-600 hover:underline font-medium"
            >
              Contact support
            </a>
            .
          </p>
        </div>
      </div>
    </SidebarLayout>
  );
}
