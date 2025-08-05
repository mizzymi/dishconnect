import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { RecipeService } from '../../services/recipe.service';
import { AuthService } from '../../services/auth.service';
import { Recipe } from '../../models/recipe.model';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { NgIf, NgFor } from '@angular/common';


@Component({
  standalone: true,
  selector: 'app-recipe-detail',
  templateUrl: './recipe-detail.component.html',
  styleUrls: ['./recipe-detail.component.css'],
  imports: [
    CommonModule,
    NgIf,
    NgFor,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatSelectModule,
    MatAutocompleteModule,
  ]
})

export class RecipeDetailComponent implements OnInit {
  recipe?: Recipe;
  isFavorite = false;
  loadingSummary = false;
  summaryError = '';

  constructor(
    private recipeService: RecipeService,
    private route: ActivatedRoute,
    private auth: AuthService
  ) { }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.loadRecipe(id);
  }

  loadRecipe(id: string): void {
    this.recipeService.getById(id).subscribe({
      next: (recipe) => {
        this.recipe = recipe;
        this.isFavorite = this.auth.currentUser?.favorites?.includes(recipe._id) || false;
      },
      error: () => {
        console.error('Error loading recipe');
      }
    });
  }

  toggleFavorite(): void {
    if (!this.recipe) return;

    this.recipeService.toggleFavorite(this.recipe._id).subscribe({
      next: () => {
        this.isFavorite = !this.isFavorite;
      },
      error: () => {
        console.error('Failed to toggle favorite');
      }
    });
  }

  generateSummary(): void {
    if (!this.recipe) return;

    this.loadingSummary = true;
    this.summaryError = '';

    this.recipeService.generateSummary(this.recipe._id).subscribe({
      next: (res) => {
        if (this.recipe) this.recipe.summary = res.summary;
        this.loadingSummary = false;
      },
      error: () => {
        this.summaryError = 'Failed to generate summary.';
        this.loadingSummary = false;
      }
    });
  }
}
