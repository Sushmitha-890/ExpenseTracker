import React from 'react';
import { useGetAIInsightsQuery } from '../store/apiSlice';
import { TrendingUp, Loader } from 'lucide-react';

const FinancialInsights = () => {
  const { data: insights, isLoading, error, refetch } = useGetAIInsightsQuery();

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-semibold">Financial Insights</h2>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isLoading}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader className="w-4 h-4 animate-spin" />
              Analyzing...
            </>
          ) : (
            'Get Insights'
          )}
        </button>
      </div>

      {error && (
        <div className="bg-red-100 text-red-700 p-3 rounded">
          {error?.data?.retryAfter
            ? `Too many requests. Please try again after ${error.data.retryAfter}.`
            : error?.data?.details || 'Error fetching insights.'}
        </div>
      )}

      {insights && (
        <div className="space-y-4">
          {insights.transactionClassification && (
            <InsightBlock title="Transaction Classification" content={insights.transactionClassification} color="green" />
          )}
          {insights.behaviorAnalysis && (
            <InsightBlock title="Spending Behavior" content={insights.behaviorAnalysis} color="gray" />
          )}
          {insights.riskAssessment && (
            <InsightBlock title="Risk Assessment" content={insights.riskAssessment} color="yellow" />
          )}
          {insights.recommendations && (
            <InsightBlock title="Recommendations" content={insights.recommendations} color="blue" />
          )}
          {insights.futurePlanning && (
            <InsightBlock title="Future Planning" content={insights.futurePlanning} color="purple" />
          )}
        </div>
      )}
    </div>
  );
};

const InsightBlock = ({ title, content, color }) => (
  <div className={`bg-${color}-50 p-4 rounded`}>
    <h3 className="font-semibold mb-2">{title}</h3>
    <p className="text-gray-700 whitespace-pre-line">{content}</p>
  </div>
);

export default FinancialInsights;
