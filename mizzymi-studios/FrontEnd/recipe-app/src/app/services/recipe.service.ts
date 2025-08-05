import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Recipe } from '../models/recipe.model';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root',
})
export class RecipeService {
  private apiUrl = 'http://localhost:5000/api/recipes';

  constructor(private http: HttpClient, private auth: AuthService) {}

  getAll(
    filters?: {ingredient?: string; difficulty?: string; tag?: string; page?: number; limit?: number}
  ): Observable<Recipe[]> {
    let params = new HttpParams();
    if (filters) {
      Object.keys(filters).forEach((key) => {
        const val = (filters as any)[key];
        if (val !== undefined && val !== null) {
          params = params.set(key, val.toString());
        }
      });
    }
    return this.http.get<Recipe[]>(this.apiUrl, { params });
  }

  getById(id: string): Observable<Recipe> {
    return this.http.get<Recipe>(`${this.apiUrl}/${id}`);
  }

  create(recipeData: FormData): Observable<Recipe> {
    return this.http.post<Recipe>(this.apiUrl, recipeData, {
      headers: this.getAuthHeaders(true),
    });
  }

  update(id: string, recipeData: FormData): Observable<Recipe> {
    return this.http.put<Recipe>(`${this.apiUrl}/${id}`, recipeData, {
      headers: this.getAuthHeaders(true),
    });
  }

  delete(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`, {
      headers: this.getAuthHeaders(),
    });
  }

  toggleFavorite(id: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.apiUrl}/${id}/favorite`,
      {},
      { headers: this.getAuthHeaders() }
    );
  }

  generateSummary(id: string): Observable<{ summary: string }> {
    return this.http.post<{ summary: string }>(
      `${this.apiUrl}/${id}/generate-summary`,
      {},
      { headers: this.getAuthHeaders() }
    );
  }

  private getAuthHeaders(isMultipart = false): {[key: string]: string} {
    const token = this.auth.getToken();
    if (!token) return {};
    return {
      Authorization: `Bearer ${token}`,
      ...(isMultipart ? {} : { 'Content-Type': 'application/json' }),
    };
  }
}