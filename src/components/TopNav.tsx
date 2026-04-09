import { User, CreditCard, Home } from "lucide-react";

interface TopNavProps {
  onPricingClick: () => void;
}

export default function TopNav({ onPricingClick }: TopNavProps) {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4 bg-white/80 backdrop-blur-md border-b border-gray-100">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
          <Home className="w-5 h-5 text-white" />
        </div>
        <span className="font-bold text-xl tracking-tight text-gray-900">HiHub</span>
      </div>
      
      <div className="flex items-center gap-6">
        <button 
          onClick={onPricingClick}
          className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
        >
          Pricing
        </button>
        <button className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-gray-50 border border-gray-200 hover:bg-gray-100 transition-colors">
          <User className="w-4 h-4 text-gray-600" />
          <span className="text-sm font-medium text-gray-900">Profile</span>
        </button>
      </div>
    </nav>
  );
}
