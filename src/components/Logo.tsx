import React from 'react';
import { motion } from 'motion/react';
import { Zap } from 'lucide-react';

interface LogoProps {
  collapsed?: boolean;
  className?: string;
}

export default function Logo({ collapsed = false, className = '' }: LogoProps) {
  return (
    <div className={`flex items-center space-x-3 ${className}`}>
      <motion.div
        whileHover={{ scale: 1.1, rotate: 10 }}
        whileTap={{ scale: 0.9 }}
        className="w-10 h-10 bg-[#F27D26] rounded-xl flex items-center justify-center shadow-lg shadow-[#F27D26]/20 relative overflow-hidden group"
      >
        <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
        <Zap size={22} className="text-white fill-white" />
      </motion.div>
      
      {!collapsed && (
        <div className="flex flex-col">
          <span className="font-black text-xl leading-none tracking-tighter">
            CUET<span className="text-[#F27D26]">MASTER</span>
          </span>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-40 leading-none mt-1">
            AI Study Partner
          </span>
        </div>
      )}
    </div>
  );
}
