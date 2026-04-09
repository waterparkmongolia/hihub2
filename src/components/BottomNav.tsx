import { HandHelping, TrendingUp, Sparkles } from "lucide-react";

interface BottomNavProps {
  onAskForHelp: () => void;
  onAskForChance: () => void;
  onAskForInvest: () => void;
}

export default function BottomNav({ onAskForHelp, onAskForChance, onAskForInvest }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 px-4 py-4 bg-white border-t border-gray-100 pb-safe">
      <div className="max-w-md mx-auto flex items-center justify-around gap-2">
        <button 
          onClick={onAskForChance}
          className="flex-1 flex flex-col items-center gap-1 py-2 rounded-xl hover:bg-gray-50 transition-colors group"
        >
          <Sparkles className="w-6 h-6 text-gray-400 group-hover:text-amber-500 transition-colors" />
          <span className="text-[10px] font-medium text-gray-500 group-hover:text-gray-900 transition-colors">Ask for Chance</span>
        </button>

        <div className="w-px h-8 bg-gray-100" />

        <button 
          onClick={onAskForHelp}
          className="flex-1 flex flex-col items-center gap-1 py-2 rounded-xl hover:bg-gray-50 transition-colors group"
        >
          <HandHelping className="w-6 h-6 text-gray-400 group-hover:text-blue-600 transition-colors" />
          <span className="text-[10px] font-medium text-gray-500 group-hover:text-gray-900 transition-colors">Ask for Help</span>
        </button>
        
        <div className="w-px h-8 bg-gray-100" />
        
        <button 
          onClick={onAskForInvest}
          className="flex-1 flex flex-col items-center gap-1 py-2 rounded-xl hover:bg-gray-50 transition-colors group"
        >
          <TrendingUp className="w-6 h-6 text-gray-400 group-hover:text-green-600 transition-colors" />
          <span className="text-[10px] font-medium text-gray-500 group-hover:text-gray-900 transition-colors">Ask for Invest</span>
        </button>
      </div>
    </nav>
  );
}
