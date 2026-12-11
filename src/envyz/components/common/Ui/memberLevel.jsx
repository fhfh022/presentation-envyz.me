import { ChevronRight } from "lucide-react";
const LEVEL_CONFIG = {
  Silver: {
    name: "Silver Member",
    gradient: "from-gray-300 to-gray-400",
    icon: "🥈",
    bgPattern: "bg-linear-to-r from-gray-100 to-gray-200",
  },
  Gold: {
    name: "Gold Member",
    gradient: "from-yellow-400 to-yellow-600",
    icon: "🥇",
    bgPattern: "bg-linear-to-r from-yellow-100 to-yellow-200",
  },
  Platinum: {
    name: "Platinum Member",
    gradient: "from-slate-400 to-slate-600",
    icon: "🏆",
    bgPattern: "bg-linear-to-r from-slate-100 to-slate-200",
  },
  Diamond: {
    name: "Diamond Member",
    gradient: "from-cyan-400 to-blue-600",
    icon: "💎",
    bgPattern: "bg-linear-to-r from-cyan-100 to-blue-200",
  },
};

export default function MemberLevel({ level = "Silver" }) {
  const config = LEVEL_CONFIG[level];

  return (
    <div
      className={`
      relative overflow-hidden rounded-xl p-4 cursor-pointer
      bg-white/10 backdrop-blur-xs border border-white/20
      hover:bg-white/20 transition-all duration-300 transform hover:scale-105
    `}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="text-2xl">{config.icon}</div>
          <div>
            <p className="text-white font-semibold text-sm">{config.name}</p>
            <div className="w-24 h-1.5 bg-white/30 rounded-full mt-1 overflow-hidden">
              <div
                className={`h-full bg-linear-to-r ${config.gradient} rounded-full w-4/5`}
              ></div>
            </div>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-white/80" />
      </div>

      {/* Decorative elements */}
      <div className="absolute top-0 right-0 w-20 h-20 bg-white/5 rounded-full -translate-y-10 translate-x-10"></div>
      <div className="absolute bottom-0 left-0 w-16 h-16 bg-white/5 rounded-full translate-y-8 -translate-x-8"></div>
    </div>
  );
}
