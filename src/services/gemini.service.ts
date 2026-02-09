import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
// Fix: Use modern `rxjs` import for `catchError`.
import { catchError } from 'rxjs';
import { AnalysisResult } from '../models/analysis.model';

@Injectable({
  providedIn: 'root',
})
export class GeminiService {
  // Fix: Explicitly typing `http` to prevent type inference issues.
  private http: HttpClient = inject(HttpClient);
  private backendUrl = 'https://ats-backend-jqi9.onrender.com';

  analyzeResume(
    resumeFile: { mimeType: string; data: string },
    jobDescription: string
  ): Observable<AnalysisResult> {
    const payload = {
      resumeFile,
      jobDescription,
    };

    return this.http.post<AnalysisResult>(`${this.backendUrl}/analyze`, payload).pipe(
      catchError(this.handleError)
    );
  }

  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'An unknown error occurred!';
    if (error.error instanceof ErrorEvent) {
      // Client-side or network error.
      errorMessage = `A client-side error occurred: ${error.error.message}`;
    } else {
      // Backend returned an unsuccessful response code.
      if (error.status === 0) {
        errorMessage = 'Could not connect to the analysis server. Please ensure the backend is running.';
      } else {
        // Fix: More robustly handle backend error messages. The previous implementation was brittle.
        const errorBody = error.error as unknown;
        let serverMessage: string | undefined;

        if (
          typeof errorBody === 'object' &&
          errorBody !== null &&
          'error' in errorBody &&
          typeof (errorBody as { error: unknown }).error === 'string'
        ) {
          serverMessage = (errorBody as { error: string }).error;
        }
        
        errorMessage = `Server returned code ${error.status}, error message is: ${serverMessage || error.statusText}`;
      }
    }
    console.error(errorMessage);
    return throwError(() => new Error(errorMessage));
  }
}
