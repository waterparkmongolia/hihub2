/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import TopNav from "./components/TopNav";
import BottomNav from "./components/BottomNav";
import ProfileHeader from "./components/ProfileHeader";
import MVPStats from "./components/MVPStats";
import PricingPage from "./components/PricingPage";
import AuthPage from "./components/AuthPage";
import AskForHelpPage from "./components/AskForHelpPage";
import AskForChancePage from "./components/AskForChancePage";
import AskForInvestPage from "./components/AskForInvestPage";
import { auth, db } from "./lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";
import { Loader2 } from "lucide-react";

export default function App() {
  const [view, setView] = useState<"profile" | "pricing" | "ask-for-help" | "ask-for-chance" | "ask-for-invest">("profile");
  const [plan, setPlan] = useState<"basic" | "pro" | "prime">("basic");
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeSnapshot: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (user) {
        unsubscribeSnapshot = onSnapshot(doc(db, "users", user.uid), (doc) => {
          if (doc.exists()) {
            const data = doc.data();
            setUserData({ ...data, uid: user.uid });
            setPlan(data.plan || "basic");
          } else {
            setUserData(null);
          }
          setLoading(false);
        }, (error) => {
          console.error("Error fetching user data:", error);
          setLoading(false);
        });
      } else {
        if (unsubscribeSnapshot) unsubscribeSnapshot();
        setUserData(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeSnapshot) unsubscribeSnapshot();
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!userData) {
    return <AuthPage onAuthComplete={(data) => setUserData(data)} />;
  }

  return (
    <div className="min-h-screen bg-white font-sans text-gray-900 pb-32">
      {view === "profile" ? (
        <>
          <TopNav onPricingClick={() => setView("pricing")} />
          
          <main className="pt-16">
            <ProfileHeader isPro={plan !== "basic"} userData={userData} />
            <MVPStats plan={plan} userData={userData} />
          </main>

          <BottomNav 
            onAskForHelp={() => setView("ask-for-help")} 
            onAskForChance={() => setView("ask-for-chance")}
            onAskForInvest={() => setView("ask-for-invest")}
          />
        </>
      ) : view === "pricing" ? (
        <PricingPage 
          onBack={() => setView("profile")} 
          isPro={plan !== "basic"}
          onUpgrade={async (newPlan) => {
            setPlan(newPlan);
            try {
              await updateDoc(doc(db, "users", userData.uid), { plan: newPlan });
            } catch (error) {
              console.error("Error updating plan:", error);
            }
          }}
        />
      ) : view === "ask-for-help" ? (
        <AskForHelpPage 
          onBack={() => setView("profile")}
          userData={userData}
          plan={plan}
        />
      ) : view === "ask-for-chance" ? (
        <AskForChancePage 
          onBack={() => setView("profile")}
          userData={userData}
        />
      ) : (
        <AskForInvestPage 
          onBack={() => setView("profile")}
          userData={userData}
        />
      )}
    </div>
  );
}





