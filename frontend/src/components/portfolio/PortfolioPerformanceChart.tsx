import React, { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import api from '@/services/api';
import { formatNumber } from '@/utils/formatters';
import { format } from 'date-fns';

interface PortfolioPerformanceChartProps {
  portfolioId: string;
}

interface PerformanceData {
  date: string;
  value: number;
  cost: number;
  profitLoss: number;
  profitLossPercent: number;
}

const PortfolioPerformanceChart: React.FC<PortfolioPerformanceChartProps> = ({ portfolioId }) => {
  const [data, setData] = useState<PerformanceData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPerformanceData();
  }, [portfolioId]);

  const fetchPerformanceData = async () => {
    try {
      setLoading(true);
      // In production, this would fetch historical portfolio values
      // For now, we'll generate sample data
      const response = await api.get(`/portfolio/${portfolioId}/holdings`);
      const holdings = response.data.holdings;
      
      // Generate performance data for last 30 days
      const performanceData: PerformanceData[] = [];
      const today = new Date();
      
      for (let i = 29; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        
        // Simulate portfolio value changes
        let totalValue = 0;
        let totalCost = 0;
        
        holdings.forEach((holding: any) => {
          const currentPrice = holding.current_price || holding.average_price;
          const basePrice = holding.average_price;
          const variation = 1 + (Math.random() - 0.5) * 0.1; // ±5% variation
          const simulatedPrice = basePrice * variation;
          
          totalValue += simulatedPrice * holding.quantity;
          totalCost += basePrice * holding.quantity;
        });
        
        const profitLoss = totalValue - totalCost;
        const profitLossPercent = totalCost > 0 ? (profitLoss / totalCost) * 100 : 0;
        
        performanceData.push({
          date: format(date, 'yyyy-MM-dd'),
          value: totalValue,
          cost: totalCost,
          profitLoss,
          profitLossPercent,
        });
      }
      
      setData(performanceData);
    } catch (error) {
      console.error('Error fetching performance data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="card">
        <div className="h-96 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Portfolio Performance</h3>
      <ResponsiveContainer width="100%" height={400}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis 
            dataKey="date" 
            tickFormatter={(value) => format(new Date(value), 'MMM dd')}
          />
          <YAxis 
            tickFormatter={(value) => `Rp ${formatNumber(value / 1000000)}M`}
          />
          <Tooltip 
            formatter={(value: number, name: string) => {
              if (name === 'value' || name === 'cost') {
                return [`Rp ${formatNumber(value)}`, name === 'value' ? 'Portfolio Value' : 'Total Cost'];
              }
              if (name === 'profitLoss') {
                return [`Rp ${formatNumber(value)}`, 'Profit/Loss'];
              }
              if (name === 'profitLossPercent') {
                return [`${value.toFixed(2)}%`, 'P/L %'];
              }
              return [value, name];
            }}
          />
          <Legend />
          <Line 
            type="monotone" 
            dataKey="value" 
            stroke="#3b82f6" 
            strokeWidth={2}
            name="Portfolio Value"
            dot={false}
          />
          <Line 
            type="monotone" 
            dataKey="cost" 
            stroke="#6b7280" 
            strokeWidth={2}
            name="Total Cost"
            dot={false}
            strokeDasharray="5 5"
          />
          <Line 
            type="monotone" 
            dataKey="profitLoss" 
            stroke="#22c55e" 
            strokeWidth={2}
            name="Profit/Loss"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default PortfolioPerformanceChart;