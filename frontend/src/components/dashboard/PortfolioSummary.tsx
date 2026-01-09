import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import { formatNumber } from '@/utils/formatters';
import { BriefcaseIcon } from '@heroicons/react/24/outline';

const PortfolioSummary: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [totalValue, setTotalValue] = useState(0);
  const [totalGain, setTotalGain] = useState(0);
  const [totalGainPercent, setTotalGainPercent] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      fetchPortfolioSummary();
    }
  }, [isAuthenticated]);

  const fetchPortfolioSummary = async () => {
    try {
      const response = await api.get('/portfolio');
      const portfolios = response.data.portfolios;
      
      if (portfolios.length === 0) {
        setLoading(false);
        return;
      }

      // Calculate total across all portfolios
      let totalValue = 0;
      let totalCost = 0;

      await Promise.all(
        portfolios.map(async (portfolio: any) => {
          try {
            const holdingsRes = await api.get(`/portfolio/${portfolio.id}/holdings`);
            const holdings = holdingsRes.data.holdings;
            
            holdings.forEach((holding: any) => {
              const currentPrice = holding.current_price || holding.average_price;
              totalValue += currentPrice * holding.quantity;
              totalCost += holding.average_price * holding.quantity;
            });
          } catch (error) {
            console.error(`Error fetching holdings for portfolio ${portfolio.id}:`, error);
          }
        })
      );

      const totalGain = totalValue - totalCost;
      const totalGainPercent = totalCost > 0 ? (totalGain / totalCost) * 100 : 0;

      setTotalValue(totalValue);
      setTotalGain(totalGain);
      setTotalGainPercent(totalGainPercent);
    } catch (error) {
      console.error('Portfolio summary error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) return null;

  if (loading) {
    return (
      <div className="card">
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          <div className="h-8 bg-gray-200 rounded w-3/4"></div>
          <div className="h-6 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  const isPositive = totalGain >= 0;

  return (
    <div className="card-hover">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-semibold text-gray-900 flex items-center space-x-2">
          <div className="p-1.5 rounded bg-gray-900">
            <BriefcaseIcon className="h-4 w-4 text-white" />
          </div>
          <span>Portfolio</span>
        </h2>
        <Link
          to="/portfolio"
          className="text-sm text-gray-600 hover:text-gray-900 font-medium transition-colors"
        >
          Detail →
        </Link>
      </div>

      <div className="space-y-3">
        <div>
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Total Nilai</p>
          <p className="text-2xl font-bold text-gray-900">
            Rp {formatNumber(totalValue)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Total Gain/Loss</p>
          <p className={`text-lg font-semibold ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
            {isPositive ? '+' : ''}Rp {formatNumber(Math.abs(totalGain))} ({isPositive ? '+' : ''}{totalGainPercent.toFixed(2)}%)
          </p>
        </div>
      </div>
    </div>
  );
};

export default PortfolioSummary;