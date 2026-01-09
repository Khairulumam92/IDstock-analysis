import { StockPriceHistory } from '../types/stock.types.js';
import { stockDataService } from './stockData.service.js';

export interface BacktestStrategy {
  name: string;
  entryConditions: (data: StockPriceHistory[]) => boolean[];
  exitConditions: (data: StockPriceHistory[], entryIndex: number) => number | null;
  stopLoss?: number; // percentage
  takeProfit?: number; // percentage
}

export interface BacktestResult {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  totalProfit: number;
  totalLoss: number;
  netProfit: number;
  profitFactor: number;
  maxDrawdown: number;
  sharpeRatio: number;
  trades: BacktestTrade[];
  equityCurve: { date: Date; equity: number }[];
}

export interface BacktestTrade {
  entryDate: Date;
  exitDate: Date;
  entryPrice: number;
  exitPrice: number;
  quantity: number;
  profit: number;
  profitPercent: number;
  holdingPeriod: number; // days
}

export interface BacktestRequest {
  stockCode: string;
  startDate: Date;
  endDate: Date;
  initialCapital: number;
  strategy: BacktestStrategy;
  commission?: number; // percentage per trade
}

export class BacktestService {
  async runBacktest(request: BacktestRequest): Promise<BacktestResult> {
    const { stockCode, startDate, endDate, initialCapital, strategy, commission = 0.001 } = request;

    // Fetch historical data
    const history = await stockDataService.getStockHistory(
      stockCode,
      this.calculatePeriod(startDate, endDate),
      '1d'
    );

    // Filter data by date range
    const filteredHistory = history.filter(
      (h) => new Date(h.timestamp) >= startDate && new Date(h.timestamp) <= endDate
    );

    if (filteredHistory.length < 2) {
      throw new Error('Insufficient historical data for backtesting');
    }

    // Run strategy
    const entrySignals = strategy.entryConditions(filteredHistory);
    const trades: BacktestTrade[] = [];
    let currentPosition: { index: number; price: number; quantity: number } | null = null;
    let equity = initialCapital;
    const equityCurve: { date: Date; equity: number }[] = [
      { date: new Date(filteredHistory[0].timestamp), equity: initialCapital },
    ];

    for (let i = 0; i < filteredHistory.length; i++) {
      const currentData = filteredHistory[i];
      const currentPrice = currentData.close;

      // Check exit conditions if in position
      if (currentPosition) {
        const exitIndex = strategy.exitConditions(filteredHistory, currentPosition.index);
        
        if (exitIndex !== null && exitIndex <= i) {
          // Exit position
          const exitData = filteredHistory[exitIndex];
          const exitPrice = exitData.close;
          const profit = (exitPrice - currentPosition.price) * currentPosition.quantity;
          const profitAfterCommission = profit - (profit * commission * 2); // Entry + Exit
          const profitPercent = ((exitPrice - currentPosition.price) / currentPosition.price) * 100;

          trades.push({
            entryDate: new Date(filteredHistory[currentPosition.index].timestamp),
            exitDate: new Date(exitData.timestamp),
            entryPrice: currentPosition.price,
            exitPrice: exitPrice,
            quantity: currentPosition.quantity,
            profit: profitAfterCommission,
            profitPercent,
            holdingPeriod: Math.floor(
              (new Date(exitData.timestamp).getTime() - new Date(filteredHistory[currentPosition.index].timestamp).getTime()) /
              (1000 * 60 * 60 * 24)
            ),
          });

          equity += profitAfterCommission;
          currentPosition = null;
        } else if (strategy.stopLoss) {
          // Check stop loss
          const stopLossPrice = currentPosition.price * (1 - strategy.stopLoss / 100);
          if (currentPrice <= stopLossPrice) {
            const profit = (stopLossPrice - currentPosition.price) * currentPosition.quantity;
            const profitAfterCommission = profit - (profit * commission * 2);

            trades.push({
              entryDate: new Date(filteredHistory[currentPosition.index].timestamp),
              exitDate: new Date(currentData.timestamp),
              entryPrice: currentPosition.price,
              exitPrice: stopLossPrice,
              quantity: currentPosition.quantity,
              profit: profitAfterCommission,
              profitPercent: -strategy.stopLoss,
              holdingPeriod: Math.floor(
                (new Date(currentData.timestamp).getTime() - new Date(filteredHistory[currentPosition.index].timestamp).getTime()) /
                (1000 * 60 * 60 * 24)
              ),
            });

            equity += profitAfterCommission;
            currentPosition = null;
          }
        } else if (strategy.takeProfit) {
          // Check take profit
          const takeProfitPrice = currentPosition.price * (1 + strategy.takeProfit / 100);
          if (currentPrice >= takeProfitPrice) {
            const profit = (takeProfitPrice - currentPosition.price) * currentPosition.quantity;
            const profitAfterCommission = profit - (profit * commission * 2);

            trades.push({
              entryDate: new Date(filteredHistory[currentPosition.index].timestamp),
              exitDate: new Date(currentData.timestamp),
              entryPrice: currentPosition.price,
              exitPrice: takeProfitPrice,
              quantity: currentPosition.quantity,
              profit: profitAfterCommission,
              profitPercent: strategy.takeProfit,
              holdingPeriod: Math.floor(
                (new Date(currentData.timestamp).getTime() - new Date(filteredHistory[currentPosition.index].timestamp).getTime()) /
                (1000 * 60 * 60 * 24)
              ),
            });

            equity += profitAfterCommission;
            currentPosition = null;
          }
        }
      }

      // Check entry conditions if not in position
      if (!currentPosition && entrySignals[i]) {
        const quantity = Math.floor(equity / currentPrice);
        if (quantity > 0) {
          currentPosition = {
            index: i,
            price: currentPrice,
            quantity: quantity,
          };
          equity -= currentPrice * quantity * (1 + commission); // Deduct entry commission
        }
      }

      // Update equity curve
      if (currentPosition) {
        const currentEquity = equity + (currentPrice - currentPosition.price) * currentPosition.quantity;
        equityCurve.push({
          date: new Date(currentData.timestamp),
          equity: currentEquity,
        });
      } else {
        equityCurve.push({
          date: new Date(currentData.timestamp),
          equity: equity,
        });
      }
    }

    // Close any open position at end
    if (currentPosition) {
      const lastPrice = filteredHistory[filteredHistory.length - 1].close;
      const profit = (lastPrice - currentPosition.price) * currentPosition.quantity;
      const profitAfterCommission = profit - (profit * commission * 2);

      trades.push({
        entryDate: new Date(filteredHistory[currentPosition.index].timestamp),
        exitDate: new Date(filteredHistory[filteredHistory.length - 1].timestamp),
        entryPrice: currentPosition.price,
        exitPrice: lastPrice,
        quantity: currentPosition.quantity,
        profit: profitAfterCommission,
        profitPercent: ((lastPrice - currentPosition.price) / currentPosition.price) * 100,
        holdingPeriod: Math.floor(
          (new Date(filteredHistory[filteredHistory.length - 1].timestamp).getTime() - new Date(filteredHistory[currentPosition.index].timestamp).getTime()) /
          (1000 * 60 * 60 * 24)
        ),
      });
    }

    // Calculate performance metrics
    const winningTrades = trades.filter(t => t.profit > 0);
    const losingTrades = trades.filter(t => t.profit <= 0);
    const totalProfit = winningTrades.reduce((sum, t) => sum + t.profit, 0);
    const totalLoss = Math.abs(losingTrades.reduce((sum, t) => sum + t.profit, 0));
    const netProfit = totalProfit - totalLoss;
    const profitFactor = totalLoss > 0 ? totalProfit / totalLoss : totalProfit > 0 ? Infinity : 0;

    // Calculate max drawdown
    let maxEquity = initialCapital;
    let maxDrawdown = 0;
    equityCurve.forEach((point) => {
      if (point.equity > maxEquity) {
        maxEquity = point.equity;
      }
      const drawdown = ((maxEquity - point.equity) / maxEquity) * 100;
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
      }
    });

