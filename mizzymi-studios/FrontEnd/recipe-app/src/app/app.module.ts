import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { RouterModule } from '@angular/router';

import { AppComponent } from './app.component';
import { RecipeFormComponent } from './components/recipes/recipe-form.component';
import { RecipeListComponent } from './components/recipes/recipe-list.component';
import { RecipeDetailComponent } from './components/recipes/recipe-detail.component';
import { LoginComponent } from './components/auth/login/login.component';
import { RegisterComponent } from './components/auth/register/register.component';
import { ProfileComponent } from './components/profile/profile.component';

@NgModule({
  imports: [
    BrowserModule,
    AppComponent,
    RecipeFormComponent,
    RecipeListComponent,
    RecipeDetailComponent,
    LoginComponent,
    RegisterComponent,
    ProfileComponent,

    RouterModule.forRoot([
      { path: '', component: RecipeListComponent },
      { path: 'create', component: RecipeFormComponent },
      { path: 'recipes/:id', component: RecipeDetailComponent },
      { path: 'login', component: LoginComponent },
      { path: 'register', component: RegisterComponent },
      { path: 'profile', component: ProfileComponent },
    ])
  ],
  bootstrap: [AppComponent],
  providers: [
    provideHttpClient(withInterceptorsFromDi()),
    provideAnimations()
  ]
})
export class AppModule {}
