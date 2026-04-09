import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  ArrowLeft, 
  Send, 
  ThumbsUp, 
  ThumbsDown, 
  Heart, 
  Diamond, 
  Award, 
  Shield, 
  Star,
  Loader2,
  PlusCircle,
  Clock,
  CheckCircle2,
  Lock
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { db, auth, handleFirestoreError, OperationType } from "@/src/lib/firebase";
import { 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  serverTimestamp, 
  doc, 
  updateDoc, 
  increment,
  Timestamp
} from "firebase/firestore";
import axios from "axios";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface AskForHelpPageProps {
  onBack: () => void;
  userData: any;
  plan: "basic" | "pro" | "prime";
}

interface HelpRequest {
  id: string;
  uid: string;
  username: string;
  userNumber: number;
  content: string;
  type: "free" | "paid";
  amount: number;
  tier: "Basic" | "Bronze" | "Silver" | "Gold" | "Diamond";
  likes: number;
  dislikes: number;
  hearts: number;
  interactionCount: number;
  createdAt: any;
  expiresAt?: any;
}

export default function AskForHelpPage({ onBack, userData, plan }: AskForHelpPageProps) {
  const [content, setContent] = useState("");
  const [requestType, setRequestType] = useState<"free" | "paid">("free");
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentData, setPaymentData] = useState<any>(null);

  useEffect(() => {
    const q = query(collection(db, "requests"), orderBy("amount", "desc"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reqs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as HelpRequest));
      // Filter out expired free requests
      const now = new Date();
      const filtered = reqs.filter(r => {
        if (r.type === "free" && r.expiresAt) {
          try {
            return r.expiresAt.toDate() > now;
          } catch (e) {
            return true;
          }
        }
        return true;
      });
      setRequests(filtered);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "requests");
    });
    return () => unsubscribe();
  }, []);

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

  const handlePayment = async (amount: number) => {
    setLoading(true);
    setPaidAmount(amount);
    try {
      const response = await axios.post("/api/qpay/invoice", {
        amount: amount,
        description: `HiHub Help Request Activation`
      });
      setPaymentData(response.data);
      setShowPaymentModal(true);
    } catch (error) {
      console.error("Payment error:", error);
      alert("Төлбөрийн нэхэмжлэх үүсгэхэд алдаа гарлаа.");
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentComplete = () => {
    setIsPaid(true);
    setShowPaymentModal(false);
  };

  const handleSubmit = async () => {
    if (!content.trim()) return;
    if (requestType === "paid" && !isPaid) return;

    setLoading(true);
    try {
      const tier = requestType === "free" ? "Basic" : 
                   paidAmount === 1000 ? "Bronze" :
                   paidAmount === 5000 ? "Silver" :
                   paidAmount === 10000 ? "Gold" : "Diamond";

      const expiresAt = requestType === "free" ? new Date(Date.now() + 24 * 60 * 60 * 1000) : null;

      await addDoc(collection(db, "requests"), {
        uid: userData.uid,
        username: userData.username,
        userNumber: userData.userNumber,
        interactionCount: (userData.interactionCount || 0) + 1,
        content,
        type: requestType,
        amount: requestType === "free" ? 0 : paidAmount,
        tier,
        likes: 0,
        dislikes: 0,
        hearts: 0,
        createdAt: serverTimestamp(),
        expiresAt: expiresAt ? Timestamp.fromDate(expiresAt) : null
      });

      // Update user interaction count
      const userRef = doc(db, "users", userData.uid);
      await updateDoc(userRef, {
        interactionCount: increment(1)
      });

      setContent("");
      setRequestType("free");
      setPaidAmount(0);
      setIsPaid(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "requests");
    } finally {
      setLoading(false);
    }
  };

  const handleReaction = async (id: string, field: "likes" | "dislikes" | "hearts") => {
    try {
      const reqRef = doc(db, "requests", id);
      await updateDoc(reqRef, {
        [field]: increment(1)
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `requests/${id}`);
    }
  };

  const handleHelp = async (requestId: string, amount: number) => {
    try {
      const userRef = doc(db, "users", userData.uid);
      await updateDoc(userRef, {
        interactionCount: increment(1),
        supportedAmount: increment(amount),
        hasHelped: true
      });
      const reqRef = doc(db, "requests", requestId);
      await updateDoc(reqRef, {
        hearts: increment(1)
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${userData.uid}`);
    }
  };

  const getTierColor = (tier: string) => {
    switch (tier) {
      case "Diamond": return "bg-cyan-500 text-white shadow-cyan-200";
      case "Gold": return "bg-amber-400 text-white shadow-amber-200";
      case "Silver": return "bg-gray-400 text-white shadow-gray-100";
      case "Bronze": return "bg-orange-400 text-white shadow-orange-200";
      default: return "bg-blue-500 text-white shadow-blue-200";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-40 px-6 py-4">
        <div className="max-w-md mx-auto flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <h1 className="text-xl font-bold text-gray-900">Ask for Help</h1>
        </div>
      </header>

      <main className="max-w-md mx-auto px-6 py-6 space-y-8">
        {/* Input Section */}
        <Card className="border-none shadow-sm overflow-hidden relative">
          {!userData.hasHelped && (
            <div 
              className="absolute inset-0 bg-white/80 backdrop-blur-[3px] z-20 flex flex-col items-center justify-center cursor-pointer group p-6"
              onClick={() => alert("Та хүсэлт явуулахын тулд эхлээд хэн нэгэнд туслах ёстой!")}
            >
              <motion.div 
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                whileHover={{ scale: 1.05 }}
                className="w-16 h-16 bg-blue-600 rounded-2xl shadow-xl shadow-blue-200 flex items-center justify-center mb-4"
              >
                <Lock className="w-8 h-8 text-white" />
              </motion.div>
              <h3 className="text-sm font-bold text-gray-900 mb-2 text-center">
                Та хүсэлт явуулахын тулд эхлээд хэн нэгэнд туслах ёстой!
              </h3>
              <p className="text-[10px] text-gray-500 mb-6 text-center max-w-[200px]">
                Бусдад тусалснаар таны эрх нээгдэж, та өөрийн хүсэлтээ илгээх боломжтой болно.
              </p>
              <Button 
                variant="outline" 
                className="rounded-full border-blue-200 text-blue-600 hover:bg-blue-50 text-xs h-9 px-6"
                onClick={(e) => {
                  e.stopPropagation();
                  document.getElementById('requests-list')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                Одоо туслах
              </Button>
            </div>
          )}
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-gray-900">Шинэ хүсэлт оруулах</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea 
              placeholder="Та юунд тусламж хэрэгтэй байна вэ?"
              className="min-h-[100px] rounded-xl border-gray-100 focus:ring-blue-500"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
            
            <div className="flex gap-2">
              <Button 
                variant={requestType === "free" ? "default" : "outline"}
                onClick={() => { setRequestType("free"); setIsPaid(false); }}
                className={`flex-1 rounded-xl h-10 text-xs ${requestType === "free" ? "bg-blue-600" : "border-gray-200"}`}
              >
                Үнэгүй (1 өдөр)
              </Button>
              <Button 
                variant={requestType === "paid" ? "default" : "outline"}
                onClick={() => setRequestType("paid")}
                className={`flex-1 rounded-xl h-10 text-xs ${requestType === "paid" ? "bg-amber-500" : "border-gray-200"}`}
              >
                Төлбөртэй
              </Button>
            </div>

            <AnimatePresence>
              {requestType === "paid" && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="space-y-3 overflow-hidden"
                >
                  <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Дүн сонгох</p>
                  <div className="grid grid-cols-2 gap-2">
                    {[1000, 5000, 10000, 20000].map((amt) => (
                      <Button
                        key={amt}
                        variant={paidAmount === amt ? "default" : "outline"}
                        onClick={() => handlePayment(amt)}
                        className={`rounded-xl h-10 text-xs ${paidAmount === amt ? "bg-amber-500" : "border-gray-100"}`}
                      >
                        {amt.toLocaleString()}₮
                      </Button>
                    ))}
                  </div>
                  {isPaid && (
                    <div className="flex items-center gap-2 p-3 bg-green-50 rounded-xl border border-green-100">
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                      <span className="text-xs text-green-700 font-medium">Төлбөр амжилттай төлөгдлөө</span>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <Button 
              className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-xl gap-2 shadow-lg shadow-blue-100"
              disabled={loading || !content.trim() || (requestType === "paid" && !isPaid)}
              onClick={() => {
                if (!userData.hasHelped) {
                  alert("Та хүсэлт явуулахын тулд эхлээд хэн нэгэнд туслах ёстой!");
                  return;
                }
                handleSubmit();
              }}
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                <>
                  <Send className="w-4 h-4" />
                  Хүсэлт явуулах
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Requests List */}
        <div className="space-y-4" id="requests-list">
          <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <PlusCircle className="w-4 h-4 text-blue-600" />
            Сүүлийн хүсэлтүүд
          </h2>
          
          <div className="space-y-4">
            {requests.map((req) => (
              <RequestCard 
                key={req.id} 
                request={req} 
                onReaction={handleReaction}
                onHelp={handleHelp}
                currentUserPlan={plan}
              />
            ))}
          </div>
        </div>
      </main>

      {/* Payment Modal */}
      <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Төлбөр төлөх</DialogTitle>
            <DialogDescription>
              Хүсэлтээ идэвхижүүлэхийн тулд {paidAmount.toLocaleString()}₮ төлнө үү.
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
                  {bank.name}
                </span>
              </a>
            ))}
          </div>
          {paymentData?.qr_image && (
            <div className="flex justify-center p-4">
              <img src={paymentData.qr_image} alt="QR" className="w-32 h-32 border rounded-xl p-2" />
            </div>
          )}
          <Button variant="ghost" className="text-xs text-gray-400" onClick={handlePaymentComplete}>
            Төлбөр төлсөн (Demo)
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface RequestCardProps {
  key?: string | number;
  request: HelpRequest;
  onReaction: (id: string, field: "likes" | "dislikes" | "hearts") => Promise<void>;
  onHelp: (requestId: string, amount: number) => Promise<void>;
  currentUserPlan: string;
}

function RequestCard({ request, onReaction, onHelp, currentUserPlan }: RequestCardProps) {
  const [showDetail, setShowDetail] = useState(false);
  const [showHeartOverlay, setShowHeartOverlay] = useState(false);
  const [isHelping, setIsHelping] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [paymentData, setPaymentData] = useState<any>(null);
  const mvpErkh = currentUserPlan === "prime" ? 100000 : currentUserPlan === "pro" ? 1000 : 0;

  const handleHeartClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowHeartOverlay(true);
    setShowSuccess(false);
    
    if (mvpErkh > 0) {
      try {
        const response = await axios.post("/api/qpay/invoice", {
          amount: mvpErkh,
          description: `Support for @${request.username}`
        });
        setPaymentData(response.data);
      } catch (error) {
        console.error("Error generating invoice:", error);
      }
    }
  };

  const handleTransfer = async () => {
    setIsHelping(true);
    try {
      await onHelp(request.id, mvpErkh);
      setShowSuccess(true);
      setTimeout(() => {
        setShowHeartOverlay(false);
        setShowSuccess(false);
      }, 3000);
    } finally {
      setIsHelping(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative"
    >
      <Card 
        className="border-none shadow-sm overflow-hidden relative cursor-pointer hover:ring-1 hover:ring-blue-100 transition-all"
        onClick={() => setShowDetail(true)}
      >
        {/* Tier Badge */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2">
          <div className={`px-4 py-1 rounded-b-xl text-[10px] font-bold uppercase tracking-widest shadow-sm ${
            request.tier === "Diamond" ? "bg-cyan-500 text-white" :
            request.tier === "Gold" ? "bg-amber-400 text-white" :
            request.tier === "Silver" ? "bg-gray-400 text-white" :
            request.tier === "Bronze" ? "bg-orange-400 text-white" :
            "bg-blue-500 text-white"
          }`}>
            {request.tier}
          </div>
        </div>

        <CardHeader className="pt-8 pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-xs font-bold text-gray-500">
                {request.username[0].toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xs font-bold text-gray-900">@{request.username}</p>
                  <div className="w-5 h-5 rounded-full bg-blue-50 flex items-center justify-center border border-blue-100">
                    <span className="text-[10px] font-bold text-blue-600">{request.interactionCount || 0}</span>
                  </div>
                </div>
                <p className="text-[10px] text-gray-400">№{request.userNumber}</p>
              </div>
            </div>
            {request.type === "free" && (
              <div className="flex items-center gap-1 text-[10px] text-gray-400">
                <Clock className="w-3 h-3" />
                <span>1 өдөр</span>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-700 leading-relaxed">{request.content}</p>
          
          <div className="flex items-center justify-between pt-2 border-t border-gray-50">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => onReaction(request.id, "likes")}
                className="flex items-center gap-1.5 text-gray-400 hover:text-blue-600 transition-colors"
              >
                <ThumbsUp className="w-4 h-4" />
                <span className="text-xs font-bold">{request.likes}</span>
              </button>
              <button 
                onClick={() => onReaction(request.id, "dislikes")}
                className="flex items-center gap-1.5 text-gray-400 hover:text-red-500 transition-colors"
              >
                <ThumbsDown className="w-4 h-4" />
                <span className="text-xs font-bold">{request.dislikes}</span>
              </button>
            </div>
            <button 
              onClick={handleHeartClick}
              className="flex items-center gap-1.5 text-gray-400 hover:text-pink-500 transition-colors"
            >
              <Heart className="w-4 h-4" />
              <span className="text-xs font-bold">{request.hearts}</span>
            </button>
          </div>
        </CardContent>

        {/* Heart Overlay */}
        <AnimatePresence>
          {showHeartOverlay && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute inset-0 bg-white/98 backdrop-blur-md z-50 flex flex-col items-center justify-center p-6 text-center"
            >
              <button 
                onClick={() => setShowHeartOverlay(false)}
                className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>
              
              {showSuccess ? (
                <motion.div 
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex flex-col items-center gap-4"
                >
                  <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mb-2">
                    <CheckCircle2 className="w-12 h-12 text-green-500" />
                  </div>
                  <h3 className="text-xl font-black text-gray-900">Дэмжлэг амжилттай!</h3>
                  <p className="text-sm text-gray-500">Таны дэмжлэг амжилттай орлоо. Баярлалаа!</p>
                </motion.div>
              ) : (
                <div className="w-full max-w-xs space-y-6">
                  <div className="flex flex-col items-center">
                    <div className="w-16 h-16 bg-pink-50 rounded-2xl flex items-center justify-center mb-4 shadow-sm">
                      <Heart className="w-8 h-8 text-pink-500 fill-pink-500" />
                    </div>
                    <h3 className="text-lg font-black text-gray-900">Дэмжлэг үзүүлэх</h3>
                    <p className="text-xs text-gray-500 mt-1">@{request.username}-д туслах</p>
                  </div>

                  {mvpErkh === 0 ? (
                    <div className="p-6 bg-gray-50 rounded-3xl border border-gray-100 space-y-3">
                      <p className="text-sm font-bold text-gray-900">Хэрэглэгчийн эрх 0₮ байна</p>
                      <p className="text-[10px] text-gray-400 leading-relaxed">
                        Туслах боломжгүй байна. Та эрхээ нэмэх эсвэл гишүүнчлэлээ ахиулна уу.
                      </p>
                      <Button variant="outline" className="w-full rounded-xl text-xs h-10 border-blue-200 text-blue-600">
                        Эрх нэмэх
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="p-4 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl text-white shadow-lg shadow-blue-100">
                        <p className="text-[10px] font-bold uppercase tracking-widest opacity-80 mb-1">Таны дэмжлэг</p>
                        <p className="text-2xl font-black">{mvpErkh.toLocaleString()}₮</p>
                      </div>

                      {paymentData ? (
                        <div className="space-y-4">
                          <div className="grid grid-cols-4 gap-2 max-h-32 overflow-y-auto p-1 custom-scrollbar">
                            {paymentData.urls?.map((bank: any, index: number) => (
                              <a
                                key={index}
                                href={bank.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex flex-col items-center gap-1 p-1.5 rounded-xl border border-gray-100 hover:bg-gray-50 transition-all"
                              >
                                <img 
                                  src={bank.logo} 
                                  alt={bank.name} 
                                  className="w-6 h-6 rounded-md object-contain"
                                  referrerPolicy="no-referrer"
                                />
                                <span className="text-[7px] font-bold text-gray-400 text-center line-clamp-1">
                                  {bank.name}
                                </span>
                              </a>
                            ))}
                          </div>
                          
                          <div className="flex flex-col items-center gap-3">
                            {paymentData.qr_image && (
                              <img src={paymentData.qr_image} alt="QR" className="w-24 h-24 border-2 border-gray-50 rounded-xl p-1" />
                            )}
                            <Button 
                              className="w-full bg-pink-500 hover:bg-pink-600 text-white rounded-2xl h-12 font-bold shadow-lg shadow-pink-100"
                              onClick={handleTransfer}
                              disabled={isHelping}
                            >
                              {isHelping ? <Loader2 className="w-5 h-5 animate-spin" /> : "Дэмжлэг илгээх"}
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center py-8">
                          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                          <p className="text-[10px] text-gray-400 mt-2">Банкны мэдээлэл ачаалж байна...</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
}

const X = ({ className, onClick }: { className?: string, onClick?: () => void }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width="24" 
    height="24" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
    onClick={onClick}
  >
    <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
  </svg>
);
