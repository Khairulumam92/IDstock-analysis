import React from 'react';
import { AIAnalysis } from '@/types';
import { formatNumber } from '@/utils/formatters';
import { ArrowPathIcon } from '@heroicons/react/24/outline';

interface AIAnalysisCardProps {
  analysis: AIAnalysis | null;
  loading: boolean;
  onRefresh: () => void;
}

const AIAnalysisCard: React.FC<AIAnalysisCardProps> = ({ analysis, loading, onRefresh }) => {
  const getRecommendationColor = (recommendation: string) => {
    switch (recommendation.toLowerCase()) {
      case 'buy':
        return 'text-success-600 bg-success-50';
      case 'sell':
        return 'text-danger-600 bg-danger-50';
      default:
        return 'text-warning-600 bg-warning-50';
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 75) return 'text-success-600';
    if (confidence >= 50) return 'text-warning-600';
    return 'text-danger-600';
  };

  if (loading && !analysis) {
    return (
      <div className="card">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <p className="text-gray-600 mb-4">Analisis AI belum tersedia</p>
          <button
            onClick={onRefresh}
            className="btn-primary"
          >
            Generate Analysis
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <h2 className="text-lg font-semibold text-gray-900">AI Analysis</h2>
          <span className="text-xs text-gray-500">Powered by DeepSeek</span>
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center space-x-1 text-sm text-primary-600 hover:text-primary-700 disabled:opacity-50"
        >
          <ArrowPathIcon className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Recommendation & Rating */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div>
          <p className="text-sm text-gray-600 mb-1">Rekomendasi</p>
          <div className={`inline-block px-3 py-1 rounded-lg font-semibold ${getRecommendationColor(analysis.recommendation)}`}>
            {analysis.recommendation.toUpperCase()}
          </div>
        </div>
        <div>
          <p className="text-sm text-gray-600 mb-1">Rating</p>
          <div className="flex items-center space-x-1">
            <span className="text-2xl font-bold text-gray-900">{analysis.rating}</span>
            <span className="text-sm text-gray-500">/5</span>
          </div>
        </div>
      </div>

      {/* Target Price & Stop Loss */}
      {(analysis.targetPrice || analysis.stopLoss) && (
        <div className="grid grid-cols-2 gap-4 mb-6 pb-6 border-b border-gray-200">
          {analysis.targetPrice && (
            <div>
              <p className="text-sm text-gray-600 mb-1">Target Price</p>
              <p className="text-lg font-semibold text-success-600">
                Rp {formatNumber(analysis.targetPrice)}
              </p>
            </div>
          )}
          {analysis.stopLoss && (
            <div>
              <p className="text-sm text-gray-600 mb-1">Stop Loss</p>
              <p className="text-lg font-semibold text-danger-600">
                Rp {formatNumber(analysis.stopLoss)}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Confidence Level */}
      <div className="mb-6 pb-6 border-b border-gray-200">
        <p className="text-sm text-gray-600 mb-2">Confidence Level</p>
        <div className="flex items-center space-x-3">
          <div className="flex-1 bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full ${getConfidenceColor(analysis.confidenceLevel).split(' ')[0]}`}
              style={{ width: `${analysis.confidenceLevel}%` }}
            />
          </div>
          <span className={`text-sm font-semibold ${getConfidenceColor(analysis.confidenceLevel)}`}>
            {analysis.confidenceLevel}%
          </span>
        </div>
      </div>

      {/* Reasoning */}
      <div className="mb-6">
        <p className="text-sm font-semibold text-gray-900 mb-2">Alasan</p>
        <p className="text-sm text-gray-700 leading-relaxed">{analysis.reasoning}</p>
      </div>

      {/* Key Points */}
      {analysis.keyPoints && analysis.keyPoints.length > 0 && (
        <div className="mb-6">
          <p className="text-sm font-semibold text-gray-900 mb-2">Key Points</p>
          <ul className="space-y-2">
            {analysis.keyPoints.map((point, index) => (
              <li key={index} className="flex items-start space-x-2 text-sm text-gray-700">
                <span className="text-primary-600 mt-1">•</span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Risk Assessment */}
      {analysis.riskAssessment && (
        <div className="pt-6 border-t border-gray-200">
          <p className="text-sm font-semibold text-gray-900 mb-2">Risk Assessment</p>
          <p className="text-sm text-gray-700 leading-relaxed">{analysis.riskAssessment}</p>
        </div>
      )}
    </div>
  );
};

export default AIAnalysisCard;