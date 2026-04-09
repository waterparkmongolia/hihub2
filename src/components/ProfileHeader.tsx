import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Heart, Star, Lock, HeartOff, Wallet, Send, Diamond, Camera, LogOut, Check } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { auth, db } from "../lib/firebase";
import { doc, updateDoc } from "firebase/firestore";
import { formatNumber, formatFullNumber, cn } from "@/lib/utils";
import { signOut } from "firebase/auth";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";

interface ProfileHeaderProps {
  isPro: boolean;
  userData: any;
}

export default function ProfileHeader({ isPro, userData }: ProfileHeaderProps) {
  const [isSupported, setIsSupported] = useState(false);
  const [supportersCount, setSupportersCount] = useState(userData?.supportersCount || 0);
  const [showSuperSupportModal, setShowSuperSupportModal] = useState(false);
  const [amount, setAmount] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("99112233"); // Mock registered phone
  
  const profileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const handleSupportToggle = () => {
    if (!isSupported) {
      setSupportersCount(prev => prev + 1);
      setIsSupported(true);
    }
  };

  const handleUnsupport = () => {
    setSupportersCount(prev => prev - 1);
    setIsSupported(false);
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const handleSuperSupport = () => {
    if (!amount) return;
    alert(`Таны ${amount}₮ гүйлгээний утга дээр "${phoneNumber}" дугаар бичигдэнэ. Та банкны апп руугаа орж шилжүүлэг хийнэ үү.`);
    setShowSuperSupportModal(false);
    setAmount("");
  };

  const handleImageUpload = async (e: any, type: 'photo' | 'cover') => {
    const file = e.target.files?.[0];
    if (!file) return;

    // In a real app, we would upload to Firebase Storage.
    // For this demo, we'll use a local URL or base64 if it's small enough.
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      try {
        const userRef = doc(db, "users", userData.uid);
        await updateDoc(userRef, {
          [type === 'photo' ? 'photoURL' : 'coverURL']: base64String
        });
        // The parent App.tsx will listen for changes and update userData
      } catch (error) {
        console.error("Error updating image:", error);
        alert("Зураг шинэчлэхэд алдаа гарлаа.");
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="relative">
      {/* Cover Image */}
      <div className="h-48 w-full bg-gradient-to-r from-blue-500 to-indigo-600 relative overflow-hidden group cursor-pointer"
           onClick={() => coverInputRef.current?.click()}>
        <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]" />
        <img 
          src={userData?.coverURL || "https://picsum.photos/seed/hihub-cover/1200/400"} 
          alt="Cover" 
          className="w-full h-full object-cover opacity-60 transition-opacity group-hover:opacity-40"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <Camera className="w-8 h-8 text-white" />
        </div>
        <input 
          type="file" 
          ref={coverInputRef} 
          className="hidden" 
          accept="image/*" 
          onChange={(e) => handleImageUpload(e, 'cover')} 
        />

        {/* Diamond Badge on Cover */}
        {userData?.isDiamond && (
          <div className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1.5 bg-white/20 backdrop-blur-md border border-white/30 rounded-full shadow-lg">
            <Diamond className="w-3.5 h-3.5 text-cyan-300 fill-cyan-300 animate-pulse" />
            <span className="text-[11px] font-bold text-white tracking-wider uppercase">
              Diamond №{userData.userNumber}
            </span>
          </div>
        )}
      </div>

      {/* Profile Info */}
      <div className="px-6 -mt-12 relative z-10">
        <div className="flex flex-col items-center">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="relative group cursor-pointer"
            onClick={() => profileInputRef.current?.click()}
          >
            <Avatar className="w-24 h-24 border-4 border-white shadow-xl transition-transform group-hover:scale-105">
              <AvatarImage src={userData?.photoURL || `https://picsum.photos/seed/${userData?.uid}/200`} />
              <AvatarFallback className="text-xl font-bold bg-blue-50 text-blue-600">
                {userData?.fullName?.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="w-6 h-6 text-white" />
            </div>
            <input 
              type="file" 
              ref={profileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={(e) => handleImageUpload(e, 'photo')} 
            />
          </motion.div>
          
          <div className="mt-4 text-center relative">
            <button 
              onClick={handleSignOut}
              className="absolute -top-2 -right-4 p-2 text-gray-400 hover:text-red-500 transition-colors"
              title="Гарах"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <h1 className="text-lg font-bold text-gray-900">{userData?.fullName}</h1>
            <p className="text-xs text-gray-500 font-medium">@{userData?.username}</p>
            
            <div className="flex items-center justify-center gap-4 mt-4 text-xs text-gray-500 font-arial">
              <div className="flex flex-col items-center">
                <span className="font-bold text-gray-900">{formatNumber(supportersCount)}</span>
                <span>Supporters</span>
              </div>
              <div className="w-px h-6 bg-gray-200" />
              <div className="flex flex-col items-center">
                <span className="font-bold text-gray-900">{formatNumber(userData?.superSupportCount || 0)}</span>
                <span>Super Support</span>
              </div>
              <div className="w-px h-6 bg-gray-200" />
              <div className="flex flex-col items-center">
                <span className="font-bold text-gray-900">{formatNumber(userData?.supportedAmount || 0)}</span>
                <span>Supported</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3 mt-6 w-full max-w-md">
            {isSupported ? (
              <DropdownMenu>
                <DropdownMenuTrigger 
                  className={cn(
                    buttonVariants({ variant: "secondary" }),
                    "flex-1 rounded-xl h-11 text-sm gap-2 bg-pink-500 text-white hover:bg-pink-600 border-none shadow-lg shadow-pink-100"
                  )}
                >
                  <Check className="w-4 h-4" />
                  Supported
                </DropdownMenuTrigger>
                <DropdownMenuContent align="center" className="rounded-xl">
                  <DropdownMenuItem 
                    onClick={handleUnsupport}
                    className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer gap-2"
                  >
                    <HeartOff className="w-4 h-4" />
                    Unsupport
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button 
                onClick={handleSupportToggle}
                className="flex-1 rounded-xl h-11 text-sm gap-2 bg-blue-600 hover:bg-blue-700 text-white transition-all"
              >
                <Heart className="w-4 h-4" />
                Support
              </Button>
            )}
            <Button 
              variant="outline" 
              disabled={!isPro}
              onClick={() => setShowSuperSupportModal(true)}
              className={`flex-1 border-2 rounded-xl h-11 text-sm gap-2 transition-all ${
                isPro 
                ? "border-amber-400 text-amber-600 hover:bg-amber-50" 
                : "border-gray-200 text-gray-400 bg-gray-50 opacity-70 cursor-not-allowed"
              }`}
            >
              {isPro ? (
                <>
                  <Star className="w-4 h-4 fill-amber-400" />
                  Super Support
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  Super Support
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Super Support Modal */}
      <Dialog open={showSuperSupportModal} onOpenChange={setShowSuperSupportModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
              Super Support
            </DialogTitle>
            <DialogDescription>
              Та хүссэн дүнгээ оруулан дэмжлэг үзүүлэх боломжтой.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="amount">Дэмжлэг үзүүлэх дүн (₮)</Label>
              <div className="relative">
                <Wallet className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                <Input
                  id="amount"
                  type="number"
                  placeholder="Жишээ: 5000"
                  className="pl-9 h-10"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
            </div>
            <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
              <p className="text-xs text-blue-700 font-medium mb-1">Гүйлгээний утга:</p>
              <p className="text-lg font-bold text-blue-900 tracking-widest">{phoneNumber}</p>
              <p className="text-[10px] text-blue-600 mt-2 italic">
                * Та банкны апп-аараа шилжүүлэг хийхдээ гүйлгээний утга дээр дээрх дугаарыг заавал бичнэ үү.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button 
              onClick={handleSuperSupport}
              disabled={!amount}
              className="w-full bg-amber-500 hover:bg-amber-600 text-white gap-2"
            >
              <Send className="w-4 h-4" />
              Дэмжих
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}


