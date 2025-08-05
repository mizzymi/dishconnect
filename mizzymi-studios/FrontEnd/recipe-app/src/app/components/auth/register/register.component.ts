import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { MatError, MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../../services/auth.service';
import { Router } from '@angular/router';

@Component({
    selector: 'app-register',
    templateUrl: './register.component.html',
    styleUrls: ['./register.css'],
    imports: [
        CommonModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatButtonModule,
        MatError
    ]
})
export class RegisterComponent {
    passwordsMatchValidator: ValidatorFn = (control: AbstractControl) => {
        const password = control.get('password')?.value;
        const confirmPassword = control.get('confirmPassword')?.value;
        return password === confirmPassword ? null : { notMatching: true };
    };
    registerForm = new FormGroup({
        username: new FormControl('', Validators.required),
        email: new FormControl('', [Validators.required, Validators.email]),
        password: new FormControl('', [
            Validators.required,
            Validators.minLength(6),
        ]),
        confirmPassword: new FormControl('', Validators.required),
    }, { validators: this.passwordsMatchValidator });

    isLoading = false;
    error = '';

    constructor(private auth: AuthService, private router: Router) { }



    submit() {
        if (this.registerForm.invalid) return;
        this.isLoading = true;
        const { username, email, password } = this.registerForm.value;
        this.auth.register({
            username: username as string,
            email: email as string,
            password: password as string,
        }).subscribe({
            next: () => this.router.navigate(['/recipes']),
            error: (err: { error: { message: string; }; }) => {
                this.error = err.error.message || 'Registration failed';
                this.isLoading = false;
            },
        });
    }
}