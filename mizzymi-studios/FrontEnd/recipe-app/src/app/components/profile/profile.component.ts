import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { User } from '../../models/user.model';
import { RecipeService } from '../../services/recipe.service';
import { Recipe } from '../../models/recipe.model';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { RouterModule } from '@angular/router';

@Component({
    selector: 'app-profile',
    templateUrl: './profile.component.html',
    imports: [
        CommonModule,
        MatCardModule,
        RouterModule
    ]
})
export class ProfileComponent implements OnInit {
  user?: User;
  favoriteRecipes: Recipe[] = [];

  constructor(
    private auth: AuthService,
    private recipeService: RecipeService
  ) { }

  ngOnInit() {
    this.user = this.auth.currentUser ?? undefined;
    if (!this.user) return;
    this.loadFavorites();
  }

  loadFavorites() {
    if (!this.user || !this.user.favorites) return;
    this.favoriteRecipes = [];
    this.user.favorites.forEach((recipeId: any) => {
      this.recipeService.getById(recipeId).subscribe((recipe: any) => {
        this.favoriteRecipes.push(recipe);
      });
    });
  }
}