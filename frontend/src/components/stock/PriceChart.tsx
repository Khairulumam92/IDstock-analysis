import React, { useEffect, useRef, useState } from 'react';
import { createChart, IChartApi, ISeriesApi, CandlestickData, Time } from 'lightweight-charts';
import api from '@/services/api';
import { StockPriceHistory } from '@/types';

// Note: Ensure lightweight-charts is installed: npm install lightweight-charts

interface PriceChartProps {
  stockCode: string;
  period?: string;
}

const PriceChart: React.FC<PriceChartProps> = ({ stockCode, period = '1m' }) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    // Create chart
    const chart = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height: 400,
      layout: {
        backgroundColor: '#ffffff',
        textColor: '#333',
      },
      grid: {
        vertLines: {
          color: '#f0f0f0',
        },
        horzLines: {
          color: '#f0f0f0',
        },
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

    chartRef.current = chart;
    seriesRef.current = candlestickSeries;

    // Fetch and set data
    fetchChartData();

    // Handle resize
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
  }, [stockCode, period]);

  const fetchChartData = async () => {
    try {
      setLoading(true);
      
      const response = await api.get<StockPriceHistory[]>(`/stocks/${stockCode}/history`, {
        params: { period, interval: '1d' }
      });
      const history = response.data;
      
      if (history.length === 0) {
        console.warn(`No history data for ${stockCode}`);
        setLoading(false);
        return;
      }

      // Convert to chart format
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

      if (seriesRef.current && chartData.length > 0) {
        seriesRef.current.setData(chartData);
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
        <h2 className="text-lg font-semibold text-gray-900">Price Chart</h2>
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

export default PriceChart;