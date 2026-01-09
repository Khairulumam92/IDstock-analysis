import React from 'react';
import { StockFundamental } from '@/types';
import { formatNumber } from '@/utils/formatters';

interface BasicInfoProps {
  fundamental: StockFundamental;
}

const BasicInfo: React.FC<BasicInfoProps> = ({ fundamental }) => {
  return (
    <div className="card">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Informasi Fundamental</h2>
      
      <div className="space-y-4">
        {fundamental.sector && (
          <div>
            <p className="text-sm text-gray-600">Sektor</p>
            <p className="text-base font-semibold text-gray-900 mt-1">{fundamental.sector}</p>
          </div>
        )}

        {fundamental.marketCap && (
          <div>
            <p className="text-sm text-gray-600">Market Cap</p>
            <p className="text-base font-semibold text-gray-900 mt-1">
              Rp {formatNumber(fundamental.marketCap)}
            </p>
          </div>
        )}

        {fundamental.peRatio !== undefined && (
          <div>
            <p className="text-sm text-gray-600">P/E Ratio</p>
            <p className="text-base font-semibold text-gray-900 mt-1">{fundamental.peRatio}</p>
          </div>
        )}

        {fundamental.pbRatio !== undefined && (
          <div>
            <p className="text-sm text-gray-600">P/B Ratio</p>
            <p className="text-base font-semibold text-gray-900 mt-1">{fundamental.pbRatio}</p>
          </div>
        )}

        {fundamental.roe !== undefined && (
          <div>
            <p className="text-sm text-gray-600">ROE</p>
            <p className="text-base font-semibold text-gray-900 mt-1">{fundamental.roe}%</p>
          </div>
        )}

        {fundamental.roa !== undefined && (
          <div>
            <p className="text-sm text-gray-600">ROA</p>
            <p className="text-base font-semibold text-gray-900 mt-1">{fundamental.roa}%</p>
          </div>
        )}

        {fundamental.debtToEquity !== undefined && (
          <div>
            <p className="text-sm text-gray-600">Debt/Equity</p>
            <p className="text-base font-semibold text-gray-900 mt-1">{fundamental.debtToEquity}</p>
          </div>
        )}

        {fundamental.dividendYield !== undefined && (
          <div>
            <p className="text-sm text-gray-600">Dividend Yield</p>
            <p className="text-base font-semibold text-gray-900 mt-1">{fundamental.dividendYield}%</p>
          </div>
        )}

        {fundamental.eps !== undefined && (
          <div>
            <p className="text-sm text-gray-600">EPS</p>
            <p className="text-base font-semibold text-gray-900 mt-1">
              Rp {formatNumber(fundamental.eps)}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default BasicInfo;