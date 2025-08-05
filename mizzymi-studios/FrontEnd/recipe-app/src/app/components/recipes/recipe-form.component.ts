import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder, FormGroup, Validators, FormArray, FormControl, ReactiveFormsModule
} from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatSelectModule } from '@angular/material/select';
import { DragDropModule, CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { Observable, startWith, map } from 'rxjs';
import { RecipeService } from '../../services/recipe.service';
import { Recipe } from '../../models/recipe.model';
import { TagService } from '../../services/tag.service';
import { NgIf, NgFor, NgClass } from '@angular/common';

@Component({
  standalone: true,
  selector: 'app-recipe-form',
  templateUrl: './recipe-form.component.html',
  styleUrls: ['./recipe-form.component.css'],
  imports: [
    CommonModule,
    NgIf,
    NgFor,
    NgClass,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatAutocompleteModule,
    MatSelectModule,
    MatChipsModule,
    DragDropModule,
    RouterModule
  ]
})
export class RecipeFormComponent implements OnInit {
  recipeForm!: FormGroup;
  ingredients!: FormArray<FormControl<string>>;
  steps!: FormArray<FormControl<string>>;
  selectedImageFile: File | null = null;
  imagePreview: string | null = null;

  difficultyOptions = ['easy', 'medium', 'hard'];
  separatorKeysCodes: number[] = [ENTER, COMMA];
  tagCtrl: FormControl<string> = new FormControl('', { nonNullable: true });
  filteredTags!: Observable<string[]>;
  allTags: string[] = ['Vegan', 'Gluten-Free', 'Spicy', 'Healthy'];
  selectedTags: string[] = [];

  recipeId?: string;
  isEditing = false;

  constructor(
    private fb: FormBuilder,
    private recipeService: RecipeService,
    private tags: TagService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.recipeForm = this.fb.group({
      title: ['', Validators.required],
      description: [''],
      ingredients: this.fb.array([]),
      steps: this.fb.array([]),
      difficulty: ['easy', Validators.required],
      tags: [[]],
    });

    this.ingredients = this.recipeForm.get('ingredients') as FormArray<FormControl<string>>;
    this.steps = this.recipeForm.get('steps') as FormArray<FormControl<string>>;

    this.filteredTags = this.tagCtrl.valueChanges.pipe(
      startWith(''),
      map(value => this._filter(value || ''))
    );

    // Detect edit mode
    this.recipeId = this.route.snapshot.paramMap.get('id') || undefined;
    if (this.recipeId) {
      this.isEditing = true;
      this.loadRecipe(this.recipeId);
    } else {
      this.addIngredient();
      this.addStep();
    }
  }

  loadRecipe(id: string): void {
    this.recipeService.getById(id).subscribe({
      next: (recipe: Recipe) => {
        const tagNames = (recipe.tags || []).map(tag => typeof tag === 'string' ? tag : tag.name);

        this.recipeForm.patchValue({
          title: recipe.title,
          description: recipe.description,
          difficulty: recipe.difficulty,
          tags: tagNames
        });

        this.selectedTags = tagNames;


        this.selectedTags = (recipe.tags || []).map(tag => typeof tag === 'string' ? tag : tag.name);

        recipe.ingredients.forEach((ing: string) =>
          this.ingredients.push(this.fb.control(ing, { validators: [Validators.required], nonNullable: true }))
        );

        recipe.steps.forEach((step: string) =>
          this.steps.push(this.fb.control(step, { validators: [Validators.required], nonNullable: true }))
        );

        if (recipe.imageUrl) {
          this.imagePreview = recipe.imageUrl;
        }
      },
      error: () => {
        alert('Error loading recipe.');
        this.router.navigate(['/recipes']);
      }
    });
  }

  private _filter(value: string): string[] {
    const filterValue = value.toLowerCase();
    return this.allTags.filter(tag => tag.toLowerCase().includes(filterValue) && !this.selectedTags.includes(tag));
  }

  addIngredient(): void {
    this.ingredients.push(this.fb.control('', { validators: [Validators.required], nonNullable: true }));
  }

  addStep(): void {
    this.steps.push(this.fb.control('', { validators: [Validators.required], nonNullable: true }));
  }

  removeIngredient(index: number): void {
    if (this.ingredients.length > 1) this.ingredients.removeAt(index);
  }

  dropIngredient(event: CdkDragDrop<string[]>): void {
    moveItemInArray(this.ingredients.controls, event.previousIndex, event.currentIndex);
  }

  removeStep(index: number): void {
    if (this.steps.length > 1) this.steps.removeAt(index);
  }

  dropStep(event: CdkDragDrop<string[]>): void {
    moveItemInArray(this.steps.controls, event.previousIndex, event.currentIndex);
  }

  addTag(event: any): void {
    const input = event.input;
    const value = (event.value || '').trim();
    if (value && !this.selectedTags.includes(value)) {
      this.selectedTags.push(value);
      this.recipeForm.get('tags')?.setValue(this.selectedTags);
    }
    if (input) input.value = '';
    this.tagCtrl.setValue('');
  }

  selectTag(event: MatAutocompleteSelectedEvent): void {
    const value = event.option.value;
    if (!this.selectedTags.includes(value)) {
      this.selectedTags.push(value);
      this.recipeForm.get('tags')?.setValue(this.selectedTags);
    }
    this.tagCtrl.setValue('');
  }

  removeTag(tag: string): void {
    const index = this.selectedTags.indexOf(tag);
    if (index >= 0) {
      this.selectedTags.splice(index, 1);
      this.recipeForm.get('tags')?.setValue(this.selectedTags);
    }
  }

  onImageSelected(event: Event): void {
    const fileInput = event.target as HTMLInputElement;
    if (fileInput.files && fileInput.files.length > 0) {
      this.selectedImageFile = fileInput.files[0];
      const reader = new FileReader();
      reader.onload = () => {
        this.imagePreview = reader.result as string;
      };
      reader.readAsDataURL(this.selectedImageFile);
    }
  }

  submit(): void {
    if (this.recipeForm.invalid) {
      this.recipeForm.markAllAsTouched();
      alert('Please complete all required fields.');
      return;
    }

    const formValue = this.recipeForm.value;
    const formData = new FormData();

    formData.append('title', formValue.title);
    formData.append('description', formValue.description || '');
    formData.append('difficulty', formValue.difficulty);

    formValue.ingredients.forEach((ing: string, i: number) => {
      formData.append(`ingredients[${i}]`, ing);
    });

    formValue.steps.forEach((step: string, i: number) => {
      formData.append(`steps[${i}]`, step);
    });

    formValue.tags.forEach((tag: string, i: number) => {
      formData.append(`tags[${i}]`, tag);
    });

    if (this.selectedImageFile) {
      formData.append('image', this.selectedImageFile);
    }

    const action = this.isEditing
      ? this.recipeService.update(this.recipeId!, formData)
      : this.recipeService.create(formData);

    action.subscribe({
      next: (recipe) => {
        alert(`Recipe ${this.isEditing ? 'updated' : 'created'} successfully!`);
        this.router.navigate(['/recipes', recipe._id]);
      },
      error: (err) => {
        console.error(`Error ${this.isEditing ? 'updating' : 'creating'} recipe:`, err);
        alert(`There was an error ${this.isEditing ? 'updating' : 'creating'} the recipe.`);
      },
    });
  }
}
