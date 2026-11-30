import { Component } from '@angular/core';
import { ADMIN_NAV } from '../admin-nav';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {
  navItems = ADMIN_NAV;
}
