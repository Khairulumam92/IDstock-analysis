import React, { useEffect, useRef, useState } from 'react';
import { createChart, IChartApi, ISeriesApi, CandlestickData, Time, LineData } from 'lightweight-charts';
import api from '@/services/api';
import { StockPriceHistory } from '@/types';

interface AdvancedPriceChartProps {
  stockCode: string;
  period?: string;
  showIndicators?: boolean;
}

const AdvancedPriceChart: React.FC<AdvancedPriceChartProps> = ({ 
  stockCode, 
  period = '1m',
  showIndicators = true 
}) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const ma20SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const ma50SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const [loading, setLoading] = useState(true);
  const [indicators, setIndicators] = useState({
    rsi: 0,
    macd: { value: 0, signal: 0, histogram: 0 },
    bollinger: { upper: 0, middle: 0, lower: 0 },
  });

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height: 500,
      layout: {
        backgroundColor: '#ffffff',
        textColor: '#333',
      },
      grid: {
        vertLines: { color: '#f0f0f0' },
        horzLines: { color: '#f0f0f0' },
      },
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
      },
    });

    const candlestickSeries = chart.addCandlestickSeries({
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderVisible: false,
      wickUpColor: '#22c55e',
      wickDownColor: '#ef4444',
    });

    if (showIndicators) {
      const ma20Series = chart.addLineSeries({
        color: '#3b82f6',
        lineWidth: 2,
        title: 'MA 20',
      });

      const ma50Series = chart.addLineSeries({
        color: '#f59e0b',
        lineWidth: 2,
        title: 'MA 50',
      });

      ma20SeriesRef.current = ma20Series;
      ma50SeriesRef.current = ma50Series;
    }

    chartRef.current = chart;
    candlestickSeriesRef.current = candlestickSeries;

    fetchChartData();

    const handleResize = () => {
      if (chartContainerRef.current && chart) {
        chart.applyOptions({
          width: chartContainerRef.current.clientWidth,
        });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [stockCode, period, showIndicators]);

  const calculateMA = (data: number[], period: number): number[] => {
    const result: number[] = [];
    for (let i = 0; i < data.length; i++) {
      if (i < period - 1) {
        result.push(NaN);
      } else {
        const sum = data.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
        result.push(sum / period);
      }
    }
    return result;
  };

  const calculateRSI = (prices: number[], period = 14): number => {
    if (prices.length < period + 1) return 50;
    
    let gains = 0;
    let losses = 0;
    
    for (let i = prices.length - period; i < prices.length; i++) {
      const change = prices[i] - prices[i - 1];
      if (change > 0) gains += change;
      else losses += Math.abs(change);
    }
    
    const avgGain = gains / period;
    const avgLoss = losses / period;
    
    if (avgLoss === 0) return 100;
    const rs = avgGain / avgLoss;
    return 100 - (100 / (1 + rs));
  };

  const calculateBollingerBands = (prices: number[], period = 20, stdDev = 2) => {
    if (prices.length < period) return { upper: 0, middle: 0, lower: 0 };
    
    const recent = prices.slice(-period);
    const ma = recent.reduce((a, b) => a + b, 0) / period;
    const variance = recent.reduce((sum, price) => sum + Math.pow(price - ma, 2), 0) / period;
    const std = Math.sqrt(variance);
    
    return {
      upper: ma + (stdDev * std),
      middle: ma,
      lower: ma - (stdDev * std),
    };
  };

  const fetchChartData = async () => {
    try {
      setLoading(true);
      
      const response = await api.get<StockPriceHistory[]>(`/stocks/${stockCode}/history`, {
        params: { period, interval: '1d' }
      });
      const history = response.data;
      
      if (history.length === 0) {
        setLoading(false);
        return;
      }

      const closes = history.map(h => h.close);
      const ma20 = calculateMA(closes, 20);
      const ma50 = calculateMA(closes, 50);
      const rsi = calculateRSI(closes);
      const bollinger = calculateBollingerBands(closes);

      setIndicators({
        rsi,
        macd: { value: 0, signal: 0, histogram: 0 }, // Simplified
        bollinger,
      });

      const chartData: CandlestickData[] = history.map((item) => {
        const timestamp = typeof item.timestamp === 'string' 
          ? new Date(item.timestamp) 
          : item.timestamp;
        return {
          time: (timestamp.getTime() / 1000) as Time,
          open: item.open,
          high: item.high,
          low: item.low,
          close: item.close,
        };
      });

      const ma20Data: LineData[] = history.map((item, index) => {
        const timestamp = typeof item.timestamp === 'string' 
          ? new Date(item.timestamp) 
          : item.timestamp;
        return {
          time: (timestamp.getTime() / 1000) as Time,
          value: ma20[index] || item.close,
        };
      });

      const ma50Data: LineData[] = history.map((item, index) => {
        const timestamp = typeof item.timestamp === 'string' 
          ? new Date(item.timestamp) 
          : item.timestamp;
        return {
          time: (timestamp.getTime() / 1000) as Time,
          value: ma50[index] || item.close,
        };
      });

      if (candlestickSeriesRef.current && chartData.length > 0) {
        candlestickSeriesRef.current.setData(chartData);
      }

      if (showIndicators) {
        if (ma20SeriesRef.current && ma20Data.length > 0) {
          ma20SeriesRef.current.setData(ma20Data);
        }
        if (ma50SeriesRef.current && ma50Data.length > 0) {
          ma50SeriesRef.current.setData(ma50Data);
        }
      }

      if (chartRef.current && chartData.length > 0) {
        chartRef.current.timeScale().fitContent();
      }
    } catch (error) {
      console.error('Chart data error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Advanced Price Chart</h2>
        <div className="flex items-center space-x-2">
          <button className="px-3 py-1 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200">
            1M
          </button>
          <button className="px-3 py-1 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200">
            3M
          </button>
          <button className="px-3 py-1 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200">
            1Y
          </button>
        </div>
      </div>

      {showIndicators && (
        <div className="grid grid-cols-3 gap-4 mb-4 p-4 bg-gray-50 rounded-lg">
          <div>
            <p className="text-xs text-gray-600 mb-1">RSI (14)</p>
            <p className={`text-lg font-semibold ${
              indicators.rsi > 70 ? 'text-danger-600' : 
              indicators.rsi < 30 ? 'text-success-600' : 
              'text-gray-900'
            }`}>
              {indicators.rsi.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-600 mb-1">Bollinger Upper</p>
            <p className="text-lg font-semibold text-gray-900">
              {indicators.bollinger.upper.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-600 mb-1">Bollinger Lower</p>
            <p className="text-lg font-semibold text-gray-900">
              {indicators.bollinger.lower.toFixed(2)}
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="h-96 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : (
        <div ref={chartContainerRef} className="w-full h-96" />
      )}
    </div>
  );
};

export default AdvancedPriceChart;