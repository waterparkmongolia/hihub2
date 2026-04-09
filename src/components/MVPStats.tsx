import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Wallet, ShieldCheck, Zap, Star, StarHalf, CreditCard, CheckCircle2, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatNumber, formatFullNumber } from "@/lib/utils";
import { db, handleFirestoreError, OperationType } from "@/src/lib/firebase";
import { doc, updateDoc, increment } from "firebase/firestore";
import axios from "axios";

interface MVPStatsProps {
  plan: "basic" | "pro" | "prime";
  userData: any;
}

export default function MVPStats({ plan, userData }: MVPStatsProps) {
  const [showFreeRating, setShowFreeRating] = useState(false);
  const [showPaidRating, setShowPaidRating] = useState(false);
  const [userRating, setUserRating] = useState(50);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [paymentData, setPaymentData] = useState<any>(null);
  
  const craFreeTotal = userData?.craFreeTotal || 0;
  const craFreeCount = userData?.craFreeCount || 0;
  const craFreeValue = craFreeCount > 0 ? Math.round(craFreeTotal / craFreeCount) : 0;

  const craPaidTotal = userData?.craPaidTotal || 0;
  const craPaidCount = userData?.craPaidCount || 0;
  const craPaidValue = craPaidCount > 0 ? Math.round(craPaidTotal / craPaidCount) : 0;
  
  const traValue = 0; // 0-100
  
  useEffect(() => {
    let interval: any;
    if (showPaidRating && paymentData?.invoice_id) {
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
  }, [showPaidRating, paymentData]);

  const handleRate = async (isPaidRating: boolean = false) => {
    setIsSubmitting(true);
    try {
      const userRef = doc(db, "users", userData.uid);
      if (isPaidRating) {
        await updateDoc(userRef, {
          craPaidTotal: increment(userRating),
          craPaidCount: increment(1)
        });
      } else {
        await updateDoc(userRef, {
          craFreeTotal: increment(userRating),
          craFreeCount: increment(1)
        });
      }
      setShowFreeRating(false);
      setShowPaidRating(false);
      setIsPaid(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${userData.uid}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePayment = async () => {
    setIsSubmitting(true);
    try {
      const response = await axios.post("/api/qpay/invoice", {
        amount: 5000,
        description: `CRA Paid Rating for ${userData.username}`
      });
      setPaymentData(response.data);
    } catch (error) {
      console.error("Payment error:", error);
      alert("Төлбөрийн нэхэмжлэх үүсгэхэд алдаа гарлаа.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePaymentComplete = () => {
    setIsPaid(true);
    setPaymentData(null);
  };

  const getMVPErkh = () => {
    if (plan === "prime") return formatFullNumber(100000) + "₮";
    if (plan === "pro") return formatFullNumber(1000) + "₮";
    return "0₮";
  };

  const getCRAGrade = (val: number) => {
    if (val <= 10) return "F";
    if (val <= 20) return "D";
    if (val <= 30) return "C-";
    if (val <= 40) return "C";
    if (val <= 50) return "B-";
    if (val <= 60) return "B";
    if (val <= 70) return "A-";
    if (val <= 80) return "A";
    if (val <= 90) return "S";
    return "SS";
  };

  const getTRALabel = (val: number) => {
    if (val <= 10) return "Beginner";
    if (val <= 20) return "Learning";
    if (val <= 30) return "Developing";
    if (val <= 40) return "Improving";
    if (val <= 50) return "Average";
    if (val <= 60) return "Capable";
    if (val <= 70) return "Skilled";
    if (val <= 80) return "Advanced";
    if (val <= 90) return "Expert";
    return "Master";
  };

  return (
    <div className="px-6 py-8 max-w-md mx-auto">
      <div className="grid grid-cols-2 gap-3">
        {/* MVP Эрх */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="border-none shadow-sm bg-blue-50/50 h-full">
            <CardHeader className="p-3 pb-1">
              <CardTitle className="text-[9px] uppercase tracking-wider font-bold text-blue-900 flex items-center gap-1">
                <Wallet className="w-2.5 h-2.5" />
                MVP Эрх
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-0">
              <div className="text-lg font-black text-blue-900">{getMVPErkh()}</div>
            </CardContent>
          </Card>
        </motion.div>

        {/* MVP Average */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="border-none shadow-sm bg-gray-50/50 h-full">
            <CardHeader className="p-3 pb-1">
              <CardTitle className="text-[9px] uppercase tracking-wider font-bold text-gray-900 flex items-center gap-1">
                <Users className="w-2.5 h-2.5" />
                MVP Average
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-0">
              <div className="text-lg font-black text-gray-900">{formatFullNumber(userData?.supportedAmount || 0)}₮</div>
              <div className="text-[9px] text-gray-400">0 хүн</div>
            </CardContent>
          </Card>
        </motion.div>

        {/* CRA Free */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          onClick={() => setShowFreeRating(true)}
          className="cursor-pointer"
        >
          <Card className="border-none shadow-sm bg-indigo-50/50 h-full hover:bg-indigo-100/50 transition-colors">
            <CardHeader className="p-3 pb-1">
              <CardTitle className="text-[9px] uppercase tracking-wider font-bold text-indigo-900 flex items-center gap-1">
                <ShieldCheck className="w-2.5 h-2.5" />
                CRA Free
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-0">
              <div className="flex items-baseline gap-1.5">
                <div className="text-lg font-black text-indigo-900">{craFreeValue}</div>
                <Badge className="bg-indigo-600 text-[8px] py-0 px-1 h-3.5">
                  {getCRAGrade(craFreeValue)}
                </Badge>
              </div>
              <div className="text-[9px] text-indigo-400">{craFreeCount} хүн</div>
            </CardContent>
          </Card>
        </motion.div>

        {/* CRA Paid */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          onClick={() => setShowPaidRating(true)}
          className="cursor-pointer"
        >
          <Card className="border-none shadow-sm bg-amber-50/50 h-full hover:bg-amber-100/50 transition-colors border border-amber-100/50">
            <CardHeader className="p-3 pb-1">
              <CardTitle className="text-[9px] uppercase tracking-wider font-bold text-amber-900 flex items-center gap-1">
                <CreditCard className="w-2.5 h-2.5" />
                CRA Paid
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-0">
              <div className="flex items-baseline gap-1.5">
                <div className="text-lg font-black text-amber-900">{craPaidValue}</div>
                <Badge className="bg-amber-600 text-[8px] py-0 px-1 h-3.5">
                  {getCRAGrade(craPaidValue)}
                </Badge>
              </div>
              <div className="text-[9px] text-amber-400">{craPaidCount} хүн</div>
            </CardContent>
          </Card>
        </motion.div>

        {/* TRA Rating */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="col-span-2"
        >
          <Card className="border-none shadow-sm bg-emerald-50/50 h-full">
            <CardHeader className="p-3 pb-1">
              <CardTitle className="text-[9px] uppercase tracking-wider font-bold text-emerald-900 flex items-center gap-1">
                <Zap className="w-2.5 h-2.5" />
                TRA
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-0 flex items-center justify-between">
              <div className="text-lg font-black text-emerald-900">{traValue}</div>
              <div className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">
                {getTRALabel(traValue)}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* CRA Paid Rating Modal */}
      <Dialog open={showPaidRating} onOpenChange={setShowPaidRating}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-amber-600" />
              CRA Paid Үнэлгээ
            </DialogTitle>
            <DialogDescription>
              Төлбөр төлөн баталгаажсан үнэлгээ өгөх. Энэ үнэлгээ нь дундаж оноонд 2 дахин илүү нөлөөлнө.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-6 flex flex-col items-center gap-6">
            {!isPaid ? (
              <div className="w-full space-y-4">
                {!paymentData ? (
                  <>
                    <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 text-center">
                      <p className="text-xs text-amber-700 font-medium mb-1">Үнэлгээний хураамж</p>
                      <p className="text-2xl font-black text-amber-900">5,000₮</p>
                    </div>
                    <Button 
                      onClick={handlePayment}
                      disabled={isSubmitting}
                      className="w-full bg-amber-500 hover:bg-amber-600 h-12 rounded-xl font-bold gap-2"
                    >
                      {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Төлбөр төлөх (QPay)"}
                    </Button>
                  </>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1 custom-scrollbar">
                      {paymentData.urls?.map((bank: any, index: number) => (
                        <a
                          key={index}
                          href={bank.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex flex-col items-center gap-1 p-1.5 rounded-lg border border-gray-100 hover:bg-gray-50 transition-all"
                        >
                          <img 
                            src={bank.logo} 
                            alt={bank.name} 
                            className="w-6 h-6 rounded object-contain"
                            referrerPolicy="no-referrer"
                          />
                          <span className="text-[7px] font-medium text-gray-500 text-center line-clamp-1">
                            {bank.description}
                          </span>
                        </a>
                      ))}
                    </div>
                    
                    <div className="flex flex-col items-center gap-3 pt-2 border-t border-gray-100">
                      {paymentData.qr_image && (
                        <img src={paymentData.qr_image} alt="QR" className="w-32 h-32 border rounded-lg p-2" />
                      )}
                      <Button 
                        variant="outline" 
                        size="sm"
                        className="text-[10px] h-8 rounded-lg"
                        onClick={handlePaymentComplete}
                      >
                        Төлбөр төлсөн (Demo)
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="w-full space-y-6">
                <div className="flex items-center gap-2 p-3 bg-green-50 rounded-xl border border-green-100 justify-center">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span className="text-xs text-green-700 font-bold">Төлбөр баталгаажлаа</span>
                </div>

                <div className="flex flex-col items-center gap-4">
                  <div className="text-4xl font-black text-indigo-900">{userRating}</div>
                  <input 
                    type="range" 
                    min="1" 
                    max="100" 
                    value={userRating}
                    onChange={(e) => setUserRating(parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                  <Button 
                    onClick={() => handleRate(true)}
                    disabled={isSubmitting}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 h-12 rounded-xl font-bold"
                  >
                    Үнэлгээг илгээх
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={showFreeRating} onOpenChange={setShowFreeRating}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
              CRA Free Үнэлгээ өгөх
            </DialogTitle>
            <DialogDescription>
              Та энэ хэрэглэгчид 1-ээс 100 хүртэлх оноогоор үнэгүй үнэлгээ өгнө үү.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-8 flex flex-col items-center gap-8">
            <div className="relative w-40 h-40 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="80"
                  cy="80"
                  r="72"
                  stroke="currentColor"
                  strokeWidth="12"
                  fill="transparent"
                  className="text-gray-100"
                />
                <circle
                  cx="80"
                  cy="80"
                  r="72"
                  stroke="currentColor"
                  strokeWidth="12"
                  fill="transparent"
                  strokeDasharray={452.4}
                  strokeDashoffset={452.4 * (1 - userRating / 100)}
                  className="text-indigo-600 transition-all duration-300"
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-black text-indigo-900">{userRating}</span>
                <span className="text-sm font-bold text-indigo-600 uppercase tracking-widest">{getCRAGrade(userRating)}</span>
              </div>
            </div>

            <div className="w-full space-y-4 px-4">
              <input 
                type="range" 
                min="1" 
                max="100" 
                value={userRating}
                onChange={(e) => setUserRating(parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
              <div className="flex justify-between text-[10px] font-bold text-gray-400 uppercase tracking-tighter">
                <span>Муу</span>
                <span>Дундаж</span>
                <span>Маш сайн</span>
              </div>
            </div>

            <div className="w-full p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-indigo-900">Одоогийн дундаж:</span>
                <span className="text-lg font-black text-indigo-600">{craFreeValue}</span>
              </div>
              <p className="text-[10px] text-indigo-400 leading-tight">
                Нийт {craFreeCount} хүн үнэлгээ өгсөн байна.
              </p>
            </div>
          </div>

          <DialogFooter className="flex flex-col gap-2">
            <Button 
              onClick={() => handleRate(false)} 
              disabled={isSubmitting}
              className="w-full bg-indigo-600 hover:bg-indigo-700 h-12 rounded-xl text-sm font-bold shadow-lg shadow-indigo-100"
            >
              {isSubmitting ? "Түр хүлээнэ үү..." : "Үнэлгээ өгөх"}
            </Button>
            <Button 
              variant="ghost" 
              onClick={() => setShowFreeRating(false)} 
              className="w-full text-gray-400 text-xs"
            >
              Болих
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}



