
import { Component, ChangeDetectionStrategy, input, computed, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AnalysisResult } from '../../models/analysis.model';

declare var jspdf: any;

@Component({
  selector: 'app-analysis-result',
  templateUrl: './analysis-result.component.html',
  imports: [CommonModule],
})
export class AnalysisResultComponent {
  result = input.required<AnalysisResult>();
  reset = output();
  
  circumference = 2 * Math.PI * 45; // 2 * pi * radius
  
  scoreColorClass = computed(() => {
    const score = this.result().atsScore;
    if (score >= 85) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    return 'text-red-500';
  });

  strokeDashoffset = computed(() => {
    const score = this.result().atsScore;
    return this.circumference - (score / 100) * this.circumference;
  });

  onReset() {
    this.reset.emit();
  }

  downloadAsPdf(): void {
    const { jsPDF } = jspdf;
    const doc = new jsPDF();
    const resultData = this.result();
    
    let y = 15; // vertical position tracker
    const margin = 10;
    const pageWidth = doc.internal.pageSize.getWidth();
    const textWidth = pageWidth - margin * 2;

    const addText = (text: string, size: number, style: 'normal' | 'bold' = 'normal', color: string = '#000000') => {
        const lineHeight = size * 0.4;
        if (y + lineHeight > 280) { // Check if new page is needed before adding text
            doc.addPage();
            y = 15;
        }
        doc.setFontSize(size);
        doc.setFont('helvetica', style);
        doc.setTextColor(color);
        const lines = doc.splitTextToSize(text, textWidth);
        doc.text(lines, margin, y);
        y += (lines.length * lineHeight);
        y += 3; // padding after text block
    };

    // --- PDF Content ---
    addText('ATS Analysis Report', 22, 'bold');
    y += 5;

    // Score & Summary
    const score = resultData.atsScore;
    let scoreColor = '#ef4444'; // Red
    if (score >= 85) scoreColor = '#22c55e'; // Green
    else if (score >= 60) scoreColor = '#f59e0b'; // Yellow
    addText(`Overall ATS Score: ${score}/100`, 16, 'bold', scoreColor);
    
    addText('Summary', 14, 'bold');
    addText(resultData.summary, 11);

    // Keyword Analysis
    addText('Keyword Analysis', 14, 'bold');
    addText('Matched Keywords', 12, 'bold', '#16a34a');
    if (resultData.keywordAnalysis.matchedKeywords.length > 0) {
      resultData.keywordAnalysis.matchedKeywords.forEach(k => addText(`• ${k}`, 11));
    } else {
      addText('No direct keyword matches found.', 11);
    }
    y+= 3;
    addText('Missing Keywords', 12, 'bold', '#dc2626');
    if (resultData.keywordAnalysis.missingKeywords.length > 0) {
      resultData.keywordAnalysis.missingKeywords.forEach(k => addText(`• ${k}`, 11));
    } else {
      addText('No critical missing keywords identified.', 11);
    }

    // Section Feedback
    addText('Section Feedback', 14, 'bold');
    resultData.sectionFeedback.forEach(section => {
        let color = '#374151'; // Gray
        if(section.status === 'Good') color = '#16a34a';
        if(section.status === 'Needs Improvement') color = '#ca8a04';
        if(section.status === 'Poor') color = '#dc2626';

        addText(`${section.section} - ${section.status}`, 12, 'bold', color);
        addText(section.feedback, 11);
    });

    // Overall Recommendations
    addText('Overall Recommendations', 14, 'bold');
    resultData.overallRecommendations.forEach(rec => addText(`• ${rec}`, 11));

    doc.save('ATS-Analysis-Report.pdf');
  }
}