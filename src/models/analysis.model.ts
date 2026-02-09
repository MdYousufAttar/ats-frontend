
export interface AnalysisResult {
  atsScore: number;
  summary: string;
  keywordAnalysis: {
    matchedKeywords: string[];
    missingKeywords: string[];
  };
  sectionFeedback: {
    section: string;
    status: 'Good' | 'Needs Improvement' | 'Poor';
    feedback: string;
  }[];
  overallRecommendations: string[];
}