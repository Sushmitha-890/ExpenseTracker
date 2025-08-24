const { GoogleGenerativeAI } = require('@google/generative-ai');
const Transaction = require('../models/model').Transaction;

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// In-memory cooldown per user (can be moved to Redis for production)
const cooldownMap = new Map();

async function analyzeSpending(req, res) {
  const userId = req.user.userId;

  // Limit to 1 request per 30 seconds per user
  const now = Date.now();
  const lastRequestTime = cooldownMap.get(userId) || 0;
  const cooldown = 30000; // 30 seconds

  if (now - lastRequestTime < cooldown) {
    return res.status(429).json({
      error: 'Please wait before requesting insights again.',
      retryAfter: `${Math.ceil((cooldown - (now - lastRequestTime)) / 1000)}s`
    });
  }

  try {
    const transactions = await Transaction.find({ userId }).sort({ date: -1 }).limit(50);

    if (!transactions.length) {
      return res.json({
        transactionClassification: '',
        behaviorAnalysis: '',
        riskAssessment: '',
        recommendations: '',
        futurePlanning: '',
        message: 'No transaction data found.'
      });
    }

    const spendingByCategory = {};
    let totalIncome = 0, totalSpent = 0;

    transactions.forEach(t => {
      const category = t.type || 'Uncategorized';
      if (category === 'Income') {
        totalIncome += t.amount;
      } else {
        totalSpent += t.amount;
        spendingByCategory[category] = (spendingByCategory[category] || 0) + t.amount;
      }
    });

    const prompt = `Analyze the user's transactions and give the following insights, separating each section with "###":

1. Transaction Classification
2. Spending Behavior
3. Risk Assessment
4. Recommendations
5. Future Planning

By Category:
${Object.entries(spendingByCategory).map(([c, a]) => `- ${c}: $${a}`).join('\n')}
`;

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });

    let result;
    try {
      result = await model.generateContent(prompt);
    } catch (error) {
      if (error.status === 429) {
        const retryAfter = error?.errorDetails?.find(e => e['@type']?.includes('RetryInfo'))?.retryDelay || '30s';
        return res.status(429).json({
          error: 'Rate limit exceeded. Try again later.',
          retryAfter
        });
      }
      throw error;
    }

    const text = (await result.response).text();

    const [transactionClassification, behaviorAnalysis, riskAssessment, recommendations, futurePlanning] =
      text.split('###').map(section => section.trim());

    cooldownMap.set(userId, Date.now()); // Update cooldown timestamp

    res.json({
      transactionClassification: transactionClassification || '',
      behaviorAnalysis: behaviorAnalysis || '',
      riskAssessment: riskAssessment || '',
      recommendations: recommendations || '',
      futurePlanning: futurePlanning || ''
    });

  } catch (error) {
    console.error('Gemini API Error:', error);
    res.status(500).json({
      error: 'Failed to generate insights',
      details: error.message || 'Unknown error'
    });
  }
}

module.exports = {
  analyzeSpending
};
