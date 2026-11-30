import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AnnouncementsTeacherComponent } from './announcements-teacher.component';

describe('AnnouncementsTeacherComponent', () => {
  let component: AnnouncementsTeacherComponent;
  let fixture: ComponentFixture<AnnouncementsTeacherComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AnnouncementsTeacherComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AnnouncementsTeacherComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
