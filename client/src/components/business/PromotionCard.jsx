import { useState } from 'react';
import toast from 'react-hot-toast';

export default function PromotionCard({ promotion }) {
  const [claimed, setClaimed] = useState(false);

  const handleClaim = () => {
    setClaimed(true);
    toast.success('Promotion claimed! Show this at checkout.', { icon: '🎉' });
  };

  const getDiscountDisplay = () => {
    if (promotion.discountType === 'percentage') {
      return `${promotion.discountValue}% OFF`;
    } else if (promotion.discountType === 'fixed') {
      return `$${promotion.discountValue} OFF`;
    } else if (promotion.discountType === 'bogo') {
      return 'BUY 1 GET 1';
    }
    return 'SPECIAL OFFER';
  };

  const isExpired = new Date(promotion.endDate) < new Date();
  const daysLeft = Math.ceil((new Date(promotion.endDate) - new Date()) / (1000 * 60 * 60 * 24));

  return (
    <div className={`relative bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 overflow-hidden transition-all ${
      isExpired ? 'opacity-50' : 'hover:shadow-lg'
    }`}>
      {/* Discount Badge */}
      <div className="absolute top-4 right-4 z-10">
        <div className="px-4 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-full font-bold text-sm shadow-lg">
          {getDiscountDisplay()}
        </div>
      </div>

      {/* Claimed Badge */}
      {claimed && (
        <div className="absolute top-4 left-4 z-10">
          <div className="px-3 py-1 bg-green-500 text-white rounded-full text-xs font-semibold flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">check_circle</span>
            Claimed
          </div>
        </div>
      )}

      {/* Expired Badge */}
      {isExpired && (
        <div className="absolute top-4 left-4 z-10">
          <div className="px-3 py-1 bg-slate-500 text-white rounded-full text-xs font-semibold">
            Expired
          </div>
        </div>
      )}

      <div className="p-6">
        {/* Title */}
        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2 pr-24">
          {promotion.title}
        </h3>

        {/* Description */}
        <p className="text-slate-700 dark:text-slate-300 mb-4 line-clamp-2">
          {promotion.description}
        </p>

        {/* Terms */}
        {promotion.terms && (
          <div className="mb-4 p-3 bg-slate-100/50 dark:bg-slate-800/50 rounded-lg">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              <span className="font-semibold">Terms:</span> {promotion.terms}
            </p>
          </div>
        )}

        {/* Dates */}
        <div className="flex items-center gap-4 mb-4 text-sm text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">calendar_today</span>
            <span>Valid until {new Date(promotion.endDate).toLocaleDateString()}</span>
          </div>
          {!isExpired && daysLeft <= 7 && (
            <div className="flex items-center gap-1 text-orange-600 dark:text-orange-400">
              <span className="material-symbols-outlined text-sm">schedule</span>
              <span className="font-semibold">{daysLeft} days left</span>
            </div>
          )}
        </div>

        {/* Usage Stats */}
        {promotion.maxRedemptions && (
          <div className="mb-4">
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
              <span>Claimed</span>
              <span>{promotion.redemptionCount || 0} / {promotion.maxRedemptions}</span>
            </div>
            <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all"
                style={{
                  width: `${Math.min(((promotion.redemptionCount || 0) / promotion.maxRedemptions) * 100, 100)}%`
                }}
              />
            </div>
          </div>
        )}

        {/* Action Button */}
        {!isExpired && (
          <button
            onClick={handleClaim}
            disabled={claimed}
            className={`w-full py-3 rounded-xl font-semibold transition-all ${
              claimed
                ? 'bg-green-500/20 text-green-700 dark:text-green-400 cursor-not-allowed'
                : 'bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white'
            }`}
          >
            {claimed ? 'Claimed - Show at Checkout' : 'Claim Promotion'}
          </button>
        )}
      </div>
    </div>
  );
}
