import React from 'react';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = 'h-4 w-full' }) => {
  return (
    <div
      className={`animate-pulse bg-[#E8E6E0] rounded-none ${className}`}
      aria-hidden="true"
    />
  );
};

export const ProductCardSkeleton: React.FC = () => {
  return (
    <div className="bg-white rounded-none border border-[#D8D6D0] overflow-hidden flex flex-col h-full animate-pulse">
      <div className="aspect-[4/3] bg-[#F2F1EC] border-b border-[#D8D6D0]" />
      <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-2">
          <div className="h-5 bg-[#E8E6E0] rounded-none w-1/2" />
          <div className="h-3.5 bg-[#E8E6E0] rounded-none w-11/12" />
          <div className="h-3.5 bg-[#F2F1EC] rounded-none w-2/3" />
        </div>
        <div className="pt-2.5 border-t border-[#E8E6E0] flex items-center justify-between">
          <div className="h-3 bg-[#E8E6E0] rounded-none w-20" />
          <div className="h-3 bg-[#F2F1EC] rounded-none w-12" />
        </div>
      </div>
    </div>
  );
};
