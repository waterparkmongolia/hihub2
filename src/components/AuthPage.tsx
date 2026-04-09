import React, { useState, useEffect } from "react";
import { auth, db, googleProvider, handleFirestoreError, OperationType } from "../lib/firebase";
import { 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from "firebase/auth";
import { doc, getDoc, setDoc, runTransaction, collection, query, where, getDocs, serverTimestamp } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Loader2, UserPlus, LogIn, Check, X, Diamond } from "lucide-react";
import { motion } from "motion/react";

interface AuthPageProps {
  onAuthComplete: (userData: any) => void;
}

export default function AuthPage({ onAuthComplete }: AuthPageProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [loading, setLoading] = useState(false);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [usernameStatus, setUsernameStatus] = useState<"available" | "taken" | "idle">("idle");
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (user && mode === "signin") {
        checkUserExists(user.uid);
      }
    });
    return () => unsubscribe();
  }, [mode]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (username.length >= 3) {
        checkUsernameAvailability();
      } else {
        setUsernameStatus("idle");
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [username]);

  const checkUsernameAvailability = async () => {
    setCheckingUsername(true);
    try {
      const q = query(collection(db, "users"), where("username", "==", username.toLowerCase()));
      const querySnapshot = await getDocs(q);
      setUsernameStatus(querySnapshot.empty ? "available" : "taken");
    } catch (error) {
      console.error("Error checking username:", error);
    } finally {
      setCheckingUsername(false);
    }
  };

  const checkUserExists = async (uid: string) => {
    setLoading(true);
    try {
      const userDoc = await getDoc(doc(db, "users", uid));
      if (userDoc.exists()) {
        onAuthComplete(userDoc.data());
      } else {
        setMode("signup");
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await checkUserExists(result.user.uid);
    } catch (error: any) {
      console.error("Google Sign In Error:", error);
      alert(error.message || "Google-ээр нэвтрэхэд алдаа гарлаа");
      setLoading(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      await checkUserExists(result.user.uid);
    } catch (error: any) {
      console.error("Email Sign In Error:", error);
      alert("Имэйл эсвэл нууц үг буруу байна");
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: any) => {
    e.preventDefault();
    
    if (password !== confirmPassword) {
      alert("Нууц үг зөрүүтэй байна");
      return;
    }

    if (usernameStatus !== "available") {
      alert("Хэрэглэгчийн нэр боломжгүй байна");
      return;
    }

    setLoading(true);
    try {
      // 1. Create Auth User
      const result = await createUserWithEmailAndPassword(auth, email, password);
      const user = result.user;

      // 2. Create Firestore User Document
      await runTransaction(db, async (transaction) => {
        const counterDocRef = doc(db, "metadata", "counters");
        const counterDoc = await transaction.get(counterDocRef);
        
        let nextNumber = 1;
        if (counterDoc.exists()) {
          nextNumber = counterDoc.data().lastUserNumber + 1;
        }
        
        const userData = {
          uid: user.uid,
          email: email.toLowerCase(),
          fullName,
          username: username.toLowerCase(),
          phone,
          userNumber: nextNumber,
          role: email.toLowerCase() === "iamikajaki@gmail.com" ? "admin" : "user",
          isDiamond: true, // Special promotion: everyone is Diamond for now
          isPro: false,
          supportersCount: 0,
          superSupportCount: 0,
          supportedAmount: 0,
          interactionCount: 0,
          hasHelped: false,
          createdAt: serverTimestamp()
        };

        transaction.set(doc(db, "users", user.uid), userData);
        transaction.set(counterDocRef, { lastUserNumber: nextNumber }, { merge: true });
        
        return userData;
      }).then((userData) => {
        onAuthComplete(userData);
      });
    } catch (error: any) {
      console.error("Sign Up Error:", error);
      alert(error.message || "Бүртгүүлэхэд алдаа гарлаа");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <UserPlus className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">HiHub-д тавтай морил</h1>
          <p className="text-gray-500 mt-2">Өөрийн профайлаа үүсгэж бусдыг дэмжээрэй</p>
        </div>

        <Card className="border-none shadow-xl bg-white">
          <CardHeader>
            <div className="flex p-1 bg-gray-100 rounded-lg mb-4">
              <button 
                onClick={() => setMode("signin")}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${mode === "signin" ? "bg-white shadow-sm text-blue-600" : "text-gray-500"}`}
              >
                Нэвтрэх
              </button>
              <button 
                onClick={() => setMode("signup")}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${mode === "signup" ? "bg-white shadow-sm text-blue-600" : "text-gray-500"}`}
              >
                Бүртгүүлэх
              </button>
            </div>
            <CardTitle>{mode === "signin" ? "Нэвтрэх" : "Шинэ бүртгэл"}</CardTitle>
            <CardDescription>
              {mode === "signin" ? "Google хаягаараа нэвтэрнэ үү" : "Бүртгүүлээд Diamond № аваарай!"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {mode === "signin" ? (
              <form onSubmit={handleEmailSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Имэйл</Label>
                  <Input 
                    id="email"
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="h-11 rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Нууц үг</Label>
                  <Input 
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-11 rounded-xl"
                  />
                </div>
                <Button 
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-xl"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Нэвтрэх"}
                </Button>

                <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-gray-100"></span>
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-gray-400">Эсвэл</span>
                  </div>
                </div>

                <Button 
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                  className="w-full h-12 bg-white border-2 border-gray-100 text-gray-700 hover:bg-gray-50 gap-3 rounded-xl"
                >
                  <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
                  Google-ээр нэвтрэх
                </Button>
              </form>
            ) : (
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Овог нэр</Label>
                  <Input 
                    id="fullName"
                    placeholder="Жишээ: Бат-Эрдэнэ"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    className="h-11 rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="username">Хэрэглэгчийн нэр</Label>
                  <div className="relative">
                    <Input 
                      id="username"
                      placeholder="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      className={`h-11 rounded-xl pr-10 ${
                        usernameStatus === "available" ? "border-green-500 focus-visible:ring-green-500" : 
                        usernameStatus === "taken" ? "border-red-500 focus-visible:ring-red-500" : ""
                      }`}
                    />
                    <div className="absolute right-3 top-3">
                      {checkingUsername ? <Loader2 className="w-5 h-5 animate-spin text-gray-400" /> : (
                        <>
                          {usernameStatus === "available" && <Check className="w-5 h-5 text-green-500" />}
                          {usernameStatus === "taken" && <X className="w-5 h-5 text-red-500" />}
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Утасны дугаар</Label>
                  <Input 
                    id="phone"
                    type="tel"
                    placeholder="99112233"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    className="h-11 rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="regEmail">Имэйл</Label>
                  <Input 
                    id="regEmail"
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="h-11 rounded-xl"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="regPassword">Нууц үг</Label>
                    <Input 
                      id="regPassword"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="h-11 rounded-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Баталгаажуулах</Label>
                    <Input 
                      id="confirmPassword"
                      type="password"
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      className="h-11 rounded-xl"
                    />
                  </div>
                </div>

                <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl flex items-center gap-3">
                  <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
                    <Diamond className="w-5 h-5 text-amber-600 fill-amber-600" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-amber-900">Diamond № урамшуулал</p>
                    <p className="text-[10px] text-amber-700">Таны дугаар Diamond статустай харагдах болно.</p>
                  </div>
                </div>

                <Button 
                  type="submit"
                  disabled={loading || usernameStatus !== "available" || !fullName || !email || !password}
                  className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-xl mt-4"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Бүртгүүлэх"}
                </Button>

                <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-gray-100"></span>
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-gray-400">Эсвэл</span>
                  </div>
                </div>

                <Button 
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                  className="w-full h-12 bg-white border-2 border-gray-100 text-gray-700 hover:bg-gray-50 gap-3 rounded-xl"
                >
                  <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
                  Google-ээр бүртгүүлэх
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