    // Calculate Sharpe Ratio (simplified)
    const returns = equityCurve.slice(1).map((point, i) => {
      const prevEquity = equityCurve[i].equity;
      return (point.equity - prevEquity) / prevEquity;
    });
    const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length;
    const stdDev = Math.sqrt(variance);
    const sharpeRatio = stdDev > 0 ? (avgReturn / stdDev) * Math.sqrt(252) : 0; // Annualized

    return {
      totalTrades: trades.length,
      winningTrades: winningTrades.length,
      losingTrades: losingTrades.length,
      winRate: trades.length > 0 ? (winningTrades.length / trades.length) * 100 : 0,
      totalProfit,
      totalLoss,
      netProfit,
      profitFactor,
      maxDrawdown,
      sharpeRatio,
      trades,
      equityCurve,
    };
  }

  private calculatePeriod(startDate: Date, endDate: Date): string {
    const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (days <= 30) return '1m';
    if (days <= 90) return '3m';
    if (days <= 180) return '6m';
    if (days <= 365) return '1y';
    return '5y';
  }

  // Predefined strategies
  static getMovingAverageCrossoverStrategy(
    shortPeriod: number = 20,
    longPeriod: number = 50
  ): BacktestStrategy {
    return {
      name: `MA Crossover (${shortPeriod}/${longPeriod})`,
      entryConditions: (data) => {
        const signals: boolean[] = [];
        for (let i = longPeriod; i < data.length; i++) {
          const shortMA = this.calculateSMA(data.slice(i - shortPeriod, i));
          const longMA = this.calculateSMA(data.slice(i - longPeriod, i));
          const prevShortMA = i > longPeriod ? this.calculateSMA(data.slice(i - shortPeriod - 1, i - 1)) : shortMA;
          const prevLongMA = i > longPeriod ? this.calculateSMA(data.slice(i - longPeriod - 1, i - 1)) : longMA;
          
          // Golden cross: short MA crosses above long MA
          signals.push(prevShortMA <= prevLongMA && shortMA > longMA);
        }
        return signals;
      },
      exitConditions: (data, entryIndex) => {
        for (let i = entryIndex + 1; i < data.length; i++) {
          const shortMA = this.calculateSMA(data.slice(i - shortPeriod, i));
          const longMA = this.calculateSMA(data.slice(i - longPeriod, i));
          const prevShortMA = i > entryIndex + shortPeriod ? this.calculateSMA(data.slice(i - shortPeriod - 1, i - 1)) : shortMA;
          const prevLongMA = i > entryIndex + longPeriod ? this.calculateSMA(data.slice(i - longPeriod - 1, i - 1)) : longMA;
          
          // Death cross: short MA crosses below long MA
          if (prevShortMA >= prevLongMA && shortMA < longMA) {
            return i;
          }
        }
        return null;
      },
    };
  }

  static getRSIStrategy(oversold: number = 30, overbought: number = 70): BacktestStrategy {
    return {
      name: `RSI Strategy (${oversold}/${overbought})`,
      entryConditions: (data) => {
        const signals: boolean[] = [];
        for (let i = 14; i < data.length; i++) {
          const rsi = this.calculateRSI(data.slice(i - 14, i));
          signals.push(rsi < oversold); // Buy when oversold
        }
        return signals;
      },
      exitConditions: (data, entryIndex) => {
        for (let i = entryIndex + 1; i < data.length; i++) {
          if (i >= 14) {
            const rsi = this.calculateRSI(data.slice(i - 14, i));
            if (rsi > overbought) {
              return i; // Sell when overbought
            }
          }
        }
        return null;
      },
    };
  }

  private static calculateSMA(data: StockPriceHistory[]): number {
    if (data.length === 0) return 0;
    const sum = data.reduce((acc, d) => acc + d.close, 0);
    return sum / data.length;
  }

  private static calculateRSI(data: StockPriceHistory[]): number {
    if (data.length < 2) return 50;

    let gains = 0;
    let losses = 0;

    for (let i = 1; i < data.length; i++) {
      const change = data[i].close - data[i - 1].close;
      if (change > 0) {
        gains += change;
      } else {
        losses += Math.abs(change);
      }
    }

    const avgGain = gains / data.length;
    const avgLoss = losses / data.length;

    if (avgLoss === 0) return 100;

    const rs = avgGain / avgLoss;
    return 100 - (100 / (1 + rs));
  }
}

export const backtestService = new BacktestService();