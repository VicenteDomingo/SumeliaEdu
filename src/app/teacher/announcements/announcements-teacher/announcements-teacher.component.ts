import { Component, OnInit } from '@angular/core';
import { 
  FormBuilder, 
  FormControl, 
  FormGroup, 
  FormGroupDirective, 
  Validators 
} from '@angular/forms';
import { AnnouncementService } from '../../../shared/services/announcement.service';
import { AttendanceService } from '../../../shared/services/attendance.service'; // On imparteix docencia el professor?
import { SupabaseService } from '../../../shared/services/supabase.service';
import { NotificationService } from '../../../shared/services/notification.service';
import { AnnouncementData, AnnouncementWithDetails } from '../../../shared/models/database.models';
import { TEACHER_NAV } from '../../teacher-nav';

// L'estructura del formulari
type TeacherFormControls = {
  title: FormControl<string>;
  body: FormControl<string>;
  class_id: FormControl<string>;
};

// L'estructura de la classe del professor per al desplegable
interface ClassOption {
  id: string;
  name: string;
}

@Component({
  selector: 'app-announcements-teacher',
  templateUrl: './announcements-teacher.component.html',
  styleUrl: './announcements-teacher.component.scss'
})
export class AnnouncementsTeacherComponent implements OnInit {

  navItems = TEACHER_NAV;
  announcementForm: FormGroup<TeacherFormControls>;

  announcements: AnnouncementWithDetails[] = [];
  myClasses: ClassOption[] = []; // Array d'objectes tipus ClassOption

  schoolId = '';
  userId = '';

  loading = true;
  saving = false;

  constructor(
    private fb: FormBuilder,
    private announcementService: AnnouncementService,
    private attendanceService: AttendanceService,
    private supabase: SupabaseService,
    private notification: NotificationService
  ) {
    this.announcementForm = this.fb.nonNullable.group({
      title: ['', 
        [
          Validators.required, 
          Validators.minLength(3)
        ]
      ],
      body: ['', 
        [
          Validators.required, 
          Validators.minLength(3)
        ]
      ],
      class_id: ['', Validators.required]
    });
  }

  async ngOnInit() {
    await this.loadProfileAndClasses();
    await this.loadAnnouncements();
    this.loading = false;
  }

  private async loadProfileAndClasses() { // Mètode per identificar al professor connectat i obtenir les classes on imparteix alguna matèria
    const profile = await this.supabase.getCurrentProfile();

    if (!profile) { // Cal comprovar si existeix
      return;
    }

    this.schoolId = profile.school_id; // desem id de l'escola 
    this.userId = profile.id; // desem id del professor

    const result = await this.attendanceService.getTeacherSubjects(profile.id); // consultem les matèries que té assignades el professor

    if (result.error) {
      this.notification.showError('Could not load your classes.');
    }

    for (const subject of result.data ?? []) { // bucle que recorre totes les matèries que retorna Supabase. Per cada element de l'array, executem el codi ->
      const exists = this.myClasses.some(item => item.id === subject.class_id); // amb .some ens assegurem i evitem que una mateixa classe aparega varies vegades

      if (!exists) { // En cas que trobem una classe que encara no està a myClasses, l'afegim amb el mètode .push
        const name = subject.classes ? subject.classes.name : 'Class';
        this.myClasses.push({ id: subject.class_id, name: name });
      }
    }
  }

  private async loadAnnouncements() { // Mètode que recupera els anuncis que pot consultar el professor
    const result = await this.announcementService.getAnnouncements(); // getAnnouncements() executa -> const { data, error } = await this.supabase.client.from('announcements').select('*, profiles(full_name), classes(name)').order('pinned', { ascending: false }).order('created_at', { ascending: false });

    // consultem la taula announcements
    // recuperem les dades dels anuncis
    // incorpora el nom de l'autor i la classe
    // ordena 1r els anuncis fixes i 2n els mes recents

    // Cal recordar que a la BBDD, mitjançant les RLS creades, es qui determina quins anuncis pot rebre cada usuari

    if (result.error) {
      this.notification.showError('Could not load the announcements.');
    }

    this.announcements = result.data ?? [];
  }

  async onSubmit(formDirective: FormGroupDirective) {
    if (this.announcementForm.invalid) {
      this.announcementForm.markAllAsTouched();
      return;
    }

    this.saving = true;

    const value = this.announcementForm.getRawValue();

    // Un professor sols publica anuncis de classe, sense fixar i sense RSVP
    const announcement: AnnouncementData = {
      school_id: this.schoolId,
      author_id: this.userId,
      title: value.title,
      body: value.body,
      target: 'class',
      class_id: value.class_id,
      pinned: false,
      rsvp: false
    };

    const { error } = await this.announcementService.createAnnouncement(announcement);
    this.saving = false;

    if (error) {
      this.notification.showError('Could not publish the announcement. Try again.');
      return;
    }

    this.notification.showSuccess('Announcement published.');
    formDirective.resetForm({ title: '', body: '', class_id: '' });
    await this.loadAnnouncements();
  }

  async deleteAnnouncement(item: AnnouncementWithDetails) {
    const confirmed = confirm('Delete "' + item.title + '"?');

    if (!confirmed) {
      return;
    }

    const { error } = await this.announcementService.deleteAnnouncement(item.id);

    if (error) {
      this.notification.showError('Could not delete the announcement.');
      return;
    }

    this.announcements = this.announcements.filter(announcement => announcement.id !== item.id);
    this.notification.showSuccess('Announcement deleted.');
  }
}
