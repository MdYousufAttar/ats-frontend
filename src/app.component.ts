
import { Component, ChangeDetectionStrategy, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GeminiService } from './services/gemini.service';
import { AnalysisResult } from './models/analysis.model';
import { AnalysisResultComponent } from './components/analysis-result/analysis-result.component';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AnalysisResultComponent],
})
export class AppComponent {
  private geminiService = inject(GeminiService);

  resumeFile = signal<{ file: File, data: string, mimeType: string } | null>(null);
  jobDescription = signal<string>('');
  analysisResult = signal<AnalysisResult | null>(null);
  isLoading = signal<boolean>(false);
  error = signal<string | null>(null);
  isDragging = signal<boolean>(false);

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      this.processFile(file);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
    if (event.dataTransfer?.files && event.dataTransfer.files[0]) {
      const file = event.dataTransfer.files[0];
       if (file.type === 'application/pdf' || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || file.type === 'text/plain') {
         this.processFile(file);
       } else {
         this.error.set('Unsupported file type. Please upload PDF, DOCX, or TXT.');
       }
    }
  }

  processFile(file: File): void {
    this.error.set(null);
    const reader = new FileReader();
    reader.onload = (e: any) => {
      const base64String = e.target.result.split(',')[1];
      this.resumeFile.set({
        file: file,
        data: base64String,
        mimeType: file.type
      });
    };
    reader.readAsDataURL(file);
  }
  
  onJobDescriptionChange(event: Event) {
    const textarea = event.target as HTMLTextAreaElement;
    this.jobDescription.set(textarea.value);
  }

  async analyze(): Promise<void> {
    const currentFile = this.resumeFile();
    if (!currentFile) {
      this.error.set('Please upload a resume file to begin analysis.');
      return;
    }

    this.isLoading.set(true);
    this.error.set(null);
    this.analysisResult.set(null);

    try {
      const result$ = this.geminiService.analyzeResume(
        { mimeType: currentFile.mimeType, data: currentFile.data }, 
        this.jobDescription()
      );
      const result = await firstValueFrom(result$);
      this.analysisResult.set(result);
    } catch (e: any) {
      this.error.set(e.message || 'An unknown error occurred during analysis.');
    } finally {
      this.isLoading.set(false);
    }
  }

  startNewAnalysis(): void {
    this.resumeFile.set(null);
    this.jobDescription.set('');
    this.analysisResult.set(null);
    this.error.set(null);
    this.isLoading.set(false);
  }
}
