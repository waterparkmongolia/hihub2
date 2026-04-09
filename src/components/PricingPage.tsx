import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, X, ArrowLeft, Loader2, ExternalLink } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useState, useEffect } from "react";
import axios from "axios";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { formatFullNumber } from "@/lib/utils";

interface PricingPageProps {
  onBack: () => void;
  isPro: boolean;
  onUpgrade: (plan: "pro" | "prime") => void;
}

interface BankLink {
  name: string;
  description: string;
  link: string;
  logo: string;
}

export default function PricingPage({ onBack, isPro, onUpgrade }: PricingPageProps) {
  const [loading, setLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [selectedPlan, setSelectedPlan] = useState<"pro" | "prime" | null>(null);

  useEffect(() => {
    let interval: any;
    if (showPaymentModal && paymentData?.invoice_id) {
      interval = setInterval(async () => {
        try {
          const response = await axios.post("/api/qpay/check", {
            invoice_id: paymentData.invoice_id,
            is_mock: paymentData.is_mock
          });
          if (response.data.invoice_status === "PAID") {
            handlePaymentComplete();
            clearInterval(interval);
          }
        } catch (error) {
          console.error("Polling error:", error);
        }
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [showPaymentModal, paymentData]);

  const handleUpgrade = async (amount: number, planName: "pro" | "prime") => {
    setLoading(true);
    setSelectedPlan(planName);
    try {
      const response = await axios.post("/api/qpay/invoice", {
        amount: amount,
        description: `HiHub ${planName.toUpperCase()} Membership Upgrade`
      });
      
      const data = response.data;
      setPaymentData(data);
      setShowPaymentModal(true);
      setLoading(false);
    } catch (error: any) {
      const errorMsg = error.response?.data?.detail || error.message;
      console.error("Payment error:", errorMsg);
      alert(`Payment failed: ${JSON.stringify(errorMsg)}`);
      setLoading(false);
    }
  };

  const handlePaymentComplete = () => {
    if (selectedPlan) {
      onUpgrade(selectedPlan);
    }
    setShowPaymentModal(false);
    onBack();
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-20 pb-12 px-6">
      <div className="max-w-md mx-auto">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Profile
        </button>

        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-900">Choose Your Plan</h1>
          <p className="text-gray-500 mt-2">Unlock premium features and support more people.</p>
        </div>

        <div className="space-y-6">
          {/* Basic Plan */}
          <motion.div
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
          >
            <Card className={`border-2 ${!isPro ? 'border-blue-600 shadow-md' : 'border-transparent shadow-sm'}`}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-xl font-bold">Basic</CardTitle>
                  {!isPro && <Badge className="bg-blue-600">Current</Badge>}
                </div>
                <div className="text-2xl font-bold mt-2">0₮ <span className="text-sm font-normal text-gray-500">/ forever</span></div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-3">
                  <li className="flex items-center gap-3 text-sm text-gray-600">
                    <Check className="w-4 h-4 text-green-500" />
                    Ask for Help - 1 Day
                  </li>
                  <li className="flex items-center gap-3 text-sm text-gray-400">
                    <X className="w-4 h-4 text-red-300" />
                    Ask for Invest - No
                  </li>
                  <li className="flex items-center gap-3 text-sm text-gray-400">
                    <X className="w-4 h-4 text-red-300" />
                    Super Support - No
                  </li>
                  <li className="flex items-center gap-3 text-sm text-gray-600">
                    <Check className="w-4 h-4 text-green-500" />
                    MVP Эрх - {formatFullNumber(0)}₮
                  </li>
                </ul>
              </CardContent>
            </Card>
          </motion.div>

          {/* Pro Plan */}
          <motion.div
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
          >
            <Card className={`border-2 ${isPro ? 'border-blue-600 shadow-md' : 'border-transparent shadow-sm'}`}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-xl font-bold text-indigo-900">Pro</CardTitle>
                  {isPro && <Badge className="bg-blue-600">Current</Badge>}
                </div>
                <div className="text-2xl font-bold mt-2 text-indigo-900">12,000₮ <span className="text-sm font-normal text-gray-500">/ year</span></div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-3">
                  <li className="flex items-center gap-3 text-sm text-gray-600">
                    <Check className="w-4 h-4 text-green-500" />
                    Ask for Help - 1 Year
                  </li>
                  <li className="flex items-center gap-3 text-sm text-gray-400">
                    <X className="w-4 h-4 text-red-300" />
                    Ask for Invest - No
                  </li>
                  <li className="flex items-center gap-3 text-sm text-gray-600">
                    <Check className="w-4 h-4 text-green-500" />
                    Super Support - Yes
                  </li>
                  <li className="flex items-center gap-3 text-sm text-gray-600">
                    <Check className="w-4 h-4 text-green-500" />
                    MVP Эрх - {formatFullNumber(1000)}₮
                  </li>
                </ul>
                
                {!isPro && (
                  <Button 
                    onClick={() => handleUpgrade(12000, "pro")}
                    disabled={loading}
                    className="w-full mt-4 bg-indigo-600 hover:bg-indigo-700 text-white h-12 rounded-xl"
                  >
                    {loading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      "Upgrade to Pro"
                    )}
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Prime Plan */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="border-2 border-amber-400 shadow-lg relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-amber-400 text-white text-[10px] font-bold px-3 py-1 rounded-bl-lg uppercase tracking-wider">
                Best Value
              </div>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-xl font-bold text-amber-900">Prime</CardTitle>
                </div>
                <div className="text-2xl font-bold mt-2 text-amber-900">1,200,000₮ <span className="text-sm font-normal text-gray-500">/ year</span></div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-3">
                  <li className="flex items-center gap-3 text-sm text-gray-600">
                    <Check className="w-4 h-4 text-green-500" />
                    Ask for Help - Yes
                  </li>
                  <li className="flex items-center gap-3 text-sm text-gray-600">
                    <Check className="w-4 h-4 text-green-500" />
                    Ask for Invest - Yes
                  </li>
                  <li className="flex items-center gap-3 text-sm text-gray-600">
                    <Check className="w-4 h-4 text-green-500" />
                    Super Support - Yes
                  </li>
                  <li className="flex items-center gap-3 text-sm text-gray-600">
                    <Check className="w-4 h-4 text-green-500" />
                    MVP Эрх - {formatFullNumber(100000)}₮
                  </li>
                </ul>
                
                {!isPro && (
                  <Button 
                    onClick={() => handleUpgrade(1200000, "prime")}
                    disabled={loading}
                    className="w-full mt-4 bg-amber-500 hover:bg-amber-600 text-white h-12 rounded-xl shadow-md"
                  >
                    {loading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      "Upgrade to Prime"
                    )}
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>


      {/* Payment Modal */}
      <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Төлбөр төлөх</DialogTitle>
            <DialogDescription>
              Доорх банкны апп-уудаас сонгон төлбөрөө төлнө үү.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid grid-cols-3 gap-2 py-4 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
            {paymentData?.urls?.map((bank: any, index: number) => (
              <a
                key={index}
                href={bank.link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-1.5 p-2 rounded-lg border border-gray-100 hover:bg-gray-50 transition-all group"
              >
                <img 
                  src={bank.logo} 
                  alt={bank.name} 
                  className="w-8 h-8 rounded-md object-contain"
                  referrerPolicy="no-referrer"
                />
                <span className="text-[8px] font-medium text-gray-500 text-center group-hover:text-blue-600 line-clamp-1">
                  {bank.description}
                </span>
              </a>
            ))}
            
            {/* Mock Banks for Demo if no real URLs */}
            {!paymentData?.urls && (
              <>
                <div className="col-span-3 p-3 bg-amber-50 border border-amber-100 rounded-lg mb-1">
                  <p className="text-[10px] text-amber-700 font-medium">Demo Mode: Real bank links will appear here when QPay is configured.</p>
                </div>
                {['Khan', 'TDB', 'Golomt', 'State', 'Xac', 'Capitron', 'Arig', 'Bogd'].map((bank) => (
                  <button
                    key={bank}
                    onClick={() => {
                      alert(`${bank} апп руу үсэрлээ...`);
                      handlePaymentComplete();
                    }}
                    className="flex flex-col items-center gap-1.5 p-2 rounded-lg border border-gray-100 hover:bg-gray-50 transition-all"
                  >
                    <div className="w-8 h-8 bg-gray-100 rounded-md flex items-center justify-center text-[10px] font-bold text-gray-400">
                      {bank[0]}
                    </div>
                    <span className="text-[9px] font-medium text-gray-500">{bank}</span>
                  </button>
                ))}
              </>
            )}
          </div>

          <div className="flex flex-col items-center gap-4 pt-4 border-t border-gray-100">
            {paymentData?.qr_image && (
              <div className="p-4 bg-white rounded-xl border-2 border-gray-50 shadow-sm">
                <img src={paymentData.qr_image} alt="QR Code" className="w-40 h-40" />
              </div>
            )}
            <Button 
              variant="ghost" 
              className="text-xs text-gray-400"
              onClick={handlePaymentComplete}
            >
              Төлбөр төлсөн (Demo)
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

