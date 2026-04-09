import React, { useState, useEffect } from "react";
import { ArrowLeft, Sparkles, CheckCircle2, Lock, Trophy, Target, Users, Plus, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { motion, AnimatePresence } from "motion/react";
import { db, handleFirestoreError, OperationType } from "../lib/firebase";
import { collection, onSnapshot, doc, updateDoc, serverTimestamp, setDoc, getDocs, addDoc } from "firebase/firestore";
import { formatNumber, formatFullNumber } from "@/lib/utils";

interface Chance {
  id: string;
  title: string;
  description: string;
  minSupportedAmount: number;
  minCRARating: number;
  minInteractionCount?: number;
  isClaimed: boolean;
  claimedBy?: string;
  claimedAt?: any;
}

interface AskForChancePageProps {
  onBack: () => void;
  userData: any;
}

export default function AskForChancePage({ onBack, userData }: AskForChancePageProps) {
  const [chances, setChances] = useState<Chance[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [newChance, setNewChance] = useState({
    title: "",
    description: "",
    minSupportedAmount: 100000,
    minCRARating: 90
  });

  const isAdmin = userData?.role === "admin";

  useEffect(() => {
    const seedChances = async () => {
      const snapshot = await getDocs(collection(db, "chances"));
      if (snapshot.empty) {
        const initialChances = [
          {
            title: "3 өрөө байртай болох боломж",
            description: "Улаанбаатар хотын төвд шинээр ашиглалтанд орсон 3 өрөө байрны эзэн болох алтан боломж.",
            minSupportedAmount: 100000,
            minCRARating: 90,
            isClaimed: false
          },
          {
            title: "Tesla Model 3 хожих боломж",
            description: "Хамгийн сүүлийн үеийн Tesla Model 3 автомашиныг өөрийн болгох боломж.",
            minSupportedAmount: 50000,
            minCRARating: 85,
            isClaimed: false
          }
        ];

        for (const chance of initialChances) {
          await setDoc(doc(collection(db, "chances")), chance);
        }
      }
    };

    seedChances();

    const unsubscribe = onSnapshot(collection(db, "chances"), (snapshot) => {
      const chanceData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Chance));
      setChances(chanceData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "chances");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleClaim = async (chance: Chance) => {
    // Check requirements
    const currentCRA = userData.craRatingCount > 0 ? Math.round(userData.craTotalRating / userData.craRatingCount) : 0;
    const currentSupported = userData.supportedAmount || 0;

    if (currentSupported < chance.minSupportedAmount) {
      alert(`Уучлаарай, таны Supported дүн ${formatNumber(chance.minSupportedAmount)}₮-с бага байна.`);
      return;
    }

    if (currentCRA < chance.minCRARating) {
      alert(`Уучлаарай, таны CRA үнэлгээ ${chance.minCRARating}-с бага байна.`);
      return;
    }

    try {
      const chanceRef = doc(db, "chances", chance.id);
      await updateDoc(chanceRef, {
        isClaimed: true,
        claimedBy: userData.uid,
        claimedAt: serverTimestamp()
      });
      alert("Баяр хүргэе! Та боломжийг амжилттай авлаа.");
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `chances/${chance.id}`);
    }
  };

  const handleAddChance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChance.title || !newChance.description) return;

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, "chances"), {
        ...newChance,
        isClaimed: false,
        createdAt: serverTimestamp()
      });
      setShowAddForm(false);
      setNewChance({
        title: "",
        description: "",
        minSupportedAmount: 100000,
        minCRARating: 90
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "chances");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white pb-20">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 px-6 py-4 flex items-center gap-4">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-gray-50 rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-gray-900" />
        </button>
        <h1 className="text-lg font-bold text-gray-900">Ask for Chance</h1>
      </header>

      <main className="px-6 py-8 max-w-md mx-auto space-y-8">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-500">
              <Sparkles className="w-5 h-5" />
              <h2 className="text-xl font-black uppercase tracking-tight">Боломжууд</h2>
            </div>
            {isAdmin && (
              <Button 
                onClick={() => setShowAddForm(true)}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 rounded-full h-8 px-4 text-[10px] font-bold uppercase tracking-wider"
              >
                <Plus className="w-3 h-3 mr-1" />
                Боломж нэмэх
              </Button>
            )}
          </div>
          <p className="text-xs text-gray-500 leading-relaxed">
            Шаардлага хангасан эхний хэрэглэгч тухайн боломжийг шууд авах эрхтэй болно.
          </p>
        </div>

        <AnimatePresence>
          {showAddForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <Card className="border-2 border-blue-100 shadow-xl shadow-blue-50">
                <CardHeader className="p-5 pb-2 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-bold">Шинэ боломж бүртгэх</CardTitle>
                    <CardDescription className="text-[10px]">Шаардлага болон мэдээллийг оруулна уу</CardDescription>
                  </div>
                  <button onClick={() => setShowAddForm(false)} className="p-1 hover:bg-gray-100 rounded-full">
                    <X className="w-4 h-4 text-gray-400" />
                  </button>
                </CardHeader>
                <CardContent className="p-5 pt-4">
                  <form onSubmit={handleAddChance} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Боломж Нэр</label>
                      <Input 
                        placeholder="Жишээ: 3 өрөө байртай болох боломж"
                        className="rounded-xl border-gray-100 h-10 text-xs"
                        value={newChance.title}
                        onChange={(e) => setNewChance({...newChance, title: e.target.value})}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Боломж Дэлгэрэнгүй</label>
                      <Textarea 
                        placeholder="Дэлгэрэнгүй мэдээллийг энд бичнэ үү..."
                        className="rounded-xl border-gray-100 min-h-[80px] text-xs"
                        value={newChance.description}
                        onChange={(e) => setNewChance({...newChance, description: e.target.value})}
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Supported (Min)</label>
                        <Input 
                          type="number"
                          className="rounded-xl border-gray-100 h-10 text-xs"
                          value={newChance.minSupportedAmount}
                          onChange={(e) => setNewChance({...newChance, minSupportedAmount: parseInt(e.target.value)})}
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">CRA Үнэлгээ (Min)</label>
                        <Input 
                          type="number"
                          className="rounded-xl border-gray-100 h-10 text-xs"
                          value={newChance.minCRARating}
                          onChange={(e) => setNewChance({...newChance, minCRARating: parseInt(e.target.value)})}
                          required
                        />
                      </div>
                    </div>
                    <Button 
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-blue-600 hover:bg-blue-700 h-11 rounded-xl text-xs font-bold"
                    >
                      {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Бүртгэх"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-4">
          {loading ? (
            <div className="py-20 text-center text-gray-400 text-xs">Уншиж байна...</div>
          ) : chances.length === 0 ? (
            <div className="py-20 text-center space-y-4">
              <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto">
                <Trophy className="w-8 h-8 text-gray-200" />
              </div>
              <p className="text-xs text-gray-400">Одоогоор идэвхитэй боломж алга байна.</p>
            </div>
          ) : (
            chances.map((chance) => (
              <Card key={chance.id} className={`overflow-hidden border-none shadow-sm ${chance.isClaimed ? 'bg-gray-50 opacity-70' : 'bg-white ring-1 ring-gray-100'}`}>
                <CardHeader className="p-5 pb-2">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-base font-bold text-gray-900">{chance.title}</CardTitle>
                    {chance.isClaimed && (
                      <Badge variant="secondary" className="bg-gray-200 text-gray-600 text-[10px]">Claimed</Badge>
                    )}
                  </div>
                  <CardDescription className="text-xs mt-1">{chance.description}</CardDescription>
                </CardHeader>
                <CardContent className="p-5 pt-4 space-y-4">
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Тавигдах шаардлага</p>
                    <div className="grid grid-cols-1 gap-2">
                      <div className="flex items-center justify-between p-2.5 bg-gray-50 rounded-xl border border-gray-100">
                        <div className="flex items-center gap-2">
                          <Users className="w-3.5 h-3.5 text-blue-500" />
                          <span className="text-[11px] font-medium text-gray-600">Supported дүн</span>
                        </div>
                        <span className="text-[11px] font-bold text-gray-900">{formatNumber(chance.minSupportedAmount)}₮+</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 bg-gray-50 rounded-xl border border-gray-100">
                        <div className="flex items-center gap-2">
                          <Target className="w-3.5 h-3.5 text-indigo-500" />
                          <span className="text-[11px] font-medium text-gray-600">CRA Үнэлгээ</span>
                        </div>
                        <span className="text-[11px] font-bold text-gray-900">{chance.minCRARating}+</span>
                      </div>
                    </div>
                  </div>

                  {!chance.isClaimed && (
                    <Button 
                      onClick={() => handleClaim(chance)}
                      className="w-full bg-amber-500 hover:bg-amber-600 h-11 rounded-xl text-sm font-bold gap-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      Боломжийг авах
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
