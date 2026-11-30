import React from "react";
import Layout from "../components/Layout";
import Footer from "../components/Footer";
import { UserData } from "../context/User";
import { FaCheck, FaCrown } from "react-icons/fa";

const TIERS = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    tagline: "Ad-free open Audius streaming & personal playlists",
    features: [
      "Stream full open-source Audius tracks",
      "Create unlimited playlists & like songs",
      "Recently played history & queue controls",
    ],
  },
  {
    id: "premium",
    name: "Premium (Sandbox Tier)",
    price: "$0 (Dev)",
    tagline: "Persisted membership tier in MongoDB for testing tier states",
    features: [
      "Everything in Free tier",
      "Priority badge on Navbar & Profile",
      "Persisted plan state via PUT /api/user/plan",
    ],
  },
];

const ExplorePremium = () => {
  const { user, updatePlan, btnLoading } = UserData();
  const currentPlan = user?.plan || "free";

  return (
    <Layout>
      <div className="max-w-4xl mx-auto py-6">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 text-green-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <FaCrown />
            <span>Membership Plans</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-2">
            Choose Your Listening Plan
          </h1>
          <p className="text-sm text-gray-400">
            Your active tier is saved directly to your user profile in MongoDB.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {TIERS.map((tier) => {
            const isCurrent = currentPlan === tier.id;
            return (
              <div
                key={tier.id}
                className={`p-6 rounded-2xl border flex flex-col justify-between transition ${
                  isCurrent
                    ? "bg-[#1a261e] border-green-500"
                    : "bg-[#181818] border-white/10"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="text-xl font-bold">{tier.name}</h2>
                    {isCurrent && (
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-green-500 text-black">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-2xl font-bold text-green-400 mb-2">
                    {tier.price}
                  </p>
                  <p className="text-xs text-gray-400 mb-5">{tier.tagline}</p>

                  <ul className="flex flex-col gap-2.5 text-sm text-gray-200 mb-6">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2">
                        <FaCheck className="text-green-400 shrink-0" size={12} />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  disabled={isCurrent || btnLoading}
                  onClick={() => updatePlan(tier.id)}
                  className={`w-full py-2.5 rounded-full font-bold text-sm transition ${
                    isCurrent
                      ? "bg-white/10 text-gray-400 cursor-default"
                      : "bg-green-500 text-black hover:bg-green-400"
                  }`}
                >
                  {isCurrent ? "Current Plan" : `Switch to ${tier.name}`}
                </button>
              </div>
            );
          })}
        </div>
        <Footer />
      </div>
    </Layout>
  );
};

export default ExplorePremium;
