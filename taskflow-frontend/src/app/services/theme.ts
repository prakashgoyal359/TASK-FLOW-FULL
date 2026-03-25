import { Injectable } from '@angular/core';

export type Theme = 'LIGHT'|'DARK'|'SYSTEM';
const LS_KEY = 'taskflow_theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  get(): Theme {
    return (localStorage.getItem(LS_KEY) as Theme) || 'LIGHT';
  }
  set(t: Theme) {
    localStorage.setItem(LS_KEY, t);
    this.apply(t);
  }
  apply(t: Theme) {
    const html = document.documentElement;
  
    if (t === 'DARK'){
        html.setAttribute('data-bs-theme', 'dark');
         html.classList.add('dark')
         html.classList.remove('light')
    }
    else if (t === 'SYSTEM') {
      const prefers = window.matchMedia('(prefers-color-scheme: dark)').matches;
      html.setAttribute('data-bs-theme', prefers ? 'dark' : 'light');
    } else {
      html.setAttribute('data-bs-theme', 'light');
      html.classList.add('light')
       html.classList.remove('dark')
    }
  }
  init() { this.apply(this.get()); }

}