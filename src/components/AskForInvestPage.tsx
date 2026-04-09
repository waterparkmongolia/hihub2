import { useState, useEffect } from "react";
import { ArrowLeft, TrendingUp, Plus, Send, Wallet, Percent, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { motion, AnimatePresence } from "motion/react";
import { db, handleFirestoreError, OperationType } from "../lib/firebase";
import { collection, onSnapshot, addDoc, serverTimestamp, query, orderBy } from "firebase/firestore";
import { formatNumber } from "@/lib/utils";

interface Investment {
  id: string;
  uid: string;
  username: string;
  title: string;
  content: string;
  targetAmount: number;
  equityOffered: number;
  createdAt: any;
}

interface AskForInvestPageProps {
  onBack: () => void;
  userData: any;
}

export default function AskForInvestPage({ onBack, userData }: AskForInvestPageProps) {
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [equity, setEquity] = useState("");

  useEffect(() => {
    const q = query(collection(db, "investments"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const investData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Investment));
      setInvestments(investData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "investments");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleSubmit = async () => {
    if (!title || !content || !targetAmount) return;

    try {
      await addDoc(collection(db, "investments"), {
        uid: userData.uid,
        username: userData.username,
        title,
        content,
        targetAmount: Number(targetAmount),
        equityOffered: Number(equity),
        createdAt: serverTimestamp()
      });
      setShowForm(false);
      setTitle("");
      setContent("");
      setTargetAmount("");
      setEquity("");
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "investments");
    }
  };

  return (
    <div className="min-h-screen bg-white pb-20">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 -ml-2 hover:bg-gray-50 rounded-full transition-colors">
            <ArrowLeft className="w-5 h-5 text-gray-900" />
          </button>
          <h1 className="text-lg font-bold text-gray-900">Ask for Invest</h1>
        </div>
        <Button 
          onClick={() => setShowForm(!showForm)}
          size="sm" 
          className="rounded-full bg-green-600 hover:bg-green-700 h-9 px-4 gap-2"
        >
          {showForm ? "Болих" : <><Plus className="w-4 h-4" /> Шинэ</>}
        </Button>
      </header>

      <main className="px-6 py-8 max-w-md mx-auto space-y-8">
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <Card className="border-2 border-green-100 shadow-lg shadow-green-50/50">
                <CardHeader>
                  <CardTitle className="text-sm font-bold">Хөрөнгө оруулалт хүсэх</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-bold text-gray-400">Төслийн нэр</Label>
                    <Input 
                      placeholder="Жишээ: HiHub App" 
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="rounded-xl border-gray-100"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase font-bold text-gray-400">Төслийн танилцуулга</Label>
                    <Textarea 
                      placeholder="Төслийнхөө талаар дэлгэрэнгүй бичнэ үү..." 
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      className="rounded-xl border-gray-100 min-h-[100px]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-bold text-gray-400">Хэрэгцээт дүн (₮)</Label>
                      <Input 
                        type="number"
                        placeholder="10,000,000" 
                        value={targetAmount}
                        onChange={(e) => setTargetAmount(e.target.value)}
                        className="rounded-xl border-gray-100"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-bold text-gray-400">Хувь (%)</Label>
                      <Input 
                        type="number"
                        placeholder="10" 
                        value={equity}
                        onChange={(e) => setEquity(e.target.value)}
                        className="rounded-xl border-gray-100"
                      />
                    </div>
                  </div>
                  <Button 
                    onClick={handleSubmit}
                    className="w-full bg-green-600 hover:bg-green-700 h-11 rounded-xl font-bold gap-2"
                  >
                    <Send className="w-4 h-4" />
                    Илгээх
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-4">
          <div className="flex items-center gap-2 text-green-600">
            <TrendingUp className="w-5 h-5" />
            <h2 className="text-xl font-black uppercase tracking-tight">Хөрөнгө оруулалтын хүсэлтүүд</h2>
          </div>

          {loading ? (
            <div className="py-20 text-center text-gray-400 text-xs">Уншиж байна...</div>
          ) : investments.length === 0 ? (
            <div className="py-20 text-center text-gray-400 text-xs">Одоогоор хүсэлт алга байна.</div>
          ) : (
            investments.map((inv) => (
              <Card key={inv.id} className="border-none shadow-sm bg-white ring-1 ring-gray-100 overflow-hidden">
                <CardHeader className="p-5 pb-2">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <CardTitle className="text-base font-bold text-gray-900">{inv.title}</CardTitle>
                      <CardDescription className="text-[10px] font-medium text-blue-600">@{inv.username}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-5 pt-4 space-y-4">
                  <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">{inv.content}</p>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-green-50 rounded-xl border border-green-100">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-green-700 uppercase mb-1">
                        <Wallet className="w-3 h-3" />
                        Хэрэгцээт дүн
                      </div>
                      <div className="text-sm font-black text-green-900">{formatNumber(inv.targetAmount)}₮</div>
                    </div>
                    <div className="p-3 bg-blue-50 rounded-xl border border-blue-100">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-blue-700 uppercase mb-1">
                        <Percent className="w-3 h-3" />
                        Санал болгох хувь
                      </div>
                      <div className="text-sm font-black text-blue-900">{inv.equityOffered}%</div>
                    </div>
                  </div>

                  <Button variant="outline" className="w-full h-10 rounded-xl text-xs gap-2 border-gray-200">
                    <MessageSquare className="w-3.5 h-3.5" />
                    Холбоо барих
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
