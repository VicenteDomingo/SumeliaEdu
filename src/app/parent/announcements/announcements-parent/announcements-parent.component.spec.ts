import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AnnouncementsParentComponent } from './announcements-parent.component';

describe('AnnouncementsParentComponent', () => {
  let component: AnnouncementsParentComponent;
  let fixture: ComponentFixture<AnnouncementsParentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AnnouncementsParentComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AnnouncementsParentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
