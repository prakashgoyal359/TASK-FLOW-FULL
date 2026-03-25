import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './services/theme';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('taskflow-frontend');



  
 private theme = inject(ThemeService);

  constructor() {
    // ✅ apply the saved theme immediately on app start
    this.theme.init();
  }

}
