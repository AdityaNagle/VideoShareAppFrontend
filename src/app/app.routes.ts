import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { AuthPageComponent } from './pages/auth-page/auth-page.component';
import { FeedPageComponent } from './pages/feed-page/feed-page.component';
import { UploadPageComponent } from './pages/upload-page/upload-page.component';
import { WatchPageComponent } from './pages/watch-page/watch-page.component';

export const routes: Routes = [
  { path: '', component: FeedPageComponent, title: 'Feed · VideoShare' },
  { path: 'watch/:id', component: WatchPageComponent, title: 'Watch · VideoShare' },
  { path: 'upload', component: UploadPageComponent, canActivate: [authGuard], title: 'Upload · VideoShare' },
  { path: 'login', component: AuthPageComponent, title: 'Sign in · VideoShare' },
  { path: '**', redirectTo: '' },
];
